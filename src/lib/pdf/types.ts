// =============================================
// Shared types for the streaming PDF export engine
// =============================================

export type PdfTheme = 'light' | 'dark' | 'eco';
export type PdfQuality = 'compact' | 'standard' | 'high';
export type PdfRange = 'all' | 'last1000' | '7d' | '30d' | 'custom' | 'selected';

export interface PdfExportOptions {
  theme: PdfTheme;
  quality: PdfQuality;
  range: PdfRange;
  customStartDate?: string;
  customEndDate?: string;
  participant: string; // 'all' or a participant name
  includeMedia: boolean;
  includeWallpaper: boolean;
  includeHeader: boolean;
  includeNotes: boolean;
  includeSystem: boolean;
  selectedIds?: Set<string>;
}

export interface QualityPreset {
  /** Canvas pixels per PDF point. */
  scale: number;
  /** JPEG quality 0..1 for each page. */
  jpeg: number;
  label: string;
  hint: string;
}

export const QUALITY_PRESETS: Record<PdfQuality, QualityPreset> = {
  compact: { scale: 1.5, jpeg: 0.7, label: 'Compact', hint: 'Smallest file' },
  standard: { scale: 2, jpeg: 0.8, label: 'Standard', hint: 'Balanced' },
  high: { scale: 2.75, jpeg: 0.88, label: 'High', hint: 'Sharpest text' },
};

export interface ExportProgress {
  phase: 'preparing' | 'rendering' | 'finalizing' | 'done';
  /** 0..100 */
  percent: number;
  messagesDone: number;
  messagesTotal: number;
  pages: number;
  bytes: number;
  /** Estimated milliseconds remaining (undefined until enough samples). */
  etaMs?: number;
}

export interface RenderedPage {
  blob: Blob; // JPEG
  /** Pixel size of the JPEG. */
  pxWidth: number;
  pxHeight: number;
  /** Size of the page in PDF points. */
  width: number;
  height: number;
}

export class ExportAbortError extends Error {
  constructor() {
    super('Export cancelled');
    this.name = 'ExportAbortError';
  }
}
