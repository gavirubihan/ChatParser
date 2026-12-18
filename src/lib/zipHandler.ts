import JSZip from 'jszip';
import { parseWhatsAppChat, type ParsedChat } from './chatParser';
import { saveSession, saveMessages, saveMedia } from './storage';
import type { ChatSession } from './storage';
import { UNIVERSAL } from './localePatterns';

const INVISIBLE_CHARS = /[\u200e\u200f\uFEFF\u202a-\u202e\u2066-\u2069]/g;

export const MAX_ZIP_ENTRIES = 50_000;
export const MAX_TXT_BYTES = 100 * 1024 * 1024;
export const MAX_MEDIA_FILE_BYTES = 1024 * 1024 * 1024;
export const MAX_TOTAL_MEDIA_BYTES = 5 * 1024 * 1024 * 1024;

export function getTimestampBounds(messages: ReadonlyArray<{ timestamp: Date }>): {
  startDate: Date;
  endDate: Date;
} {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < messages.length; i++) {
    const t = messages[i].timestamp.getTime();
    if (Number.isNaN(t)) continue;
    if (t < min) min = t;
    if (t > max) max = t;
  }
  if (min === Infinity || max === -Infinity) {
    const now = new Date();
    return { startDate: now, endDate: now };
  }
  return { startDate: new Date(min), endDate: new Date(max) };
}

export function sanitizeArchiveFileName(rawPath: string): string {
  const normalized = rawPath.replace(/\\/g, '/').replace(INVISIBLE_CHARS, '');
  const segments = normalized.split('/').filter((s) => s && s !== '.' && s !== '..');
  const leaf = (segments[segments.length - 1] ?? '')
    .split('')
    .filter((ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127)
    .join('')
    .trim();
  return leaf || 'attachment';
}

// =============================================
// Utility: Generate UUID
// =============================================
function generateId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// =============================================
// Utility: Extract filename without extension
// =============================================
function fileBaseName(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ').trim();
}

// =============================================
// Media MIME Type Detection
// =============================================
function getMimeType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  const mimeMap: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
    gif: 'image/gif', webp: 'image/webp', heic: 'image/heic',
    mp4: 'video/mp4', mov: 'video/quicktime', avi: 'video/x-msvideo',
    '3gp': 'video/3gpp', mkv: 'video/x-matroska',
    mp3: 'audio/mpeg', ogg: 'audio/ogg', opus: 'audio/opus',
    m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav',
    pdf: 'application/pdf',
    vcf: 'text/vcard',
  };
  return mimeMap[ext] ?? 'application/octet-stream';
}

export interface ProcessResult {
  sessionId: string;
  session: ChatSession;
  mediaCount: number;
}

// =============================================
// Process .txt File
// =============================================
export async function processTxtFile(file: File): Promise<ProcessResult> {
  const text = await file.text();
  const sessionId = generateId();

  const parsed: ParsedChat = parseWhatsAppChat(text, sessionId);

  const { messages, participants, isGroup } = parsed;

  if (messages.length === 0) {
    throw new Error('No messages found. Please check that this is a valid WhatsApp export file.');
  }

  const { startDate, endDate } = getTimestampBounds(messages);

  // Derive chat name from filename — strip locale-specific prefixes (see localePatterns.ts)
  const rawName = fileBaseName(file.name).replace(INVISIBLE_CHARS, '').trim();
  const name = rawName
    .replace(UNIVERSAL.filenamePrefixes, '')
    .replace(/^[\s\-_–—:]+|[\s\-_–—:]+$/g, '')
    .trim() ||
               (isGroup ? 'Group Chat' : participants.join(' & '));

  const session: ChatSession = {
    id: sessionId,
    name: name || 'WhatsApp Chat',
    participants,
    messageCount: messages.length,
    isGroup,
    startDate,
    endDate,
    createdAt: new Date(),
    size: file.size,
  };

  await saveSession(session);
  await saveMessages(messages);

  return { sessionId, session, mediaCount: 0 };
}

// =============================================
// Process .zip File
// =============================================
export async function processZipFile(
  file: File,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const zip = await JSZip.loadAsync(file);
  const sessionId = generateId();

  // Find the .txt file inside the zip
  let chatFileName = '';
  const mediaFiles: { name: string; file: JSZip.JSZipObject }[] = [];

  // Collect all entries first (bounded to prevent zip-bomb entry floods)
  const allEntries: { relativePath: string; entry: JSZip.JSZipObject }[] = [];
  let entryCount = 0;
  zip.forEach((relativePath, zipEntry) => {
    if (!zipEntry.dir) {
      entryCount++;
      if (entryCount <= MAX_ZIP_ENTRIES) {
        allEntries.push({ relativePath, entry: zipEntry });
      }
    }
  });

  if (entryCount > MAX_ZIP_ENTRIES) {
    throw new Error(
      `This ZIP archive contains too many files (${entryCount.toLocaleString()}). Maximum supported is ${MAX_ZIP_ENTRIES.toLocaleString()}.`,
    );
  }

  // Probe each .txt file to find the actual chat file
  const WHATSAPP_DATE_PROBE = /^\s*\[?[\d\u0660-\u0669\u06f0-\u06f9]{1,4}[/.-][\d\u0660-\u0669\u06f0-\u06f9]{1,2}[/.-][\d\u0660-\u0669\u06f0-\u06f9]{1,4}/;

  const txtEntries = allEntries.filter(e =>
    e.relativePath.toLowerCase().endsWith('.txt') &&
    !e.relativePath.startsWith('__MACOSX') &&
    !e.relativePath.startsWith('.')
  );

  // Sort: prefer WhatsApp-named files first (locale-aware), then _chat.txt, then shortest path
  txtEntries.sort((a, b) => {
    const aL = a.relativePath.toLowerCase();
    const bL = b.relativePath.toLowerCase();
    // Match any known locale heuristic from localePatterns.ts
    const aWA = UNIVERSAL.zipHeuristics.some(h => aL.includes(h));
    const bWA = UNIVERSAL.zipHeuristics.some(h => bL.includes(h));
    if (aWA && !bWA) return -1;
    if (bWA && !aWA) return 1;
    if (aL.endsWith('_chat.txt')) return -1;
    if (bL.endsWith('_chat.txt')) return 1;
    return a.relativePath.length - b.relativePath.length;
  });

  if (txtEntries.length === 0) {
    const fileList = allEntries.map(e => e.relativePath).join(', ');
    throw new Error(`No .txt file found in the ZIP. Files found: ${fileList || 'none'}`);
  }

  // Probe each .txt file to find the actual chat file
  let chatText: string = '';
  for (const candidate of txtEntries) {
    try {
      let raw = await candidate.entry.async('string');
      if (raw.length > MAX_TXT_BYTES) {
        throw new Error('The chat text file inside this ZIP exceeds the 100 MB safety limit.');
      }
      // Strip BOM
      if (raw.charCodeAt(0) === 0xFEFF) raw = raw.slice(1);
      // Test first 20 lines for WhatsApp date patterns (cleaning invisible chars first)
      const testLines = raw.split('\n').slice(0, 20);
      const hasMatch = testLines.some(line => {
        const cleaned = line.replace(INVISIBLE_CHARS, '').trim();
        return WHATSAPP_DATE_PROBE.test(cleaned);
      });
      if (hasMatch) {
        chatFileName = candidate.relativePath;
        chatText = raw;
        break;
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('safety limit')) throw err;
      // Skip unreadable files
    }
  }

  if (!chatFileName || !chatText) {
    // Last resort: try the first .txt file anyway
    try {
      let raw = await txtEntries[0].entry.async('string');
      if (raw.length > MAX_TXT_BYTES) {
        throw new Error('The chat text file inside this ZIP exceeds the 100 MB safety limit.');
      }
      if (raw.charCodeAt(0) === 0xFEFF) raw = raw.slice(1);
      chatFileName = txtEntries[0].relativePath;
      chatText = raw;
    } catch (err) {
      if (err instanceof Error && err.message.includes('safety limit')) throw err;
      throw new Error('Could not read any .txt file from the ZIP archive.');
    }
  }

  // All other non-system files (excluding the chosen chat txt) are media
  for (const { relativePath, entry } of allEntries) {
    if (relativePath !== chatFileName &&
        !relativePath.startsWith('__MACOSX') &&
        !relativePath.startsWith('.')) {
      mediaFiles.push({ name: sanitizeArchiveFileName(relativePath), file: entry });
    }
  }

  const parsed: ParsedChat = parseWhatsAppChat(chatText, sessionId);
  const { messages, participants, isGroup } = parsed;

  if (messages.length === 0) {
    // Give a helpful error showing what the first few lines look like
    const preview = chatText.split('\n').slice(0, 5).join(' | ');
    throw new Error(
      `No messages could be parsed from "${chatFileName}". ` +
      `First lines: "${preview.slice(0, 200)}" — ` +
      `This may be an unsupported WhatsApp export format. ` +
      `Ensure you exported using WhatsApp's "Export Chat" feature.`
    );
  }

  // Build media key map: fileName -> mediaKey
  const mediaKeyMap = new Map<string, string>();
  let processed = 0;

  // Save media files (respecting per-file and cumulative uncompressed byte caps)
  let totalMediaBytes = 0;
  for (const { name, file: zipFile } of mediaFiles) {
    if (totalMediaBytes >= MAX_TOTAL_MEDIA_BYTES) break;
    try {
      const mimeType = getMimeType(name);
      const blob = await zipFile.async('blob');
      if (blob.size > MAX_MEDIA_FILE_BYTES) {
        processed++;
        onProgress?.(Math.round((processed / (mediaFiles.length + 1)) * 90));
        continue;
      }
      totalMediaBytes += blob.size;
      const mediaKey = await saveMedia(sessionId, name, new Blob([blob], { type: mimeType }), mimeType);
      mediaKeyMap.set(name, mediaKey);
      mediaKeyMap.set(name.toLowerCase(), mediaKey);
    } catch {
      // Skip unreadable files
    }
    processed++;
    onProgress?.(Math.round((processed / (mediaFiles.length + 1)) * 90));
  }

  // Attach media keys to messages
  for (const msg of messages) {
    if (msg.fileName) {
      const key = mediaKeyMap.get(msg.fileName) ?? mediaKeyMap.get(msg.fileName.toLowerCase());
      if (key) msg.mediaKey = key;
    }
  }

  const { startDate, endDate } = getTimestampBounds(messages);

  // Derive chat name from filename — strip locale-specific prefixes (see localePatterns.ts)
  const rawName = fileBaseName(file.name).replace(INVISIBLE_CHARS, '').trim();
  const name = rawName
    .replace(UNIVERSAL.filenamePrefixes, '')
    .replace(/^[\s\-_–—:]+|[\s\-_–—:]+$/g, '')
    .trim() ||
               (isGroup ? 'Group Chat' : participants.join(' & '));

  const session: ChatSession = {
    id: sessionId,
    name: name || 'WhatsApp Chat',
    participants,
    messageCount: messages.length,
    isGroup,
    startDate,
    endDate,
    createdAt: new Date(),
    size: file.size,
  };

  await saveSession(session);
  await saveMessages(messages);
  onProgress?.(100);

  return { sessionId, session, mediaCount: mediaFiles.length };
}

// =============================================
// Auto-detect and process file
// =============================================
export async function processFile(
  file: File,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.zip')) {
    return processZipFile(file, onProgress);
  } else if (name.endsWith('.txt')) {
    onProgress?.(50);
    const result = await processTxtFile(file);
    onProgress?.(100);
    return result;
  } else {
    throw new Error('Unsupported file type. Please upload a .txt or .zip WhatsApp export file.');
  }
}
