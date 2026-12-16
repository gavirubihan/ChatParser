// =============================================
// Canvas page renderer
// ---------------------------------------------
// Lays out chat messages onto A4 pages and yields each finished page as a
// JPEG blob. Only ONE page canvas exists at any time and media is decoded
// per-message then released, so memory stays flat for any chat size.
// Rendering with the browser's own text engine means every script, emoji and
// RTL language is displayed exactly as in the app.
// =============================================

import type { ChatMessage } from '../chatParser';
import type { ChatSession } from '../storage';
import type { MessageNote } from '../../hooks/useMessageActions';
import { UNIVERSAL_FLAT } from '../localePatterns';
import { getSenderColor } from '../colorUtils';
import {
  QUALITY_PRESETS,
  ExportAbortError,
  type PdfExportOptions,
  type PdfTheme,
  type RenderedPage,
} from './types';
import { isRtlText, parseWhatsAppText, wrapRuns, type TextRun, type WrappedLine } from './richText';
import chatDoodleLightUrl from '../../assets/chat-doodle-light.svg';
import chatDoodleDarkUrl from '../../assets/chat-doodle-dark.svg';

// ---------- Page geometry (PDF points, A4) ----------
export const PAGE_W = 595.28;
export const PAGE_H = 841.89;
const MARGIN_X = 22;
const MARGIN_TOP = 24;
const FOOTER_H = 30;
const HEADER_H = 58;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BUBBLE_MAX_W = CONTENT_W * 0.74;
const PAD_X = 9;
const PAD_Y = 6;
const FONT_SIZE = 11;
const LINE_H = 15;
const BUBBLE_GAP = 4;
const RADIUS = 8;
const IMG_MAX_W = 250;
const IMG_MAX_H = 270;
const STICKER_SIZE = 96;

const FONT_STACK =
  '"Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", "Noto Sans Sinhala", "Noto Sans Arabic", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
const MONO_STACK = 'ui-monospace, "SF Mono", Consolas, "Courier New", monospace';
const WALLPAPER_TILE_PT = 280;

const wallpaperImageCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadWallpaperImage(url: string): Promise<HTMLImageElement | null> {
  const cached = wallpaperImageCache.get(url);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      wallpaperImageCache.delete(url);
      resolve(null);
    };
    img.src = url;
  });
  wallpaperImageCache.set(url, promise);
  return promise;
}

interface Palette {
  pageBg: string;
  wallpaperUrl: string | null;
  headerBg: string;
  headerText: string;
  bubbleIn: string;
  bubbleOut: string;
  bubbleBorder: string | null;
  bubbleOutBorder: string | null;
  text: string;
  muted: string;
  pillBg: string;
  pillText: string;
  sysBg: string;
  sysText: string;
  link: string;
  ticks: string;
  chip: string;
  noteBg: string;
  noteText: string;
  noteBar: string;
}

const PALETTES: Record<PdfTheme, Palette> = {
  light: {
    pageBg: '#f7f8f7', wallpaperUrl: chatDoodleLightUrl, headerBg: '#008069', headerText: '#ffffff',
    bubbleIn: '#ffffff', bubbleOut: '#d9fdd3', bubbleBorder: 'rgba(14, 34, 25, 0.08)',
    bubbleOutBorder: 'rgba(0, 128, 105, 0.14)', text: '#0e2219', muted: '#66796f',
    pillBg: '#ffffff', pillText: '#4b6157', sysBg: '#fff3c4', sysText: '#54656f', link: '#027eb5',
    ticks: '#53bdeb', chip: 'rgba(0,0,0,0.05)', noteBg: '#fef3c7', noteText: '#92400e', noteBar: '#f59e0b',
  },
  dark: {
    pageBg: '#0b141a', wallpaperUrl: chatDoodleDarkUrl, headerBg: '#1f2c34', headerText: '#e9edef',
    bubbleIn: '#182329', bubbleOut: '#005c4b', bubbleBorder: 'rgba(233, 237, 239, 0.08)',
    bubbleOutBorder: 'rgba(61, 219, 168, 0.16)', text: '#e8f1ed', muted: '#9bb2a8',
    pillBg: '#182329', pillText: '#9bb2a8', sysBg: '#182229', sysText: '#ffd279', link: '#53bdeb',
    ticks: '#53bdeb', chip: 'rgba(255,255,255,0.07)', noteBg: '#3c2415', noteText: '#fde68a', noteBar: '#f59e0b',
  },
  eco: {
    pageBg: '#ffffff', wallpaperUrl: null, headerBg: '#f1f5f9', headerText: '#0f172a',
    bubbleIn: '#ffffff', bubbleOut: '#f1f5f9', bubbleBorder: '#cbd5e1',
    bubbleOutBorder: '#cbd5e1', text: '#0f172a', muted: '#64748b',
    pillBg: '#f1f5f9', pillText: '#475569', sysBg: '#f1f5f9', sysText: '#475569', link: '#0369a1',
    ticks: '#0284c7', chip: '#f1f5f9', noteBg: '#f8fafc', noteText: '#334155', noteBar: '#94a3b8',
  },
};

// ---------- Canvas abstraction ----------
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface PageCanvas {
  ctx: Ctx;
  width: number;
  height: number;
  toJpeg(quality: number): Promise<Blob>;
  makePattern(size: number, paint: (c: Ctx) => void): CanvasPattern | null;
  dispose(): void;
}

function createPageCanvas(pxW: number, pxH: number): PageCanvas {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(pxW, pxH);
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx) {
      return {
        ctx,
        width: pxW,
        height: pxH,
        toJpeg: (q) => canvas.convertToBlob({ type: 'image/jpeg', quality: q }),
        makePattern: (size, paint) => {
          const p = new OffscreenCanvas(size, size);
          const pc = p.getContext('2d');
          if (!pc) return null;
          paint(pc);
          return ctx.createPattern(p, 'repeat');
        },
        dispose: () => {
          canvas.width = 0;
          canvas.height = 0;
        },
      };
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D is not available in this browser');
  return {
    ctx,
    width: pxW,
    height: pxH,
    toJpeg: (q) =>
      new Promise((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('JPEG encoding failed'))), 'image/jpeg', q)
      ),
    makePattern: (size, paint) => {
      const p = document.createElement('canvas');
      p.width = size;
      p.height = size;
      const pc = p.getContext('2d');
      if (!pc) return null;
      paint(pc);
      return ctx.createPattern(p, 'repeat');
    },
    dispose: () => {
      canvas.width = 0;
      canvas.height = 0;
    },
  };
}

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Lets the browser breathe between pages (UI stays responsive, no timer throttling). */
export function yieldToMain(): Promise<void> {
  const sched = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (sched?.yield) return sched.yield();
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => {
      ch.port1.close();
      resolve();
    };
    ch.port2.postMessage(0);
  });
}

// ---------- Layout primitives ----------
interface Row {
  h: number;
  w: number;
  draw: (ctx: Ctx, x: number, y: number, innerW: number) => void;
}

export interface RenderParams {
  session: ChatSession;
  messages: ChatMessage[];
  options: PdfExportOptions;
  notes?: Record<string, MessageNote>;
  loadMedia: (msg: ChatMessage) => Promise<Blob | null>;
  signal?: AbortSignal;
  /** Stop after this many pages (used for the live preview). */
  maxPages?: number;
}

export interface PageResult extends RenderedPage {
  pageNumber: number;
  messagesDone: number;
}

const YOU_VARIANTS = ['you', 'yo', 'ich', 'moi', 'eu'];
const MEDIA_TYPES = ['image', 'video', 'sticker', 'gif', 'document', 'contact', 'location', 'audio'];

const dayKey = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const dayLabel = (d: Date) =>
  d.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const shortDate = (d: Date) => d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

export async function* renderChatPages(params: RenderParams): AsyncGenerator<PageResult> {
  const { session, messages, options, notes = {}, loadMedia, signal, maxPages } = params;
  const preset = QUALITY_PRESETS[options.quality];
  const S = preset.scale;
  const pal = PALETTES[options.theme];

  const wallpaperImg =
    options.includeWallpaper && pal.wallpaperUrl ? await loadWallpaperImage(pal.wallpaperUrl) : null;
  if (signal?.aborted) throw new ExportAbortError();

  const page = createPageCanvas(Math.round(PAGE_W * S), Math.round(PAGE_H * S));
  const ctx = page.ctx;

  const ownSender =
    session.participants.find((p) => YOU_VARIANTS.includes(p.toLowerCase())) ||
    session.participants[session.participants.length - 1] ||
    '';

  // Pre-paint wallpaper pattern once.
  const tilePx = Math.round(WALLPAPER_TILE_PT * S);
  const pattern = wallpaperImg
    ? page.makePattern(tilePx, (c) => {
        c.drawImage(wallpaperImg, 0, 0, tilePx, tilePx);
      })
    : null;

  // ----- text measuring with cache -----
  const fontOf = (r: TextRun, size = FONT_SIZE) =>
    r.mono
      ? `${size - 0.5}px ${MONO_STACK}`
      : `${r.italic ? 'italic ' : ''}${r.bold ? '600 ' : '400 '}${size}px ${FONT_STACK}`;
  const cache = new Map<string, number>();
  const measure = (r: TextRun, text: string) => {
    const font = fontOf(r);
    const key = font + '|' + text;
    let w = cache.get(key);
    if (w === undefined) {
      ctx.font = font;
      w = ctx.measureText(text).width;
      if (cache.size > 6000) cache.clear();
      cache.set(key, w);
    }
    return w;
  };

  // ----- page state -----
  let pageNo = 0;
  let y = 0;
  const pageLimit = PAGE_H - FOOTER_H;
  let messagesDone = 0;
  let pendingFirstHeader = options.includeHeader;

  const beginPage = () => {
    pageNo++;
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.pageBg;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    if (pattern) {
      ctx.save();
      ctx.scale(1 / S, 1 / S);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, page.width, page.height);
      ctx.restore();
    }
    y = MARGIN_TOP;
    if (pendingFirstHeader && pageNo === 1) {
      drawHeader();
      y = HEADER_H + 14;
      pendingFirstHeader = false;
    }
  };

  const drawHeader = () => {
    const first = messages[0]?.timestamp;
    const lastTs = messages[messages.length - 1]?.timestamp;
    ctx.fillStyle = pal.headerBg;
    ctx.fillRect(0, 0, PAGE_W, HEADER_H);
    if (options.theme === 'eco') {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, HEADER_H - 0.5, PAGE_W, 0.5);
    }
    // avatar
    ctx.fillStyle = options.theme === 'eco' ? '#cbd5e1' : getSenderColor(session.name);
    ctx.beginPath();
    ctx.arc(MARGIN_X + 18, HEADER_H / 2, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 16px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(session.isGroup ? '👥' : (Array.from(session.name)[0] ?? '?').toUpperCase(), MARGIN_X + 18, HEADER_H / 2 + 1);
    // title
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = pal.headerText;
    ctx.font = `600 14.5px ${FONT_STACK}`;
    ctx.fillText(clip(session.name, 44), MARGIN_X + 46, HEADER_H / 2 - 2);
    ctx.globalAlpha = 0.82;
    ctx.font = `400 9.5px ${FONT_STACK}`;
    const range = first && lastTs ? ` · ${shortDate(first)} – ${shortDate(lastTs)}` : '';
    ctx.fillText(
      `${messages.length.toLocaleString()} messages${session.isGroup ? ` · ${session.participants.length} participants` : ''}${range}`,
      MARGIN_X + 46,
      HEADER_H / 2 + 12
    );
    ctx.globalAlpha = 1;
    // badge
    ctx.textAlign = 'right';
    ctx.font = `500 8.5px ${FONT_STACK}`;
    ctx.globalAlpha = 0.8;
    ctx.fillText('Exported with ChatParser', PAGE_W - MARGIN_X, HEADER_H / 2 + 3);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  };

  const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

  const drawFooter = () => {
    ctx.fillStyle = pal.muted;
    ctx.font = `400 8px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 0.9;
    ctx.fillText(`${clip(session.name, 50)}  ·  Page ${pageNo}`, PAGE_W / 2, PAGE_H - 14);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  };

  const flushPage = async (): Promise<PageResult> => {
    drawFooter();
    const blob = await page.toJpeg(preset.jpeg);
    return {
      blob,
      pxWidth: page.width,
      pxHeight: page.height,
      width: Number(PAGE_W.toFixed(2)),
      height: Number(PAGE_H.toFixed(2)),
      pageNumber: pageNo,
      messagesDone,
    };
  };

  // ----- drawing helpers -----
  const pill = (text: string, bg: string, fg: string, size = 9.5, weight = 600, upper = false) => {
    const label = upper ? text.toUpperCase() : text;
    const lines = wrapRuns([{ text: label }], CONTENT_W * 0.8 - 20, (r, t) => {
      ctx.font = `${weight} ${size}px ${FONT_STACK}`;
      void r;
      return ctx.measureText(t).width;
    });
    const lh = size + 4.5;
    const w = Math.max(...lines.map((l) => l.width)) + 20;
    const h = lines.length * lh + 8;
    return {
      h: h + 8,
      draw: (yy: number) => {
        const x = (PAGE_W - w) / 2;
        roundRectPath(ctx, x, yy + 4, w, h, 7);
        ctx.fillStyle = bg;
        ctx.fill();
        if (pal.bubbleBorder) {
          ctx.strokeStyle = pal.bubbleBorder;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
        ctx.fillStyle = fg;
        ctx.font = `${weight} ${size}px ${FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        lines.forEach((l, i) => {
          ctx.fillText(l.segments.map((s) => s.text).join(''), PAGE_W / 2, yy + 4 + 4 + lh * (i + 0.78));
        });
        ctx.textAlign = 'left';
      },
    };
  };

  const textRows = (lines: WrappedLine[], rtl: boolean, color: string, muted = false): Row[] =>
    lines.map((line) => ({
      h: LINE_H,
      w: line.width,
      draw: (c, x, yy, innerW) => {
        c.textBaseline = 'alphabetic';
        const baseY = yy + LINE_H * 0.74;
        if (rtl) {
          (c as CanvasRenderingContext2D).direction = 'rtl';
          c.textAlign = 'right';
          c.font = fontOf({ text: '' });
          c.fillStyle = color;
          c.fillText(line.segments.map((s) => s.text).join(''), x + innerW, baseY);
          (c as CanvasRenderingContext2D).direction = 'ltr';
          c.textAlign = 'left';
          return;
        }
        let cx = x;
        for (const seg of line.segments) {
          c.font = fontOf(seg);
          c.fillStyle = seg.link ? pal.link : color;
          if (muted) c.globalAlpha = 0.85;
          c.fillText(seg.text, cx, baseY);
          if (seg.link) {
            c.fillRect(cx, baseY + 1.2, seg.width, 0.6);
          }
          if (seg.strike) {
            c.fillRect(cx, baseY - FONT_SIZE * 0.3, seg.width, 0.7);
          }
          c.globalAlpha = 1;
          cx += seg.width;
        }
      },
    }));

  const chipRow = (icon: string, label: string, maxW: number): Row => {
    ctx.font = `500 10.5px ${FONT_STACK}`;
    const text = ellipsize(label, maxW - 44, (t) => ctx.measureText(t).width);
    const tw = ctx.measureText(text).width;
    const w = Math.min(maxW, Math.max(110, tw + 44));
    return {
      h: 30,
      w,
      draw: (c, x, yy) => {
        roundRectPath(c, x, yy + 2, w, 26, 6);
        c.fillStyle = pal.chip;
        c.fill();
        c.font = `400 14px ${FONT_STACK}`;
        c.textBaseline = 'middle';
        c.fillStyle = pal.text;
        c.fillText(icon, x + 8, yy + 16);
        c.font = `500 10.5px ${FONT_STACK}`;
        c.fillText(text, x + 30, yy + 16);
        c.textBaseline = 'alphabetic';
      },
    };
  };

  // ----- one message → rows -----
  interface Prepared {
    rows: Row[];
    width: number;
    isOwn: boolean;
    closers: Array<() => void>;
  }

  const prepareBubble = async (msg: ChatMessage): Promise<Prepared> => {
    const isOwn = msg.sender.toLowerCase() === 'you' || msg.sender === ownSender;
    const innerMax = BUBBLE_MAX_W - PAD_X * 2;
    const rows: Row[] = [];
    const closers: Array<() => void> = [];

    // Sender (group chats)
    if (!isOwn && session.isGroup) {
      ctx.font = `600 10px ${FONT_STACK}`;
      const name = ellipsize(msg.sender, innerMax, (t) => ctx.measureText(t).width);
      const nw = ctx.measureText(name).width;
      rows.push({
        h: 14,
        w: nw,
        draw: (c, x, yy) => {
          c.font = `600 10px ${FONT_STACK}`;
          c.fillStyle = getSenderColor(msg.sender);
          c.textBaseline = 'alphabetic';
          c.fillText(name, x, yy + 10.5);
        },
      });
    }

    // Media
    const isMedia = MEDIA_TYPES.includes(msg.type);
    if (options.includeMedia && isMedia) {
      let drawn = false;
      if (['image', 'sticker', 'gif'].includes(msg.type)) {
        const isSticker = msg.type === 'sticker';
        const maxW = isSticker ? STICKER_SIZE : IMG_MAX_W;
        const maxH = isSticker ? STICKER_SIZE : IMG_MAX_H;
        try {
          const blob = await loadMedia(msg);
          if (blob) {
            const bmp = await createImageBitmap(blob, {
              resizeWidth: Math.round(maxW * S * 1.1),
              resizeQuality: 'medium',
            });
            closers.push(() => bmp.close());
            const ratio = bmp.width / bmp.height;
            let dw = maxW;
            let dh = dw / ratio;
            if (dh > maxH) {
              dh = maxH;
              dw = dh * ratio;
            }
            rows.push({
              h: dh + 4,
              w: dw,
              draw: (c, x, yy) => {
                if (isSticker) {
                  c.drawImage(bmp, x, yy, dw, dh);
                } else {
                  c.save();
                  roundRectPath(c, x, yy, dw, dh, 5);
                  c.clip();
                  c.drawImage(bmp, x, yy, dw, dh);
                  c.restore();
                }
              },
            });
            drawn = true;
          }
        } catch {
          /* fall through to chip */
        }
      }
      if (!drawn) {
        const chips: Record<string, [string, string]> = {
          image: ['🖼️', msg.fileName || 'Photo'],
          sticker: ['🎭', 'Sticker'],
          gif: ['🎞️', msg.fileName || 'GIF'],
          video: ['🎬', msg.fileName || 'Video'],
          audio: ['🎤', 'Voice message'],
          document: ['📄', msg.fileName || 'Document'],
          contact: ['👤', msg.fileName || 'Contact card'],
          location: ['📍', 'Shared location'],
        };
        const [icon, label] = chips[msg.type];
        rows.push(chipRow(icon, label, innerMax));
      }
    }

    // Text
    let content = isMedia ? msg.content.replace(UNIVERSAL_FLAT.attachment, '').trim() : msg.content;
    const showText = content && !UNIVERSAL_FLAT.omitted.test(content) && content !== msg.fileName;
    if (!options.includeMedia && isMedia && !showText) {
      content = `[${msg.type}${msg.fileName ? `: ${msg.fileName}` : ''}]`;
    }
    if (showText || (!options.includeMedia && isMedia)) {
      const rtl = isRtlText(content);
      const runs = rtl
        ? [{ text: content }]
        : msg.type === 'deleted'
          ? [{ text: content, italic: true }]
          : parseWhatsAppText(content);
      const lines = wrapRuns(runs, innerMax, measure);
      rows.push(...textRows(lines, rtl, msg.type === 'deleted' ? pal.muted : pal.text));
    }

    // Note
    const note = options.includeNotes ? notes[msg.id] : undefined;
    if (note) {
      const nl = wrapRuns([{ text: `Note: ${note.note}` }], innerMax - 16, measure);
      const nh = nl.length * 13.5 + 8;
      const nw = Math.max(...nl.map((l) => l.width)) + 16;
      rows.push({
        h: nh + 4,
        w: nw,
        draw: (c, x, yy) => {
          roundRectPath(c, x, yy + 3, nw, nh, 4);
          c.fillStyle = pal.noteBg;
          c.fill();
          c.fillStyle = pal.noteBar;
          c.fillRect(x, yy + 3, 2.5, nh);
          c.fillStyle = pal.noteText;
          c.font = `400 9.5px ${FONT_STACK}`;
          c.textBaseline = 'alphabetic';
          nl.forEach((l, i) => c.fillText(l.segments.map((s) => s.text).join(''), x + 9, yy + 3 + 4 + 13.5 * (i + 0.8)));
        },
      });
    }

    // Meta (time + ticks)
    const time = msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    ctx.font = `400 8.5px ${FONT_STACK}`;
    const tw = ctx.measureText(time).width;
    const metaW = tw + (isOwn ? 15 : 0);
    rows.push({
      h: 13,
      w: metaW + 30, // keeps a minimum bubble width
      draw: (c, x, yy, innerW) => {
        c.font = `400 8.5px ${FONT_STACK}`;
        c.fillStyle = pal.muted;
        c.textBaseline = 'alphabetic';
        const right = x + innerW;
        c.textAlign = 'right';
        c.fillText(time, right - (isOwn ? 15 : 0), yy + 9.5);
        if (isOwn) {
          c.fillStyle = pal.ticks;
          c.font = `700 9px ${FONT_STACK}`;
          c.fillText('✓✓', right, yy + 9.5);
        }
        c.textAlign = 'left';
      },
    });

    const width = Math.min(BUBBLE_MAX_W, Math.max(...rows.map((r) => r.w)) + PAD_X * 2);
    return { rows, width, isOwn, closers };
  };

  const drawBubbleChunk = (rows: Row[], width: number, isOwn: boolean) => {
    const h = rows.reduce((s, r) => s + r.h, 0) + PAD_Y * 2 - 2;
    const x = isOwn ? PAGE_W - MARGIN_X - width : MARGIN_X;
    roundRectPath(ctx, x, y, width, h, RADIUS);
    ctx.fillStyle = isOwn ? pal.bubbleOut : pal.bubbleIn;
    ctx.fill();
    const border = isOwn ? pal.bubbleOutBorder : pal.bubbleBorder;
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    let ry = y + PAD_Y;
    const innerW = width - PAD_X * 2;
    for (const r of rows) {
      r.draw(ctx, x + PAD_X, ry, innerW);
      ry += r.h;
    }
    y += h + BUBBLE_GAP;
  };

  // ----- main layout loop -----
  const pageBodyH = PAGE_H - FOOTER_H - MARGIN_TOP;
  const pending: PageResult[] = [];

  /** Closes the current page if `needed` points do not fit, queueing the finished page. */
  const ensure = async (needed: number) => {
    if (y + needed <= pageLimit) return;
    if (y <= MARGIN_TOP + 1 && pageNo > 0) return; // empty page: nothing to gain by breaking
    pending.push(await flushPage());
    beginPage();
  };

  try {
    beginPage();

    if (options.includeSystem) {
      const p = pill('🔒 Messages and calls are end-to-end encrypted. Exported with ChatParser.', pal.sysBg, pal.sysText, 9, 500);
      await ensure(p.h);
      p.draw(y);
      y += p.h;
    }

    let prevDay = -1;

    for (let i = 0; i < messages.length; i++) {
      if (signal?.aborted) throw new ExportAbortError();
      const msg = messages[i];

      // Emit any finished pages produced by earlier messages.
      while (pending.length) {
        yield pending.shift()!;
        if (maxPages && pageNo > maxPages) return;
        await yieldToMain();
        if (signal?.aborted) throw new ExportAbortError();
      }
      if (maxPages && pageNo > maxPages) return;

      const key = dayKey(msg.timestamp);
      const needSep = key !== prevDay;
      prevDay = key;

      let sepBlock: ReturnType<typeof pill> | null = null;
      if (needSep) sepBlock = pill(dayLabel(msg.timestamp), pal.pillBg, pal.pillText, 9, 600, true);

      if (msg.type === 'system') {
        if (!options.includeSystem) {
          messagesDone = i + 1;
          if (sepBlock) prevDay = -1; // re-announce the day on the next visible message
          continue;
        }
        const sys = pill(msg.content, pal.sysBg, pal.sysText, 9.5, 400);
        await ensure((sepBlock?.h ?? 0) + sys.h);
        if (sepBlock) {
          sepBlock.draw(y);
          y += sepBlock.h;
        }
        sys.draw(y);
        y += sys.h;
        messagesDone = i + 1;
        continue;
      }

      const prepared = await prepareBubble(msg);
      try {
        const totalH = prepared.rows.reduce((s, r) => s + r.h, 0) + PAD_Y * 2;
        const keep = Math.min(totalH, pageBodyH);
        await ensure((sepBlock?.h ?? 0) + Math.min(keep, 70));
        if (sepBlock) {
          sepBlock.draw(y);
          y += sepBlock.h;
        }
        if (totalH <= pageBodyH) await ensure(totalH);

        // Draw (split across pages only when one bubble exceeds a full page).
        let rest = prepared.rows;
        while (rest.length) {
          const avail = pageLimit - y - PAD_Y * 2;
          let take = 0;
          let used = 0;
          while (take < rest.length && used + rest[take].h <= avail) {
            used += rest[take].h;
            take++;
          }
          if (take === 0) {
            if (y <= MARGIN_TOP + 1) take = 1; // single row taller than a page: force
            else {
              pending.push(await flushPage());
              beginPage();
              continue;
            }
          }
          drawBubbleChunk(rest.slice(0, take), prepared.width, prepared.isOwn);
          rest = rest.slice(take);
          if (rest.length) {
            pending.push(await flushPage());
            beginPage();
          }
        }
      } finally {
        prepared.closers.forEach((fn) => fn());
      }
      messagesDone = i + 1;
    }

    // Emit remaining + final page
    while (pending.length) yield pending.shift()!;
    messagesDone = messages.length;
    yield await flushPage();
  } finally {
    page.dispose();
  }
}

function ellipsize(text: string, maxW: number, width: (t: string) => number): string {
  if (width(text) <= maxW) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (width(text.slice(0, mid) + '…') <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return text.slice(0, lo) + '…';
}
