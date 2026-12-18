import { describe, expect, it } from 'vitest';
import { getTimestampBounds, sanitizeArchiveFileName } from './zipHandler';

describe('zipHandler helpers', () => {
  it('computes startDate and endDate for 150,000 messages without stack overflow', () => {
    const base = Date.UTC(2024, 0, 1, 0, 0, 0);
    const messages = Array.from({ length: 150_000 }, (_, i) => ({
      timestamp: new Date(base + (150_000 - 1 - i) * 1000),
    }));

    const { startDate, endDate } = getTimestampBounds(messages);
    expect(startDate.getTime()).toBe(base);
    expect(endDate.getTime()).toBe(base + 149_999 * 1000);
  });

  it('ignores NaN dates in getTimestampBounds', () => {
    const valid = new Date('2025-05-01T12:00:00Z');
    const { startDate, endDate } = getTimestampBounds([
      { timestamp: new Date('invalid') },
      { timestamp: valid },
    ]);
    expect(startDate.getTime()).toBe(valid.getTime());
    expect(endDate.getTime()).toBe(valid.getTime());
  });

  it('sanitizes archive entry names by removing traversal and control characters', () => {
    expect(sanitizeArchiveFileName('../../media/../IMG-20240101.jpg')).toBe('IMG-20240101.jpg');
    expect(sanitizeArchiveFileName('WhatsApp\\Media\\photo\u0000.png')).toBe('photo.png');
    expect(sanitizeArchiveFileName('../..')).toBe('attachment');
  });
});
