import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChatSession } from '../../lib/storage';
import type { ChatMessage } from '../../lib/chatParser';
import type { MessageNote } from '../../hooks/useMessageActions';
import {
  ExportAbortError,
  ProRequiredError,
  downloadBlob,
  estimateExport,
  exportChatToPdf,
  filterMessages,
  pickSaveSink,
  renderPreviewPage,
  suggestFileName,
  supportsDirectSave,
} from '../../lib/pdf/exportChat';
import { useLicense } from '../../context/licenseContextValue';
import {
  QUALITY_PRESETS,
  type ExportProgress,
  type PdfExportOptions,
  type PdfQuality,
  type PdfRange,
  type PdfTheme,
} from '../../lib/pdf/types';
import './ExportPdfModal.css';

interface ExportPdfModalProps {
  session: ChatSession;
  allMessages: ChatMessage[];
  notes?: Record<string, MessageNote>;
  initialSelectedIds?: Set<string>;
  onClose: () => void;
}

type Stage = 'configure' | 'exporting' | 'done' | 'error';

const THEMES: { id: PdfTheme; name: string; desc: string; swatch: [string, string, string] }[] = [
  { id: 'light', name: 'Classic', desc: 'WhatsApp light', swatch: ['#f7f8f7', '#ffffff', '#d9fdd3'] },
  { id: 'dark', name: 'Dark', desc: 'Night mode', swatch: ['#0b141a', '#182329', '#005c4b'] },
  { id: 'eco', name: 'Eco print', desc: 'Saves ink', swatch: ['#ffffff', '#ffffff', '#f1f5f9'] },
];

const formatBytes = (b: number) => {
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1024 / 1024).toFixed(b < 10 * 1024 * 1024 ? 1 : 0)} MB`;
  return `${(b / 1024 / 1024 / 1024).toFixed(2)} GB`;
};

const formatEta = (ms?: number) => {
  if (ms === undefined) return 'Calculating…';
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return `~${s}s left`;
  return `~${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s left`;
};

const Switch: React.FC<{
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}> = ({ checked, onChange, label, hint }) => (
  <label className="xp-switch">
    <span className="xp-switch__text">
      <span className="xp-switch__label">{label}</span>
      {hint && <span className="xp-switch__hint">{hint}</span>}
    </span>
    <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span className="xp-switch__track" aria-hidden="true" />
  </label>
);

export const ExportPdfModal: React.FC<ExportPdfModalProps> = ({
  session,
  allMessages,
  notes = {},
  initialSelectedIds,
  onClose,
}) => {
  const { isPro, expires, freeLimit, guardExport, openPaywall, paywallOpen, refresh } = useLicense();
  const hasSelection = !!initialSelectedIds && initialSelectedIds.size > 0;
  const proExpiryLabel = expires
    ? expires.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  const [theme, setTheme] = useState<PdfTheme>('light');
  const [quality, setQuality] = useState<PdfQuality>('standard');
  const [range, setRange] = useState<PdfRange>(hasSelection ? 'selected' : 'all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [participant, setParticipant] = useState('all');
  const [includeMedia, setIncludeMedia] = useState(true);
  const [includeWallpaper, setIncludeWallpaper] = useState(true);
  const [includeHeader, setIncludeHeader] = useState(true);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [includeSystem, setIncludeSystem] = useState(true);

  const [tab, setTab] = useState<'settings' | 'preview'>('settings');
  const [stage, setStage] = useState<Stage>('configure');
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<{ pages: number; bytes: number; savedToDisk: boolean } | null>(null);
  const [fallbackBlob, setFallbackBlob] = useState<Blob | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const exportLastFreeRef = useRef<(() => void) | null>(null);
  const busy = stage === 'exporting';

  const options: PdfExportOptions = useMemo(
    () => ({
      theme,
      quality,
      range,
      customStartDate: customStart,
      customEndDate: customEnd,
      participant,
      includeMedia,
      includeWallpaper,
      includeHeader,
      includeNotes,
      includeSystem,
      selectedIds: initialSelectedIds,
    }),
    [theme, quality, range, customStart, customEnd, participant, includeMedia, includeWallpaper, includeHeader, includeNotes, includeSystem, initialSelectedIds]
  );

  const filtered = useMemo(() => filterMessages(allMessages, options), [allMessages, options]);
  const stats = useMemo(() => estimateExport(filtered, options), [filtered, options]);
  const directSave = supportsDirectSave();
  const needsPro = !isPro && filtered.length > freeLimit;

  // ----- modal plumbing: scroll lock, focus, Esc -----
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy && !paywallOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, paywallOpen, onClose]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // ----- live preview of page 1 (debounced, cancellable) -----
  const previewKey = useMemo(
    () => JSON.stringify([theme, includeMedia, includeWallpaper, includeHeader, includeNotes, includeSystem, filtered.length, filtered[0]?.id, filtered[filtered.length - 1]?.id]),
    [theme, includeMedia, includeWallpaper, includeHeader, includeNotes, includeSystem, filtered]
  );

  useEffect(() => {
    if (stage !== 'configure') return;
    const ctrl = new AbortController();
    let url: string | null = null;
    const timer = window.setTimeout(async () => {
      setPreviewBusy(true);
      try {
        const blob = await renderPreviewPage(session, filtered, options, notes, ctrl.signal);
        if (ctrl.signal.aborted) return;
        if (blob) {
          url = URL.createObjectURL(blob);
          setPreviewUrl((old) => {
            if (old) URL.revokeObjectURL(old);
            return url;
          });
        } else {
          setPreviewUrl((old) => {
            if (old) URL.revokeObjectURL(old);
            return null;
          });
        }
      } catch (e) {
        console.warn('Preview failed', e);
      } finally {
        if (!ctrl.signal.aborted) setPreviewBusy(false);
      }
    }, 350);
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
    // previewKey captures every input that changes the first page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewKey, stage, session]);

  const previewUrlRef = useRef<string | null>(null);
  useEffect(() => {
    previewUrlRef.current = previewUrl;
  }, [previewUrl]);
  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    []
  );

  // ----- export -----
  const startExport = useCallback(
    async (override?: { options: PdfExportOptions; messages: ChatMessage[] }) => {
      const exportOptions = override?.options ?? options;
      const exportMessages = override?.messages ?? filtered;
      if (busy || exportMessages.length === 0) return;
      const fileName = suggestFileName(session);

      // The save dialog needs the click's user gesture, so it comes first.
      let sink = null;
      try {
        sink = await pickSaveSink(fileName);
      } catch (e) {
        if ((e as DOMException)?.name === 'AbortError') return; // user dismissed the picker
        sink = null; // fall back to in-browser buffering
      }

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setStage('exporting');
      setErrorMsg('');
      setProgress({ phase: 'preparing', percent: 0, messagesDone: 0, messagesTotal: exportMessages.length, pages: 0, bytes: 0 });

      try {
        const res = await exportChatToPdf({
          session,
          messages: exportMessages,
          options: exportOptions,
          notes,
          sink,
          signal: ctrl.signal,
          onProgress: setProgress,
        });
        if (res.blob) {
          setFallbackBlob(res.blob);
          downloadBlob(res.blob, fileName);
        }
        setResult({ pages: res.pages, bytes: res.bytes, savedToDisk: res.savedToDisk });
        setStage('done');
      } catch (e) {
        if (e instanceof ExportAbortError || ctrl.signal.aborted) {
          setStage('configure');
        } else if (e instanceof ProRequiredError) {
          setStage('configure');
          void refresh();
          openPaywall(exportMessages.length, exportLastFreeRef.current ?? undefined);
        } else {
          console.error('PDF export failed', e);
          setErrorMsg(e instanceof Error ? e.message : 'Something went wrong while creating the PDF.');
          setStage('error');
        }
      } finally {
        abortRef.current = null;
      }
    },
    [busy, filtered, session, options, notes, openPaywall, refresh]
  );

  const exportLastFree = useCallback(() => {
    const nextOptions: PdfExportOptions = { ...options, range: 'last1000' };
    const nextMessages = filterMessages(allMessages, nextOptions);
    setRange('last1000');
    void startExport({ options: nextOptions, messages: nextMessages });
  }, [allMessages, options, startExport]);

  useEffect(() => {
    exportLastFreeRef.current = exportLastFree;
  }, [exportLastFree]);

  const handleExportClick = useCallback(() => {
    if (busy || filtered.length === 0) return;
    guardExport(
      filtered.length,
      () => {
        void startExport();
      },
      filtered.length > freeLimit ? exportLastFree : undefined
    );
  }, [busy, filtered.length, freeLimit, guardExport, startExport, exportLastFree]);

  const cancelExport = () => abortRef.current?.abort();

  const rangeChips: { id: PdfRange; label: string }[] = [
    ...(hasSelection ? [{ id: 'selected' as const, label: `Selected (${initialSelectedIds!.size})` }] : []),
    { id: 'all', label: 'Entire chat' },
    ...(allMessages.length > freeLimit
      ? [{ id: 'last1000' as const, label: `Last ${freeLimit.toLocaleString()}` }]
      : []),
    { id: '7d', label: 'Last 7 days' },
    { id: '30d', label: 'Last 30 days' },
    { id: 'custom', label: 'Custom' },
  ];

  const pct = progress?.percent ?? 0;

  // =============== render ===============
  return (
    <div className="xp-overlay" data-clarity-mask="true" onMouseDown={(e) => e.target === e.currentTarget && !busy && !paywallOpen && onClose()}>
      <div
        className="xp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="xp-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        {/* Header */}
        <header className="xp-header">
          <div className="xp-header__icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <text
                x="12"
                y="17.2"
                textAnchor="middle"
                fill="currentColor"
                stroke="none"
                fontSize="6.4"
                fontWeight="800"
                fontFamily="system-ui, -apple-system, sans-serif"
                letterSpacing="0.03em"
              >
                PDF
              </text>
            </svg>
          </div>
          <div className="xp-header__text">
            <h2 id="xp-title">Export as PDF</h2>
            <p>{session.name}</p>
          </div>
          {isPro && (
            <span className="xp-pro-badge">
              {proExpiryLabel ? `Pro active until ${proExpiryLabel}` : 'Pro active'}
            </span>
          )}
          <button className="xp-iconbtn" onClick={onClose} disabled={busy} aria-label="Close">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        {stage === 'configure' && (
          <>
            {/* Mobile tab switch */}
            <div className="xp-tabs" role="tablist">
              <button role="tab" aria-selected={tab === 'settings'} className={tab === 'settings' ? 'is-active' : ''} onClick={() => setTab('settings')}>
                Settings
              </button>
              <button role="tab" aria-selected={tab === 'preview'} className={tab === 'preview' ? 'is-active' : ''} onClick={() => setTab('preview')}>
                Preview
              </button>
            </div>

            <div className="xp-body">
              <div className={`xp-settings ${tab === 'settings' ? '' : 'xp-hide-mobile'}`}>
                {/* Scope */}
                <section className="xp-section">
                  <h3>What to export</h3>
                  <div className="xp-chips" role="radiogroup" aria-label="Message range">
                    {rangeChips.map((c) => (
                      <button
                        key={c.id}
                        role="radio"
                        aria-checked={range === c.id}
                        className={`xp-chip ${range === c.id ? 'is-active' : ''}`}
                        onClick={() => setRange(c.id)}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  {needsPro && (
                    <div className="xp-limit-bar">
                      <span className="xp-limit-bar__text">
                        This PDF selection has {filtered.length.toLocaleString()} messages. Free PDF exports include up to {freeLimit.toLocaleString()}.
                      </span>
                      <button
                        type="button"
                        className="xp-limit-bar__btn"
                        onClick={() => setRange('last1000')}
                      >
                        Use last {freeLimit.toLocaleString()} (Free)
                      </button>
                    </div>
                  )}
                  {range === 'last1000' && (
                    <p className="xp-range-hint">
                      Exports the {freeLimit.toLocaleString()} most recent messages matching your filters (Free).
                    </p>
                  )}
                  {range === 'custom' && (
                    <div className="xp-dates">
                      <label>
                        <span>From</span>
                        <input type="date" value={customStart} max={customEnd || undefined} onChange={(e) => setCustomStart(e.target.value)} />
                      </label>
                      <label>
                        <span>To</span>
                        <input type="date" value={customEnd} min={customStart || undefined} onChange={(e) => setCustomEnd(e.target.value)} />
                      </label>
                    </div>
                  )}
                  {session.participants.length > 1 && range !== 'selected' && (
                    <label className="xp-field">
                      <span>Messages from</span>
                      <select value={participant} onChange={(e) => setParticipant(e.target.value)}>
                        <option value="all">Everyone</option>
                        {session.participants.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </section>

                {/* Appearance */}
                <section className="xp-section">
                  <h3>Appearance</h3>
                  <div className="xp-themes" role="radiogroup" aria-label="Theme">
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        role="radio"
                        aria-checked={theme === t.id}
                        className={`xp-theme ${theme === t.id ? 'is-active' : ''}`}
                        onClick={() => setTheme(t.id)}
                      >
                        <span className="xp-theme__swatch" style={{ background: t.swatch[0] }}>
                          <i style={{ background: t.swatch[1] }} />
                          <i style={{ background: t.swatch[2] }} />
                        </span>
                        <span className="xp-theme__name">{t.name}</span>
                        <span className="xp-theme__desc">{t.desc}</span>
                      </button>
                    ))}
                  </div>

                  <div className="xp-field">
                    <span>Quality</span>
                    <div className="xp-segment" role="radiogroup" aria-label="Quality">
                      {(Object.keys(QUALITY_PRESETS) as PdfQuality[]).map((q) => (
                        <button
                          key={q}
                          role="radio"
                          aria-checked={quality === q}
                          className={quality === q ? 'is-active' : ''}
                          onClick={() => setQuality(q)}
                        >
                          <strong>{QUALITY_PRESETS[q].label}</strong>
                          <small>{QUALITY_PRESETS[q].hint}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Content */}
                <section className="xp-section">
                  <h3>Include</h3>
                  <div className="xp-switches">
                    <Switch
                      checked={includeMedia}
                      onChange={setIncludeMedia}
                      label="Photos & stickers"
                      hint={`${stats.media.toLocaleString()} ${stats.media === 1 ? 'image' : 'images'} included`}
                    />
                    <Switch checked={includeHeader} onChange={setIncludeHeader} label="Chat header" hint="Chat name, dates, and summary on page 1" />
                    <Switch checked={includeSystem} onChange={setIncludeSystem} label="System messages" hint="Group updates and join alerts" />
                    <Switch checked={includeNotes} onChange={setIncludeNotes} label="Personal notes" hint="Notes you added to messages" />
                    <Switch checked={includeWallpaper} onChange={setIncludeWallpaper} label="Chat wallpaper" hint="WhatsApp-style background pattern" />
                  </div>
                </section>
              </div>

              {/* Preview */}
              <aside className={`xp-preview ${tab === 'preview' ? '' : 'xp-hide-mobile'}`} aria-label="Page 1 preview">
                <div className="xp-preview__label">
                  Page 1 preview
                  {previewBusy && <span className="xp-spinner" aria-label="Updating preview" />}
                </div>
                <div className="xp-preview__stage">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Preview of the first PDF page" className={previewBusy ? 'is-stale' : ''} />
                  ) : (
                    <div className="xp-preview__empty">{filtered.length === 0 ? 'No messages match these filters' : 'Rendering preview…'}</div>
                  )}
                </div>
              </aside>
            </div>

            {/* Footer */}
            <footer className="xp-footer">
              <dl className="xp-stats">
                <div>
                  <dt>Messages</dt>
                  <dd>{stats.messages.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Pages</dt>
                  <dd>~{stats.estPages.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Size</dt>
                  <dd>~{formatBytes(stats.estBytes)}</dd>
                </div>
              </dl>
              <div className="xp-footer__actions">
                {needsPro ? (
                  <p className="xp-note xp-note--pro">
                    PDF over {freeLimit.toLocaleString()} messages: Pro required ·{' '}
                    <button
                      type="button"
                      className="xp-linkbtn"
                      onClick={() => setRange('last1000')}
                    >
                      Last {freeLimit.toLocaleString()} free
                    </button>
                    {' · '}
                    <button
                      type="button"
                      className="xp-linkbtn"
                      onClick={() => openPaywall(filtered.length, exportLastFree)}
                    >
                      Redeem key
                    </button>
                  </p>
                ) : !isPro ? (
                  <p className="xp-note">
                    {directSave ? 'Saves directly to your device' : 'Created locally on your device'} ·{' '}
                    <button
                      type="button"
                      className="xp-linkbtn"
                      onClick={() => openPaywall(filtered.length, exportLastFree)}
                    >
                      Redeem key
                    </button>
                  </p>
                ) : (
                  <p className="xp-note">
                    {directSave
                      ? 'Saves directly to your device · 100% private'
                      : 'Created locally on your device · 100% private'}
                  </p>
                )}
                <button type="button" className="xp-btn xp-btn--primary" onClick={handleExportClick} disabled={filtered.length === 0}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  {range === 'selected' ? 'Export selected' : 'Export PDF'}
                </button>
              </div>
            </footer>
          </>
        )}

        {stage === 'exporting' && progress && (
          <div className="xp-status" role="status" aria-live="polite">
            <div className="xp-ring" style={{ ['--p' as string]: pct }}>
              <span>{pct}%</span>
            </div>
            <h3>
              {progress.phase === 'preparing' && 'Getting ready…'}
              {progress.phase === 'rendering' && 'Creating your PDF'}
              {progress.phase === 'finalizing' && 'Finishing up…'}
            </h3>
            <div className="xp-bar" aria-hidden="true">
              <div style={{ width: `${pct}%` }} />
            </div>
            <dl className="xp-live">
              <div>
                <dt>Messages</dt>
                <dd>
                  {progress.messagesDone.toLocaleString()} / {progress.messagesTotal.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt>Pages</dt>
                <dd>{progress.pages.toLocaleString()}</dd>
              </div>
              <div>
                <dt>File size</dt>
                <dd>{formatBytes(progress.bytes)}</dd>
              </div>
            </dl>
            <p className="xp-note">{formatEta(progress.etaMs)} · Keep this tab open</p>
            <button className="xp-btn xp-btn--ghost" onClick={cancelExport}>
              Cancel export
            </button>
          </div>
        )}

        {stage === 'done' && result && (
          <div className="xp-status">
            <div className="xp-badge xp-badge--ok" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3>Your PDF is ready</h3>
            <p className="xp-note">
              {result.pages.toLocaleString()} {result.pages === 1 ? 'page' : 'pages'} · {formatBytes(result.bytes)} ·{' '}
              {result.savedToDisk ? 'Saved to your device' : 'Saved to your downloads'}
            </p>
            <div className="xp-row">
              {fallbackBlob && (
                <button className="xp-btn xp-btn--ghost" onClick={() => downloadBlob(fallbackBlob, suggestFileName(session))}>
                  Download again
                </button>
              )}
              <button className="xp-btn xp-btn--primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        )}

        {stage === 'error' && (
          <div className="xp-status">
            <div className="xp-badge xp-badge--err" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                <line x1="12" y1="6" x2="12" y2="14" />
                <line x1="12" y1="18" x2="12.01" y2="18" />
              </svg>
            </div>
            <h3>Couldn’t create PDF</h3>
            <p className="xp-note">{errorMsg}</p>
            <div className="xp-row">
              <button className="xp-btn xp-btn--ghost" onClick={onClose}>
                Close
              </button>
              <button className="xp-btn xp-btn--primary" onClick={() => setStage('configure')}>
                Back to settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
