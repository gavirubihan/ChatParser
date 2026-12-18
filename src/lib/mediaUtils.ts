// =============================================
// Media Utilities — Blob URL Management
// =============================================
import { getMedia } from './storage';

// =============================================
// Concurrency Queue — max 3 simultaneous IDB reads
// Prevents the browser from stalling when many
// images scroll into view at the same time on a large chat.
// =============================================
interface QueueEntry {
  grant: () => void;
}

let _activeReads = 0;
const _readQueue: QueueEntry[] = [];
const MAX_CONCURRENT_READS = 3;

function acquireReadSlot(signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) return Promise.resolve(false);
  if (_activeReads < MAX_CONCURRENT_READS) {
    _activeReads++;
    return Promise.resolve(true);
  }

  return new Promise<boolean>(resolve => {
    const onAbort = () => {
      const idx = _readQueue.indexOf(entry);
      if (idx !== -1) _readQueue.splice(idx, 1);
      resolve(false);
    };

    const entry: QueueEntry = {
      grant: () => {
        signal?.removeEventListener('abort', onAbort);
        _activeReads++;
        resolve(true);
      },
    };

    signal?.addEventListener('abort', onAbort, { once: true });
    _readQueue.push(entry);
  });
}

function releaseReadSlot(): void {
  _activeReads--;
  const next = _readQueue.shift();
  if (next) next.grant();
}

// =============================================
// URL Cache — avoids re-reading blobs from IDB
// =============================================
const urlCache = new Map<string, string>();
const inFlightReads = new Map<string, Promise<string | null>>();

export function getCachedMediaUrl(mediaKey: string): string | null {
  return urlCache.get(mediaKey) ?? null;
}

export async function getMediaUrl(mediaKey: string, signal?: AbortSignal): Promise<string | null> {
  const cached = urlCache.get(mediaKey);
  if (cached) return cached;

  const existing = inFlightReads.get(mediaKey);
  if (existing) return existing;

  if (signal?.aborted) return null;

  const acquired = await acquireReadSlot(signal);
  if (!acquired) return null;

  const cachedAfterWait = urlCache.get(mediaKey);
  if (cachedAfterWait) {
    releaseReadSlot();
    return cachedAfterWait;
  }

  const inFlightAfterWait = inFlightReads.get(mediaKey);
  if (inFlightAfterWait) {
    releaseReadSlot();
    return inFlightAfterWait;
  }

  const readPromise = (async (): Promise<string | null> => {
    try {
      const blob = await getMedia(mediaKey);
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      urlCache.set(mediaKey, url);
      return url;
    } finally {
      inFlightReads.delete(mediaKey);
      releaseReadSlot();
    }
  })();

  inFlightReads.set(mediaKey, readPromise);
  return readPromise;
}

export function revokeMediaUrl(mediaKey: string): void {
  const url = urlCache.get(mediaKey);
  if (url) {
    URL.revokeObjectURL(url);
    urlCache.delete(mediaKey);
  }
}

export function revokeAllMediaUrls(): void {
  for (const url of urlCache.values()) {
    URL.revokeObjectURL(url);
  }
  urlCache.clear();
}

// =============================================
// Format file sizes
// =============================================
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// =============================================
// Format message timestamps (cached singletons)
// =============================================
const TIME_FORMATTER = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
});

const DATE_LONG_FORMATTER = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

const DATE_SHORT_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function getDayKey(date: Date): number {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

let nextMidnightMs = 0;
let cachedTodayKey = -1;
let cachedYesterdayKey = -1;
const dayLabelCache = new Map<number, string>();

function ensureTodayKeys(): void {
  const nowMs = Date.now();
  if (nowMs < nextMidnightMs && cachedTodayKey !== -1) return;

  const now = new Date(nowMs);
  const todayKey = getDayKey(now);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  nextMidnightMs = tomorrow.getTime();
  if (todayKey !== cachedTodayKey) {
    cachedTodayKey = todayKey;
    cachedYesterdayKey = getDayKey(yesterday);
    dayLabelCache.clear();
  }
}

export function formatTime(date: Date): string {
  return TIME_FORMATTER.format(date);
}

export function formatDate(date: Date): string {
  ensureTodayKeys();
  const key = getDayKey(date);

  if (key === cachedTodayKey) return 'Today';
  if (key === cachedYesterdayKey) return 'Yesterday';

  let label = dayLabelCache.get(key);
  if (label === undefined) {
    label = DATE_LONG_FORMATTER.format(date);
    dayLabelCache.set(key, label);
  }
  return label;
}

export function formatDateShort(date: Date): string {
  return DATE_SHORT_FORMATTER.format(date);
}

// =============================================
// MIME type extraction from blob
// =============================================
export function isImageMime(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

export function isVideoMime(mimeType: string): boolean {
  return mimeType.startsWith('video/');
}

export function isAudioMime(mimeType: string): boolean {
  return mimeType.startsWith('audio/');
}
