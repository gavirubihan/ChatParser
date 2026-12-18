// =============================================
// Streaming PDF writer
// ---------------------------------------------
// Writes a valid PDF 1.4 file incrementally: every page is appended to the
// sink the moment it is produced, so peak memory is ~one page regardless of
// how many pages the document has.
// =============================================

import type { RenderedPage } from './types';

/** Destination for the PDF byte stream. */
export interface PdfSink {
  write(chunk: Blob | Uint8Array): Promise<void>;
  /** Finish the file. Returns a Blob when the sink buffers (download fallback). */
  close(): Promise<Blob | null>;
  abort(): Promise<void>;
}

/**
 * Buffers chunks as Blob parts. Browsers keep large Blobs backed by disk,
 * so this does not hold decoded page data in the JS heap.
 */
export class BlobSink implements PdfSink {
  private parts: BlobPart[] = [];

  async write(chunk: Blob | Uint8Array): Promise<void> {
    this.parts.push(chunk as BlobPart);
  }

  async close(): Promise<Blob | null> {
    const blob = new Blob(this.parts, { type: 'application/pdf' });
    this.parts = [];
    return blob;
  }

  async abort(): Promise<void> {
    this.parts = [];
  }
}

/** Streams straight to a user-chosen file (File System Access API): zero RAM growth. */
export class FileSink implements PdfSink {
  private writable: FileSystemWritableFileStream;
  constructor(writable: FileSystemWritableFileStream) {
    this.writable = writable;
  }

  async write(chunk: Blob | Uint8Array): Promise<void> {
    await this.writable.write(chunk as unknown as FileSystemWriteChunkType);
  }

  async close(): Promise<Blob | null> {
    await this.writable.close();
    return null;
  }

  async abort(): Promise<void> {
    try {
      await this.writable.abort();
    } catch {
      /* already closed */
    }
  }
}

const encoder = new TextEncoder();

/** PDF string literal safe for Latin-1 doc info; non-Latin → UTF-16BE hex. */
function pdfText(s: string): string {
  if (/^[\x20-\x7e]*$/.test(s)) {
    return `(${s.replace(/([\\()])/g, '\\$1')})`;
  }
  let hex = 'FEFF';
  for (let i = 0; i < s.length; i++) hex += s.charCodeAt(i).toString(16).padStart(4, '0');
  return `<${hex}>`;
}

function pdfDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `D:${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
}

export interface PdfInfo {
  title: string;
  author?: string;
  creator?: string;
}

export class StreamingPdfWriter {
  private offset = 0;
  private nextObj = 4; // 1 = catalog, 2 = pages, 3 = info
  private xref = new Map<number, number>();
  private pageObjs: number[] = [];
  private started = false;

  private sink: PdfSink;
  private info: PdfInfo;
  constructor(sink: PdfSink, info: PdfInfo) {
    this.sink = sink;
    this.info = info;
  }

  get pageCount(): number {
    return this.pageObjs.length;
  }

  get bytesWritten(): number {
    return this.offset;
  }

  private async put(chunk: string | Blob | Uint8Array): Promise<void> {
    const data = typeof chunk === 'string' ? encoder.encode(chunk) : chunk;
    this.offset += data instanceof Blob ? data.size : data.byteLength;
    await this.sink.write(data);
  }

  private async begin(): Promise<void> {
    if (this.started) return;
    this.started = true;
    // Binary marker comment tells transfer tools this is a binary file.
    await this.put('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  }

  /** Appends one page (a full-bleed JPEG) and returns immediately after bytes are handed to the sink. */
  async addPage(page: RenderedPage): Promise<void> {
    await this.begin();

    const imgId = this.nextObj++;
    const contentId = this.nextObj++;
    const pageId = this.nextObj++;

    // Image XObject (JPEG passthrough, DCTDecode)
    this.xref.set(imgId, this.offset);
    await this.put(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.pxWidth} /Height ${page.pxHeight} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.blob.size} >>\nstream\n`
    );
    await this.put(page.blob);
    await this.put('\nendstream\nendobj\n');

    // Content stream: draw the image across the entire page
    const content = `q\n${page.width} 0 0 ${page.height} 0 0 cm\n/Im0 Do\nQ\n`;
    this.xref.set(contentId, this.offset);
    await this.put(`${contentId} 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

    // Page object
    this.xref.set(pageId, this.offset);
    await this.put(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width} ${page.height}] ` +
        `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    this.pageObjs.push(pageId);
  }

  /** Writes the page tree, catalog, xref table and trailer, then closes the sink. */
  async finish(): Promise<Blob | null> {
    await this.begin();

    this.xref.set(2, this.offset);
    await this.put(
      `2 0 obj\n<< /Type /Pages /Count ${this.pageObjs.length} /Kids [${this.pageObjs.map((i) => `${i} 0 R`).join(' ')}] >>\nendobj\n`
    );

    this.xref.set(1, this.offset);
    await this.put('1 0 obj\n<< /Type /Catalog /Pages 2 0 R /PageLayout /SinglePage >>\nendobj\n');

    this.xref.set(3, this.offset);
    const now = pdfDate(new Date());
    await this.put(
      `3 0 obj\n<< /Title ${pdfText(this.info.title)} /Author ${pdfText(this.info.author ?? 'ChatParser')} ` +
        `/Creator ${pdfText(this.info.creator ?? 'ChatParser')} /Producer ${pdfText('ChatParser')} /CreationDate (${now}) >>\nendobj\n`
    );

    const size = this.nextObj;
    const xrefStart = this.offset;
    let table = `xref\n0 ${size}\n0000000000 65535 f \n`;
    for (let i = 1; i < size; i++) {
      table += `${String(this.xref.get(i) ?? 0).padStart(10, '0')} 00000 n \n`;
    }
    table += `trailer\n<< /Size ${size} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
    await this.put(table);

    return this.sink.close();
  }

  async abort(): Promise<void> {
    await this.sink.abort();
  }
}
