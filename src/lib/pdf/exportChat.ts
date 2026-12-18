// =============================================
// Export orchestrator
// Filters messages, streams rendered pages into the PDF writer and reports
// progress. Works with a disk-backed file sink (desktop Chromium) or a Blob
// fallback (mobile / Safari / Firefox).
// =============================================

import type { ChatMessage } from '../chatParser';
import type { ChatSession } from '../storage';
import { getMedia } from '../storage';
import type { MessageNote } from '../../hooks/useMessageActions';
import { BlobSink, FileSink, StreamingPdfWriter, type PdfSink } from './pdfWriter';
import { renderChatPages, yieldToMain } from './pageRenderer';
import { ExportAbortError, QUALITY_PRESETS, type ExportProgress, type PdfExportOptions } from './types';
import { canExport, FREE_MESSAGE_LIMIT, ProRequiredError } from '../license';

export { ExportAbortError, ProRequiredError };

// ---------- Filtering ----------
export function filterMessages(all: ChatMessage[], o: PdfExportOptions): ChatMessage[] {
  if (o.range === 'selected' && o.selectedIds && o.selectedIds.size > 0) {
    const ids = o.selectedIds;
    return all.filter((m) => ids.has(m.id));
  }

  const byPerson = o.participant !== 'all';
  if (o.range === 'last1000') {
    const matched = all.filter((m) => {
      if (!o.includeSystem && m.type === 'system') return false;
      if (byPerson && m.type !== 'system' && m.sender !== o.participant) return false;
      return true;
    });
    return matched.slice(-FREE_MESSAGE_LIMIT);
  }

  let start = -Infinity;
  let end = Infinity;
  if (o.range === '7d' || o.range === '30d') {
    const d = new Date();
    d.setDate(d.getDate() - (o.range === '7d' ? 7 : 30));
    start = d.getTime();
  } else if (o.range === 'custom') {
    if (o.customStartDate) {
      const d = new Date(o.customStartDate);
      d.setHours(0, 0, 0, 0);
      start = d.getTime();
    }
    if (o.customEndDate) {
      const d = new Date(o.customEndDate);
      d.setHours(23, 59, 59, 999);
      end = d.getTime();
    }
  }

  return all.filter((m) => {
    if (!o.includeSystem && m.type === 'system') return false;
    if (byPerson && m.type !== 'system' && m.sender !== o.participant) return false;
    const t = m.timestamp.getTime();
    return t >= start && t <= end;
  });
}

export interface ExportStats {
  messages: number;
  media: number;
  estPages: number;
  estBytes: number;
}

/** Cheap pre-flight estimate (no layout) used by the UI summary. */
export function estimateExport(messages: ChatMessage[], o: PdfExportOptions): ExportStats {
  let weight = 0;
  let media = 0;
  for (const m of messages) {
    if (m.type === 'system') {
      weight += 0.025;
    } else if (o.includeMedia && (m.type === 'image' || m.type === 'gif')) {
      media++;
      weight += 0.3;
    } else if (o.includeMedia && m.type === 'sticker') {
      media++;
      weight += 0.12;
    } else {
      const len = m.content.length;
      weight += 0.028 + Math.min(len, 600) / 4200;
    }
  }
  const estPages = messages.length ? Math.max(1, Math.ceil(weight)) : 0;
  const perPage = { compact: 95, standard: 170, high: 290 }[o.quality] * 1024;
  return { messages: messages.length, media, estPages, estBytes: estPages * perPage };
}

// ---------- Save target ----------
export const supportsDirectSave = (): boolean =>
  typeof window !== 'undefined' && typeof (window as unknown as { showSaveFilePicker?: unknown }).showSaveFilePicker === 'function';

export function suggestFileName(session: ChatSession): string {
  const base = Array.from(session.name).map((ch) => (ch.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(ch) ? ' ' : ch)).join('').replace(/\s+/g, ' ').trim().slice(0, 80) || 'chat';
  return `${base}.pdf`;
}

/**
 * Must be called directly from a click handler (needs the user gesture).
 * Returns null on browsers without the File System Access API, or when the
 * user dismisses the picker (rethrown as AbortError so the caller can stop).
 */
export async function pickSaveSink(fileName: string): Promise<PdfSink | null> {
  if (!supportsDirectSave()) return null;
  const picker = (window as unknown as {
    showSaveFilePicker: (o: unknown) => Promise<FileSystemFileHandle>;
  }).showSaveFilePicker;
  const handle = await picker({
    suggestedName: fileName,
    types: [{ description: 'PDF document', accept: { 'application/pdf': ['.pdf'] } }],
  });
  return new FileSink(await handle.createWritable());
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// ---------- Main export ----------
export interface ExportRequest {
  session: ChatSession;
  messages: ChatMessage[]; // already filtered
  options: PdfExportOptions;
  notes?: Record<string, MessageNote>;
  sink?: PdfSink | null;
  signal?: AbortSignal;
  onProgress?: (p: ExportProgress) => void;
}

export interface ExportResult {
  /** Present when the Blob fallback was used. */
  blob: Blob | null;
  pages: number;
  bytes: number;
  savedToDisk: boolean;
}

async function loadMediaBlob(session: ChatSession, msg: ChatMessage): Promise<Blob | null> {
  try {
    if (msg.mediaKey) {
      const b = await getMedia(msg.mediaKey);
      if (b) return b;
    }
    if (msg.fileName) return await getMedia(`${session.id}::${msg.fileName}`);
  } catch {
    /* unreadable media → placeholder chip */
  }
  return null;
}

export async function exportChatToPdf(req: ExportRequest): Promise<ExportResult> {
  if (!(await canExport(req.messages.length))) {
    await req.sink?.abort().catch(() => undefined);
    throw new ProRequiredError();
  }

  const { session, messages, options, notes, signal, onProgress } = req;
  const sink = req.sink ?? new BlobSink();
  const savedToDisk = sink instanceof FileSink;
  const writer = new StreamingPdfWriter(sink, { title: `${session.name} - WhatsApp chat` });
  const total = messages.length;
  const startedAt = performance.now();

  // Keep the screen awake on mobile during long exports.
  let wakeLock: { release: () => Promise<void> } | null = null;
  try {
    wakeLock = (await (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } })
      .wakeLock?.request('screen')) ?? null;
  } catch {
    /* not available / denied */
  }

  const report = (phase: ExportProgress['phase'], done: number) => {
    const elapsed = performance.now() - startedAt;
    onProgress?.({
      phase,
      percent: phase === 'done' ? 100 : Math.min(99, Math.round((done / Math.max(1, total)) * 100)),
      messagesDone: done,
      messagesTotal: total,
      pages: writer.pageCount,
      bytes: writer.bytesWritten,
      etaMs: done > 20 && elapsed > 1500 ? (elapsed / done) * (total - done) : undefined,
    });
  };

  try {
    if (total === 0) throw new Error('There are no messages to export.');
    report('preparing', 0);
    await yieldToMain();

    const gen = renderChatPages({
      session,
      messages,
      options,
      notes,
      signal,
      loadMedia: (m) => loadMediaBlob(session, m),
    });

    for await (const page of gen) {
      if (signal?.aborted) throw new ExportAbortError();
      await writer.addPage(page);
      report('rendering', page.messagesDone);
    }

    report('finalizing', total);
    const blob = await writer.finish();
    const result = { blob, pages: writer.pageCount, bytes: writer.bytesWritten, savedToDisk };
    report('done', total);
    return result;
  } catch (err) {
    await writer.abort();
    throw err;
  } finally {
    void wakeLock?.release().catch(() => undefined);
  }
}

// ---------- Live preview (first page only) ----------
export async function renderPreviewPage(
  session: ChatSession,
  messages: ChatMessage[],
  options: PdfExportOptions,
  notes: Record<string, MessageNote> | undefined,
  signal?: AbortSignal
): Promise<Blob | null> {
  if (messages.length === 0) return null;
  const gen = renderChatPages({
    session,
    messages,
    options: { ...options, quality: 'compact' },
    notes,
    signal,
    maxPages: 1,
    loadMedia: (m) => loadMediaBlob(session, m),
  });
  try {
    for await (const page of gen) return page.blob;
  } catch (e) {
    if (e instanceof ExportAbortError) return null;
    throw e;
  }
  return null;
}

export { QUALITY_PRESETS };
