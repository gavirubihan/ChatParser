// =============================================
// Rich text helpers for the canvas page renderer
// Parses WhatsApp inline formatting and wraps it to a pixel width.
// =============================================

export interface TextRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  mono?: boolean;
  link?: boolean;
}

export interface LineSegment extends TextRun {
  width: number;
}

export interface WrappedLine {
  segments: LineSegment[];
  width: number;
}

const TOKEN = /```([\s\S]+?)```|\*([^*\n]+?)\*|_([^_\n]+?)_|~([^~\n]+?)~|(https?:\/\/[^\s]+)/g;
const WORD_CHAR = /[\p{L}\p{N}]/u;

/** Splits text into styled runs following WhatsApp's markdown flavour. */
export function parseWhatsAppText(text: string): TextRun[] {
  const runs: TextRun[] = [];
  let last = 0;
  TOKEN.lastIndex = 0;
  let m: RegExpExecArray | null;

  while ((m = TOKEN.exec(text)) !== null) {
    const start = m.index;
    const end = start + m[0].length;
    const prev = start > 0 ? text[start - 1] : '';
    const next = end < text.length ? text[end] : '';
    const isLink = m[5] !== undefined;

    // Markers only apply on word boundaries (so snake_case or 2*3 stay literal).
    if (!isLink && ((prev && WORD_CHAR.test(prev)) || (next && WORD_CHAR.test(next)))) {
      TOKEN.lastIndex = start + 1;
      continue;
    }

    if (start > last) runs.push({ text: text.slice(last, start) });

    if (m[1] !== undefined) runs.push({ text: m[1].replace(/^\n/, ''), mono: true });
    else if (m[2] !== undefined) runs.push({ text: m[2], bold: true });
    else if (m[3] !== undefined) runs.push({ text: m[3], italic: true });
    else if (m[4] !== undefined) runs.push({ text: m[4], strike: true });
    else runs.push({ text: m[5], link: true });

    last = end;
  }

  if (last < text.length) runs.push({ text: text.slice(last) });
  return runs.length ? runs : [{ text }];
}

const RTL_CHARS = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
const LTR_CHARS = /\p{L}/u;

/** True when the first strong character of the text is right-to-left. */
export function isRtlText(text: string): boolean {
  for (const ch of text) {
    if (RTL_CHARS.test(ch)) return true;
    if (LTR_CHARS.test(ch)) return false;
  }
  return false;
}

export type Measure = (run: TextRun, text: string) => number;

/**
 * Greedy word-wrap of styled runs into lines no wider than maxWidth.
 * Hard newlines are honoured; words longer than a line are split by character.
 */
export function wrapRuns(runs: TextRun[], maxWidth: number, measure: Measure): WrappedLine[] {
  const lines: WrappedLine[] = [];
  let segs: LineSegment[] = [];
  let lineW = 0;

  const pushLine = () => {
    // Trim trailing whitespace so right edges stay tidy.
    while (segs.length && /^\s*$/.test(segs[segs.length - 1].text)) {
      lineW -= segs[segs.length - 1].width;
      segs.pop();
    }
    lines.push({ segments: segs, width: Math.max(0, lineW) });
    segs = [];
    lineW = 0;
  };

  const append = (run: TextRun, text: string, width: number) => {
    const prev = segs[segs.length - 1];
    if (
      prev &&
      !!prev.bold === !!run.bold &&
      !!prev.italic === !!run.italic &&
      !!prev.strike === !!run.strike &&
      !!prev.mono === !!run.mono &&
      !!prev.link === !!run.link
    ) {
      prev.text += text;
      prev.width += width;
    } else {
      segs.push({ ...run, text, width });
    }
    lineW += width;
  };

  for (const run of runs) {
    const parts = run.text.split('\n');
    parts.forEach((part, pi) => {
      if (pi > 0) pushLine();
      // Tokenise into words and whitespace so spaces are measurable separately.
      const tokens = part.match(/\s+|\S+/g) ?? [];
      for (const tok of tokens) {
        const isSpace = /^\s+$/.test(tok);
        const w = measure(run, tok);

        if (isSpace) {
          if (lineW === 0) continue; // no leading spaces on wrapped lines
          append(run, tok, w);
          continue;
        }

        if (lineW + w <= maxWidth) {
          append(run, tok, w);
          continue;
        }

        if (lineW > 0) pushLine();

        if (w <= maxWidth) {
          append(run, tok, w);
          continue;
        }

        // Oversized token: break by code point.
        let chunk = '';
        let chunkW = 0;
        for (const ch of tok) {
          const cw = measure(run, ch);
          if (chunkW + cw > maxWidth && chunk) {
            append(run, chunk, chunkW);
            pushLine();
            chunk = '';
            chunkW = 0;
          }
          chunk += ch;
          chunkW += cw;
        }
        if (chunk) append(run, chunk, chunkW);
      }
    });
  }

  if (segs.length || lines.length === 0) pushLine();
  return lines;
}
