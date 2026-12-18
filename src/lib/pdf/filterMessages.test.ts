import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../chatParser';
import { filterMessages } from './exportChat';
import type { PdfExportOptions } from './types';

function makeOptions(overrides: Partial<PdfExportOptions> = {}): PdfExportOptions {
  return {
    theme: 'light',
    quality: 'standard',
    range: 'all',
    participant: 'all',
    includeMedia: true,
    includeWallpaper: true,
    includeHeader: true,
    includeNotes: true,
    includeSystem: true,
    ...overrides,
  };
}

function makeMessages(
  count: number,
  build?: (i: number) => Partial<ChatMessage>,
): ChatMessage[] {
  const baseTime = Date.parse('2026-01-01T00:00:00.000Z');
  return Array.from({ length: count }, (_, i) => ({
    id: `m-${i}`,
    sessionId: 'sess-1',
    timestamp: new Date(baseTime + i * 60_000),
    sender: i % 2 === 0 ? 'Amara' : 'Jake',
    content: `Message ${i}`,
    type: 'text',
    ...build?.(i),
  }));
}

describe('filterMessages last1000 range', () => {
  it('returns the last 1,000 messages in chronological order for large chats', () => {
    const all = makeMessages(1500);
    const out = filterMessages(all, makeOptions({ range: 'last1000' }));

    expect(out).toHaveLength(1000);
    expect(out[0]?.id).toBe('m-500');
    expect(out[out.length - 1]?.id).toBe('m-1499');
  });

  it('applies participant and includeSystem filters before taking the last 1,000', () => {
    const all = makeMessages(2600, (i) => ({
      sender: i % 10 === 0 ? 'System' : i % 2 === 0 ? 'Amara' : 'Jake',
      type: i % 10 === 0 ? 'system' : 'text',
    }));

    const out = filterMessages(
      all,
      makeOptions({
        range: 'last1000',
        participant: 'Amara',
        includeSystem: false,
      }),
    );

    expect(out).toHaveLength(1000);
    expect(out.every((m) => m.sender === 'Amara' && m.type !== 'system')).toBe(true);
    // Out of indices 0..2599, Amara non-system messages are even i where i % 10 !== 0 (1,040 total).
    // Skipping the first 40 leaves index 102 through index 2598.
    expect(out[0]?.id).toBe('m-102');
    expect(out[out.length - 1]?.id).toBe('m-2598');
  });

  it('returns all messages when the chat has fewer than 1,000 messages', () => {
    const all = makeMessages(300);
    const out = filterMessages(all, makeOptions({ range: 'last1000' }));

    expect(out).toHaveLength(300);
    expect(out[0]?.id).toBe('m-0');
    expect(out[299]?.id).toBe('m-299');
  });
});
