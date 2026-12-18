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
const MARGIN_X = 28;
const MARGIN_TOP = 26;
const FOOTER_H = 34;
const HEADER_H = 74;
const HEADER_ACCENT_H = 3;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BUBBLE_MAX_W = CONTENT_W * 0.72;
const PAD_X = 11.5;
const PAD_Y = 8;
const FONT_SIZE = 10.5;
const LINE_H = 15.5;
const GROUP_GAP = 3.5;
const TURN_GAP = 9;
const RADIUS = 11;
const TAIL_RADIUS = 3;
const IMG_MAX_W = 340;
const IMG_MAX_H = 280;
const STICKER_SIZE = 104;
const AVATAR_SIZE = 20;
const AVATAR_GAP = 8;

const DISPLAY_STACK =
  '"Schibsted Grotesk", "Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif';
const FONT_STACK =
  '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", "Noto Sans Sinhala", "Noto Sans Arabic", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
const MONO_STACK = '"JetBrains Mono", ui-monospace, "SF Mono", Consolas, monospace';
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
  headerAccent: string;
  headerText: string;
  headerSub: string;
  headerBadgeBg: string;
  headerBadgeText: string;
  bubbleIn: string;
  bubbleOut: string;
  bubbleBorder: string | null;
  bubbleOutBorder: string | null;
  bubbleShadow: string | null;
  mediaFrame: string;
  text: string;
  muted: string;
  pillBg: string;
  pillBorder: string;
  pillText: string;
  sysBg: string;
  sysBorder: string;
  sysText: string;
  link: string;
  ticks: string;
  chipBg: string;
  chipBorder: string;
  chipIconBg: string;
  chipIconInk: string;
  noteBg: string;
  noteText: string;
  noteBar: string;
  footerRule: string;
}

const PALETTES: Record<PdfTheme, Palette> = {
  light: {
    pageBg: '#f4faf6',
    wallpaperUrl: chatDoodleLightUrl,
    headerBg: '#0f2a22',
    headerAccent: '#00a884',
    headerText: '#ffffff',
    headerSub: 'rgba(232, 241, 237, 0.78)',
    headerBadgeBg: 'rgba(0, 168, 132, 0.2)',
    headerBadgeText: '#8ce9c8',
    bubbleIn: '#ffffff',
    bubbleOut: '#dcf4e8',
    bubbleBorder: 'rgba(14, 34, 25, 0.08)',
    bubbleOutBorder: 'rgba(0, 168, 132, 0.22)',
    bubbleShadow: 'rgba(14, 34, 25, 0.06)',
    mediaFrame: 'rgba(14, 34, 25, 0.08)',
    text: '#0e2219',
    muted: '#66796f',
    pillBg: '#ffffff',
    pillBorder: '#dbe9e0',
    pillText: '#4b6157',
    sysBg: '#eef6f1',
    sysBorder: '#dbe9e0',
    sysText: '#4b6157',
    link: '#00755d',
    ticks: '#00a884',
    chipBg: '#f4faf6',
    chipBorder: '#dbe9e0',
    chipIconBg: '#dcf4e8',
    chipIconInk: '#00755d',
    noteBg: '#fef9e7',
    noteText: '#78350f',
    noteBar: '#f59e0b',
    footerRule: '#dbe9e0',
  },
  dark: {
    pageBg: '#091410',
    wallpaperUrl: chatDoodleDarkUrl,
    headerBg: '#0f1f19',
    headerAccent: '#00a884',
    headerText: '#e8f1ed',
    headerSub: '#9bb2a8',
    headerBadgeBg: 'rgba(0, 168, 132, 0.16)',
    headerBadgeText: '#3ddba8',
    bubbleIn: '#13241d',
    bubbleOut: '#0c3b2f',
    bubbleBorder: 'rgba(232, 241, 237, 0.09)',
    bubbleOutBorder: 'rgba(61, 219, 168, 0.2)',
    bubbleShadow: null,
    mediaFrame: 'rgba(232, 241, 237, 0.1)',
    text: '#e8f1ed',
    muted: '#8da59b',
    pillBg: '#13241d',
    pillBorder: 'rgba(232, 241, 237, 0.1)',
    pillText: '#9bb2a8',
    sysBg: '#101e18',
    sysBorder: 'rgba(232, 241, 237, 0.08)',
    sysText: '#9bb2a8',
    link: '#3ddba8',
    ticks: '#3ddba8',
    chipBg: 'rgba(255, 255, 255, 0.04)',
    chipBorder: 'rgba(232, 241, 237, 0.1)',
    chipIconBg: 'rgba(0, 168, 132, 0.18)',
    chipIconInk: '#3ddba8',
    noteBg: '#2e2112',
    noteText: '#fde68a',
    noteBar: '#f59e0b',
    footerRule: 'rgba(232, 241, 237, 0.1)',
  },
  eco: {
    pageBg: '#ffffff',
    wallpaperUrl: null,
    headerBg: '#f7faf8',
    headerAccent: '#00a884',
    headerText: '#0e2219',
    headerSub: '#4b6157',
    headerBadgeBg: '#e1f5ec',
    headerBadgeText: '#00755d',
    bubbleIn: '#ffffff',
    bubbleOut: '#f4faf6',
    bubbleBorder: '#cbd8d0',
    bubbleOutBorder: '#b3d4c4',
    bubbleShadow: null,
    mediaFrame: '#dbe9e0',
    text: '#0e2219',
    muted: '#5f7268',
    pillBg: '#f7faf8',
    pillBorder: '#dbe9e0',
    pillText: '#4b6157',
    sysBg: '#f7faf8',
    sysBorder: '#e2ece6',
    sysText: '#4b6157',
    link: '#00755d',
    ticks: '#008069',
    chipBg: '#f7faf8',
    chipBorder: '#dbe9e0',
    chipIconBg: '#e9f5ee',
    chipIconInk: '#00755d',
    noteBg: '#f8fafc',
    noteText: '#334155',
    noteBar: '#64748b',
    footerRule: '#dbe9e0',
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

function bubbleRectPath(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  tl: number,
  tr: number,
  br: number,
  bl: number
) {
  const maxR = Math.min(w / 2, h / 2);
  const rTL = Math.min(tl, maxR);
  const rTR = Math.min(tr, maxR);
  const rBR = Math.min(br, maxR);
  const rBL = Math.min(bl, maxR);
  ctx.beginPath();
  ctx.moveTo(x + rTL, y);
  ctx.lineTo(x + w - rTR, y);
  ctx.arcTo(x + w, y, x + w, y + rTR, rTR);
  ctx.lineTo(x + w, y + h - rBR);
  ctx.arcTo(x + w, y + h, x + w - rBR, y + h, rBR);
  ctx.lineTo(x + rBL, y + h);
  ctx.arcTo(x, y + h, x, y + h - rBL, rBL);
  ctx.lineTo(x, y + rTL);
  ctx.arcTo(x, y, x + rTL, y, rTL);
  ctx.closePath();
}

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  bubbleRectPath(ctx, x, y, w, h, r, r, r, r);
}

// ---------- Vector icon helpers (no OS emoji fallback) ----------
function drawGroupVectorIcon(ctx: Ctx, cx: number, cy: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Left person
  ctx.beginPath();
  ctx.arc(cx - 3.2, cy - 3.2, 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - 3.2, cy + 5.8, 5.2, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  // Right person (secondary silhouette)
  ctx.beginPath();
  ctx.arc(cx + 3.8, cy - 2.6, 2.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 3.8, cy + 5.4, 4.2, Math.PI * 1.35, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();
}

function drawLockVectorIcon(ctx: Ctx, cx: number, cy: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  roundRectPath(ctx, cx - 3.6, cy - 0.6, 7.2, 5.4, 1.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - 1.3, 2.2, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawDoubleCheck(ctx: Ctx, rightX: number, baseY: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // First check
  ctx.beginPath();
  ctx.moveTo(rightX - 11.2, baseY - 2.4);
  ctx.lineTo(rightX - 9.0, baseY - 0.2);
  ctx.lineTo(rightX - 4.8, baseY - 5.2);
  ctx.stroke();
  // Second check
  ctx.beginPath();
  ctx.moveTo(rightX - 7.6, baseY - 2.4);
  ctx.lineTo(rightX - 5.6, baseY - 0.2);
  ctx.lineTo(rightX - 1.2, baseY - 5.2);
  ctx.stroke();
  ctx.restore();
}

function drawMediaVectorIcon(ctx: Ctx, type: string, cx: number, cy: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.35;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (type === 'video') {
    roundRectPath(ctx, cx - 5.5, cy - 4, 11, 8, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 1.5, cy - 2);
    ctx.lineTo(cx + 2.5, cy);
    ctx.lineTo(cx - 1.5, cy + 2);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'audio') {
    const heights = [4, 8.5, 6, 9.5, 4.5];
    heights.forEach((h, idx) => {
      const bx = cx - 4.8 + idx * 2.4;
      ctx.beginPath();
      ctx.moveTo(bx, cy - h / 2);
      ctx.lineTo(bx, cy + h / 2);
      ctx.stroke();
    });
  } else if (type === 'document') {
    roundRectPath(ctx, cx - 4.5, cy - 5.5, 9, 11, 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 2.2, cy - 1.2);
    ctx.lineTo(cx + 2.2, cy - 1.2);
    ctx.moveTo(cx - 2.2, cy + 1.8);
    ctx.lineTo(cx + 1.4, cy + 1.8);
    ctx.stroke();
  } else if (type === 'location') {
    ctx.beginPath();
    ctx.arc(cx, cy - 1.5, 3.6, Math.PI, 0);
    ctx.lineTo(cx, cy + 5.5);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 1.5, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'contact') {
    ctx.beginPath();
    ctx.arc(cx, cy - 2.2, 2.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 5, 4.5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    // Photo / GIF / Sticker frame
    roundRectPath(ctx, cx - 5.2, cy - 4.6, 10.4, 9.2, 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 1.6, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 4.5, cy + 3.2);
    ctx.lineTo(cx - 1.2, cy + 0.2);
    ctx.lineTo(cx + 1.2, cy + 2.2);
    ctx.lineTo(cx + 3.2, cy + 0.6);
    ctx.lineTo(cx + 4.8, cy + 3.2);
    ctx.stroke();
  }

  ctx.restore();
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
  d.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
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
      ? `${size - 0.8}px ${MONO_STACK}`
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

  const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

  const drawHeader = () => {
    const first = messages[0]?.timestamp;
    const lastTs = messages[messages.length - 1]?.timestamp;

    ctx.fillStyle = pal.headerBg;
    ctx.fillRect(0, 0, PAGE_W, HEADER_H);
    ctx.fillStyle = pal.headerAccent;
    ctx.fillRect(0, 0, PAGE_W, HEADER_ACCENT_H);
    if (options.theme === 'eco') {
      ctx.fillStyle = pal.footerRule;
      ctx.fillRect(0, HEADER_H - 0.6, PAGE_W, 0.6);
    }

    const contentMidY = HEADER_ACCENT_H + (HEADER_H - HEADER_ACCENT_H) / 2;
    const avatarR = 19;
    const avatarCx = MARGIN_X + avatarR;
    const avatarCy = contentMidY;

    // Avatar ring + fill
    ctx.fillStyle = options.theme === 'eco' ? pal.chipIconBg : getSenderColor(session.name);
    ctx.beginPath();
    ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
    ctx.fill();

    if (options.theme !== 'eco') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const avatarFg = options.theme === 'eco' ? pal.chipIconInk : '#ffffff';
    if (session.isGroup) {
      drawGroupVectorIcon(ctx, avatarCx, avatarCy, avatarFg);
    } else {
      ctx.fillStyle = avatarFg;
      ctx.font = `700 15.5px ${DISPLAY_STACK}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((Array.from(session.name)[0] ?? '?').toUpperCase(), avatarCx, avatarCy + 0.5);
    }

    // Right badge ("ChatParser")
    const badgeText = 'ChatParser';
    ctx.font = `600 8px ${MONO_STACK}`;
    const badgeTextW = ctx.measureText(badgeText).width;
    const badgeW = badgeTextW + 16;
    const badgeH = 19;
    const badgeX = PAGE_W - MARGIN_X - badgeW;
    const badgeY = contentMidY - badgeH / 2;
    roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, badgeH / 2);
    ctx.fillStyle = pal.headerBadgeBg;
    ctx.fill();
    ctx.fillStyle = pal.headerBadgeText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.4);

    // Chat title & metadata constrained left of the badge
    const textX = MARGIN_X + avatarR * 2 + 13;
    const textMaxW = badgeX - textX - 14;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = pal.headerText;
    ctx.font = `700 15px ${DISPLAY_STACK}`;
    const titleText = ellipsize(session.name, textMaxW, (t) => ctx.measureText(t).width);
    ctx.fillText(titleText, textX, contentMidY - 3);

    ctx.fillStyle = pal.headerSub;
    ctx.font = `400 9.2px ${FONT_STACK}`;
    const range = first && lastTs ? `  ·  ${shortDate(first)} – ${shortDate(lastTs)}` : '';
    const subText = ellipsize(
      `${messages.length.toLocaleString()} messages${session.isGroup ? `  ·  ${session.participants.length} participants` : ''}${range}`,
      textMaxW,
      (t) => ctx.measureText(t).width
    );
    ctx.fillText(subText, textX, contentMidY + 12.5);
  };

  const drawFooter = () => {
    const ruleY = PAGE_H - FOOTER_H + 8;
    ctx.fillStyle = pal.footerRule;
    ctx.fillRect(MARGIN_X, ruleY, CONTENT_W, 0.5);

    const textY = PAGE_H - 12;
    ctx.fillStyle = pal.muted;
    ctx.textBaseline = 'alphabetic';

    ctx.font = `500 8px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(clip(session.name, 34), MARGIN_X, textY);

    ctx.font = `500 7.8px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText('Created by chatparser.online', PAGE_W / 2, textY);

    ctx.font = `500 8px ${MONO_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText(`Page ${pageNo}`, PAGE_W - MARGIN_X, textY);

    ctx.textAlign = 'left';
  };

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
  interface PillOpts {
    text: string;
    bg: string;
    border?: string;
    fg: string;
    size?: number;
    weight?: number;
    capsule?: boolean;
    lockIcon?: boolean;
    shadow?: string | null;
  }

  const pill = (opts: PillOpts) => {
    const {
      text,
      bg,
      border,
      fg,
      size = 8.5,
      weight = 600,
      capsule = false,
      lockIcon = false,
      shadow = null,
    } = opts;
    const iconGap = lockIcon ? 14 : 0;
    const lines = wrapRuns([{ text }], CONTENT_W * 0.78 - 26 - iconGap, (r, t) => {
      ctx.font = `${weight} ${size}px ${FONT_STACK}`;
      void r;
      return ctx.measureText(t).width;
    });
    const lh = size + 4.5;
    const textMaxW = lines.length ? Math.max(...lines.map((l) => l.width)) : 0;
    const w = textMaxW + 26 + iconGap;
    const h = Math.max(20, lines.length * lh + 8);
    const r = capsule ? h / 2 : 9;

    return {
      h: h + 10,
      draw: (yy: number) => {
        const x = (PAGE_W - w) / 2;
        const boxY = yy + 4;
        if (shadow) {
          ctx.save();
          ctx.shadowColor = shadow;
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 1.5;
          roundRectPath(ctx, x, boxY, w, h, r);
          ctx.fillStyle = bg;
          ctx.fill();
          ctx.restore();
        } else {
          roundRectPath(ctx, x, boxY, w, h, r);
          ctx.fillStyle = bg;
          ctx.fill();
        }
        if (border) {
          roundRectPath(ctx, x, boxY, w, h, r);
          ctx.strokeStyle = border;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }

        if (lockIcon && lines.length === 1) {
          const contentX = x + 13;
          drawLockVectorIcon(ctx, contentX + 4, boxY + h / 2 - 0.5, fg);
          ctx.fillStyle = fg;
          ctx.font = `${weight} ${size}px ${FONT_STACK}`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(lines[0].segments.map((s) => s.text).join(''), contentX + iconGap, boxY + h / 2 + 0.3);
          ctx.textBaseline = 'alphabetic';
          return;
        }

        ctx.fillStyle = fg;
        ctx.font = `${weight} ${size}px ${FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        lines.forEach((l, i) => {
          ctx.fillText(
            l.segments.map((s) => s.text).join(''),
            PAGE_W / 2,
            boxY + 4 + lh * (i + 0.78)
          );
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
            c.fillRect(cx, baseY + 1.4, seg.width, 0.55);
          }
          if (seg.strike) {
            c.fillRect(cx, baseY - FONT_SIZE * 0.3, seg.width, 0.7);
          }
          c.globalAlpha = 1;
          cx += seg.width;
        }
      },
    }));

  const chipRow = (type: string, label: string, maxW: number): Row => {
    ctx.font = `500 10px ${FONT_STACK}`;
    const text = ellipsize(label, maxW - 48, (t) => ctx.measureText(t).width);
    const tw = ctx.measureText(text).width;
    const w = Math.min(maxW, Math.max(132, tw + 48));
    return {
      h: 36,
      w,
      draw: (c, x, yy) => {
        roundRectPath(c, x, yy + 2, w, 30, 8);
        c.fillStyle = pal.chipBg;
        c.fill();
        c.strokeStyle = pal.chipBorder;
        c.lineWidth = 0.55;
        c.stroke();

        // Tinted vector icon badge
        roundRectPath(c, x + 5, yy + 6, 22, 22, 6);
        c.fillStyle = pal.chipIconBg;
        c.fill();
        drawMediaVectorIcon(c, type, x + 16, yy + 17, pal.chipIconInk);

        c.font = `500 10px ${FONT_STACK}`;
        c.textBaseline = 'middle';
        c.fillStyle = pal.text;
        c.fillText(text, x + 34, yy + 17.5);
        c.textBaseline = 'alphabetic';
      },
    };
  };

  // ----- one message → rows -----
  interface Prepared {
    rows: Row[];
    width: number;
    isOwn: boolean;
    isFirstInGroup: boolean;
    isStandaloneSticker: boolean;
    senderName: string;
    timeLabel: string;
    closers: Array<() => void>;
  }

  const prepareBubble = async (msg: ChatMessage, isFirstInGroup: boolean): Promise<Prepared> => {
    const isOwn = msg.sender.toLowerCase() === 'you' || msg.sender === ownSender;
    const leftGutter = !isOwn && session.isGroup ? AVATAR_SIZE + AVATAR_GAP : 0;
    const maxBubbleW = BUBBLE_MAX_W - leftGutter;
    const innerMax = maxBubbleW - PAD_X * 2;
    const rows: Row[] = [];
    const closers: Array<() => void> = [];

    // Pre-evaluate text and note so we know if sticker is standalone
    const isMedia = MEDIA_TYPES.includes(msg.type);
    let content = isMedia ? msg.content.replace(UNIVERSAL_FLAT.attachment, '').trim() : msg.content;
    const showText = Boolean(content && !UNIVERSAL_FLAT.omitted.test(content) && content !== msg.fileName);
    if (!options.includeMedia && isMedia && !showText) {
      content = `[${msg.type}${msg.fileName ? `: ${msg.fileName}` : ''}]`;
    }
    const hasTextBlock = Boolean(showText || (!options.includeMedia && isMedia));
    const note = options.includeNotes ? notes[msg.id] : undefined;

    // Sender (group chats, first bubble of cluster only)
    if (!isOwn && session.isGroup && isFirstInGroup) {
      ctx.font = `600 9.5px ${FONT_STACK}`;
      const name = ellipsize(msg.sender, innerMax, (t) => ctx.measureText(t).width);
      const nw = ctx.measureText(name).width;
      rows.push({
        h: 15,
        w: nw,
        draw: (c, x, yy) => {
          c.font = `600 9.5px ${FONT_STACK}`;
          c.fillStyle = getSenderColor(msg.sender);
          c.textBaseline = 'alphabetic';
          c.fillText(name, x, yy + 10);
        },
      });
    }

    // Media
    let drewBitmapSticker = false;
    if (options.includeMedia && isMedia) {
      let drawn = false;
      if (['image', 'sticker', 'gif'].includes(msg.type)) {
        const isSticker = msg.type === 'sticker';
        const maxW = isSticker ? STICKER_SIZE : Math.min(IMG_MAX_W, innerMax);
        const maxH = isSticker ? STICKER_SIZE : IMG_MAX_H;
        try {
          const blob = await loadMedia(msg);
          if (blob) {
            const bmp = await createImageBitmap(blob, {
              resizeWidth: Math.round(maxW * S * 1.15),
              resizeQuality: 'high',
            });
            closers.push(() => bmp.close());
            const ratio = bmp.width / bmp.height;
            let dw = maxW;
            let dh = dw / ratio;
            if (dh > maxH) {
              dh = maxH;
              dw = dh * ratio;
            }
            const extraGap = hasTextBlock || note ? 7 : 3;
            rows.push({
              h: dh + extraGap,
              w: dw,
              draw: (c, x, yy, innerW) => {
                // Center horizontally inside bubble so captions never leave an awkward side gap
                const drawX = isSticker ? x : x + Math.max(0, (innerW - dw) / 2);
                if (isSticker) {
                  c.drawImage(bmp, drawX, yy, dw, dh);
                } else {
                  c.save();
                  roundRectPath(c, drawX, yy, dw, dh, 7);
                  c.clip();
                  c.drawImage(bmp, drawX, yy, dw, dh);
                  c.restore();
                  roundRectPath(c, drawX, yy, dw, dh, 7);
                  c.strokeStyle = pal.mediaFrame;
                  c.lineWidth = 0.5;
                  c.stroke();
                }
              },
            });
            drawn = true;
            if (isSticker) drewBitmapSticker = true;
          }
        } catch {
          /* fall through to chip */
        }
      }
      if (!drawn) {
        const labels: Record<string, string> = {
          image: msg.fileName || 'Photo',
          sticker: 'Sticker',
          gif: msg.fileName || 'GIF',
          video: msg.fileName || 'Video',
          audio: msg.fileName || 'Voice message',
          document: msg.fileName || 'Document',
          contact: msg.fileName || 'Contact card',
          location: 'Shared location',
        };
        rows.push(chipRow(msg.type, labels[msg.type] || 'Attachment', innerMax));
      }
    }

    const isStandaloneSticker = drewBitmapSticker && !hasTextBlock && !note;

    // Text
    if (hasTextBlock) {
      const rtl = isRtlText(content);
      const runs = rtl
        ? [{ text: content }]
        : msg.type === 'deleted'
          ? [{ text: content, italic: true }]
          : parseWhatsAppText(content);
      const lines = wrapRuns(runs, innerMax, measure);
      rows.push(...textRows(lines, rtl, msg.type === 'deleted' ? pal.muted : pal.text, msg.type === 'deleted'));
    }

    // Note
    if (note) {
      const nl = wrapRuns([{ text: note.note }], innerMax - 18, measure);
      const nh = nl.length * 13.5 + 19;
      const noteLabelW = 36;
      const nw = Math.max(noteLabelW, ...nl.map((l) => l.width)) + 18;
      rows.push({
        h: nh + 6,
        w: nw,
        draw: (c, x, yy) => {
          const boxY = yy + 4;
          roundRectPath(c, x, boxY, nw, nh, 6);
          c.fillStyle = pal.noteBg;
          c.fill();
          // Rounded left bar
          bubbleRectPath(c, x, boxY, 3, nh, 6, 0, 0, 6);
          c.fillStyle = pal.noteBar;
          c.fill();

          c.fillStyle = pal.noteText;
          c.font = `700 7px ${MONO_STACK}`;
          c.textBaseline = 'alphabetic';
          c.fillText('NOTE', x + 9, boxY + 10.5);

          c.font = `400 9.5px ${FONT_STACK}`;
          nl.forEach((l, i) =>
            c.fillText(l.segments.map((s) => s.text).join(''), x + 9, boxY + 15 + 13.5 * (i + 0.72))
          );
        },
      });
    }

    // Meta (time + vector ticks)
    const timeLabel = msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    ctx.font = `500 8px ${MONO_STACK}`;
    const tw = ctx.measureText(timeLabel).width;
    const metaW = tw + (isOwn ? 15 : 0);

    if (!isStandaloneSticker) {
      rows.push({
        h: 13,
        w: metaW + 24, // keeps a clean minimum bubble width
        draw: (c, x, yy, innerW) => {
          c.font = `500 8px ${MONO_STACK}`;
          c.fillStyle = pal.muted;
          c.textBaseline = 'alphabetic';
          const right = x + innerW;
          c.textAlign = 'right';
          c.fillText(timeLabel, right - (isOwn ? 15 : 0), yy + 10);
          if (isOwn) {
            drawDoubleCheck(c, right, yy + 10.2, pal.ticks);
          }
          c.textAlign = 'left';
        },
      });
    }

    const width = Math.min(maxBubbleW, Math.max(...rows.map((r) => r.w)) + PAD_X * 2);
    return {
      rows,
      width,
      isOwn,
      isFirstInGroup,
      isStandaloneSticker,
      senderName: msg.sender,
      timeLabel,
      closers,
    };
  };

  const drawSenderAvatar = (x: number, yy: number, senderName: string) => {
    const r = AVATAR_SIZE / 2;
    const cx = x + r;
    const cy = yy + r;
    ctx.fillStyle = getSenderColor(senderName);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 9px ${DISPLAY_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((Array.from(senderName)[0] ?? '?').toUpperCase(), cx, cy + 0.4);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  };

  const drawStandaloneSticker = (prepared: Prepared) => {
    const stickerRow = prepared.rows[prepared.rows.length - 1];
    if (!stickerRow) return;
    const leftGutter = !prepared.isOwn && session.isGroup ? AVATAR_SIZE + AVATAR_GAP : 0;
    const stickerW = stickerRow.w;
    const blockW = Math.max(stickerW, 56);
    const x = prepared.isOwn ? PAGE_W - MARGIN_X - blockW : MARGIN_X + leftGutter;

    if (!prepared.isOwn && session.isGroup && prepared.isFirstInGroup) {
      drawSenderAvatar(MARGIN_X, y, prepared.senderName);
    }

    let ry = y;
    for (const r of prepared.rows) {
      r.draw(ctx, x, ry, blockW);
      ry += r.h;
    }

    // Small frosted pill below sticker for timestamp
    ctx.font = `500 8px ${MONO_STACK}`;
    const tw = ctx.measureText(prepared.timeLabel).width;
    const pillW = tw + (prepared.isOwn ? 27 : 14);
    const pillH = 15;
    const pillX = prepared.isOwn ? x + blockW - pillW : x;
    const pillY = ry + 1;
    roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = pal.pillBg;
    ctx.fill();
    ctx.strokeStyle = pal.pillBorder;
    ctx.lineWidth = 0.5;
    ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(prepared.timeLabel, pillX + 7, pillY + pillH / 2 + 0.4);
    if (prepared.isOwn) {
      drawDoubleCheck(ctx, pillX + pillW - 6, pillY + pillH / 2 + 2.8, pal.ticks);
    }
    ctx.textBaseline = 'alphabetic';

    y = pillY + pillH;
  };

  const drawBubbleChunk = (
    rows: Row[],
    width: number,
    isOwn: boolean,
    isFirstChunkOfCluster: boolean,
    senderName: string
  ) => {
    const h = rows.reduce((s, r) => s + r.h, 0) + PAD_Y * 2 - 2;
    const leftGutter = !isOwn && session.isGroup ? AVATAR_SIZE + AVATAR_GAP : 0;
    const x = isOwn ? PAGE_W - MARGIN_X - width : MARGIN_X + leftGutter;

    if (!isOwn && session.isGroup && isFirstChunkOfCluster) {
      drawSenderAvatar(MARGIN_X, y + 1, senderName);
    }

    const tl = !isOwn && isFirstChunkOfCluster ? TAIL_RADIUS : RADIUS;
    const tr = isOwn && isFirstChunkOfCluster ? TAIL_RADIUS : RADIUS;

    if (pal.bubbleShadow) {
      ctx.save();
      ctx.shadowColor = pal.bubbleShadow;
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 1.5;
      bubbleRectPath(ctx, x, y, width, h, tl, tr, RADIUS, RADIUS);
      ctx.fillStyle = isOwn ? pal.bubbleOut : pal.bubbleIn;
      ctx.fill();
      ctx.restore();
    } else {
      bubbleRectPath(ctx, x, y, width, h, tl, tr, RADIUS, RADIUS);
      ctx.fillStyle = isOwn ? pal.bubbleOut : pal.bubbleIn;
      ctx.fill();
    }

    const border = isOwn ? pal.bubbleOutBorder : pal.bubbleBorder;
    if (border) {
      bubbleRectPath(ctx, x, y, width, h, tl, tr, RADIUS, RADIUS);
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
    y += h;
  };

  // ----- main layout loop -----
  const pageBodyH = PAGE_H - FOOTER_H - MARGIN_TOP;
  const pending: PageResult[] = [];

  /** Closes the current page if `needed` points do not fit, queueing the finished page. */
  const ensure = async (needed: number): Promise<boolean> => {
    if (y + needed <= pageLimit) return false;
    if (y <= MARGIN_TOP + 1 && pageNo > 0) return false;
    pending.push(await flushPage());
    beginPage();
    return true;
  };

  try {
    beginPage();

    if (options.includeSystem) {
      const encPill = pill({
        text: 'End-to-end encrypted chat archive',
        bg: pal.sysBg,
        border: pal.sysBorder,
        fg: pal.sysText,
        size: 8.5,
        weight: 500,
        capsule: true,
        lockIcon: true,
      });
      await ensure(encPill.h);
      encPill.draw(y);
      y += encPill.h;
    }

    let prevDay = -1;
    let prevSender: string | null = null;
    let prevPageNo = pageNo;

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

      const sepBlock = needSep
        ? pill({
            text: dayLabel(msg.timestamp),
            bg: pal.pillBg,
            border: pal.pillBorder,
            fg: pal.pillText,
            size: 8.5,
            weight: 600,
            capsule: true,
            shadow: pal.bubbleShadow,
          })
        : null;

      if (msg.type === 'system') {
        if (!options.includeSystem) {
          messagesDone = i + 1;
          if (sepBlock) prevDay = -1; // re-announce the day on the next visible message
          continue;
        }
        const sys = pill({
          text: msg.content,
          bg: pal.sysBg,
          border: pal.sysBorder,
          fg: pal.sysText,
          size: 8.8,
          weight: 500,
          capsule: false,
        });
        await ensure((sepBlock?.h ?? 0) + sys.h);
        if (sepBlock) {
          sepBlock.draw(y);
          y += sepBlock.h;
        }
        sys.draw(y);
        y += sys.h;
        prevSender = null;
        prevPageNo = pageNo;
        messagesDone = i + 1;
        continue;
      }

      let isFirstInGroup = needSep || msg.sender !== prevSender || prevPageNo !== pageNo;
      if (prevSender !== null && !needSep && prevPageNo === pageNo) {
        y += isFirstInGroup ? TURN_GAP : GROUP_GAP;
      }

      let prepared = await prepareBubble(msg, isFirstInGroup);
      try {
        if (prepared.isStandaloneSticker) {
          const stickerH =
            prepared.rows.reduce((s, r) => s + r.h, 0) + 18;
          const broke = await ensure((sepBlock?.h ?? 0) + stickerH);
          if (broke && !isFirstInGroup) {
            prepared.closers.forEach((fn) => fn());
            isFirstInGroup = true;
            prepared = await prepareBubble(msg, true);
          }
          if (sepBlock) {
            sepBlock.draw(y);
            y += sepBlock.h;
          }
          drawStandaloneSticker(prepared);
          prevSender = msg.sender;
          prevPageNo = pageNo;
          messagesDone = i + 1;
          continue;
        }

        const totalH = prepared.rows.reduce((s, r) => s + r.h, 0) + PAD_Y * 2;
        // Keep date divider attached to the full message (or first chunk if multi-page)
        const neededAfterSep = totalH <= pageBodyH ? totalH : Math.min(totalH, 84);
        const broke = await ensure((sepBlock?.h ?? 0) + neededAfterSep);
        if (broke && !isFirstInGroup) {
          prepared.closers.forEach((fn) => fn());
          isFirstInGroup = true;
          prepared = await prepareBubble(msg, true);
        }

        if (sepBlock) {
          sepBlock.draw(y);
          y += sepBlock.h;
        }

        // Draw (split across pages only when one bubble exceeds a full page).
        let rest = prepared.rows;
        let firstChunk = true;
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
          drawBubbleChunk(
            rest.slice(0, take),
            prepared.width,
            prepared.isOwn,
            firstChunk && isFirstInGroup,
            prepared.senderName
          );
          firstChunk = false;
          rest = rest.slice(take);
          if (rest.length) {
            pending.push(await flushPage());
            beginPage();
          }
        }
      } finally {
        prepared.closers.forEach((fn) => fn());
      }

      prevSender = msg.sender;
      prevPageNo = pageNo;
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
