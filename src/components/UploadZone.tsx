import React, { useRef, useState, useCallback } from 'react';
import { processFile } from '../lib/zipHandler';
import type { ProcessResult } from '../lib/zipHandler';
import './UploadZone.css';

interface UploadZoneProps {
  onSuccess: (result: ProcessResult) => void;
  compact?: boolean;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ onSuccess, compact = false }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setFileName(file.name);
    setIsProcessing(true);
    setProgress(0);

    try {
      const result = await processFile(file, (p) => setProgress(p));
      onSuccess(result);
    } catch (err) {
      setError((err as Error).message || 'Failed to process file.');
    } finally {
      setIsProcessing(false);
    }
  }, [onSuccess]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  }, [handleFile]);

  return (
    <div className={`upload-zone ${compact ? 'upload-zone--compact' : ''}`}>
      {/* Drop area */}
      <div
        className={`upload-zone__drop-area ${isDragging ? 'upload-zone__drop-area--dragging' : ''} ${isProcessing ? 'upload-zone__drop-area--processing' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !isProcessing && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="Upload WhatsApp chat export file"
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !isProcessing) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
      >
        <input
          ref={inputRef}
          id="file-upload-input"
          type="file"
          accept=".txt,.zip"
          onChange={handleInputChange}
          className="upload-zone__input"
          aria-label="Select WhatsApp export file"
        />

        {isProcessing ? (
          <div className="upload-zone__processing">
            <div className="upload-zone__spinner-ring">
              <svg viewBox="0 0 52 52" className="upload-zone__spinner-svg">
                <circle cx="26" cy="26" r="22" fill="none" stroke="var(--border-default)" strokeWidth="3.5" />
                <circle
                  cx="26" cy="26" r="22" fill="none"
                  stroke="var(--brand-primary)" strokeWidth="3.5"
                  strokeDasharray="138.23"
                  strokeDashoffset={138.23 - (progress / 100) * 138.23}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 0.3s ease' }}
                />
              </svg>
              <span className="upload-zone__progress-pct">{progress}%</span>
            </div>
            <p className="upload-zone__processing-label">
              {progress < 30 ? 'Reading file…' : progress < 70 ? 'Extracting media…' : 'Saving locally…'}
            </p>
            {fileName && (
              <p className="upload-zone__file-name">{fileName}</p>
            )}
            <div className="upload-zone__progress-bar" aria-hidden="true">
              <div className="upload-zone__progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : (
          <div className="upload-zone__idle">
            <div className={`upload-zone__glyph ${isDragging ? 'upload-zone__glyph--active' : ''}`} aria-hidden="true">
              <span className="upload-zone__doc upload-zone__doc--txt">
                <span className="upload-zone__doc-tag">TXT</span>
                <span className="upload-zone__doc-lines">
                  <i />
                  <i />
                  <i />
                </span>
              </span>
              <span className="upload-zone__doc upload-zone__doc--zip">
                <span className="upload-zone__doc-tag">ZIP</span>
                <span className="upload-zone__doc-lines">
                  <i />
                  <i />
                </span>
              </span>
            </div>

            {!compact && (
              <>
                <div className="upload-zone__copy">
                  <h3 className="upload-zone__title">
                    {isDragging ? 'Drop file to open' : 'Drop your WhatsApp export'}
                  </h3>
                  <p className="upload-zone__subtitle">
                    Drag a <strong>.zip</strong> or <strong>.txt</strong> backup here, or choose one from your device.
                  </p>
                </div>

                <div className="upload-zone__actions">
                  <span className="upload-zone__browse-btn">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    Choose file
                  </span>
                  <span className="upload-zone__meta">.zip or .txt · Local only</span>
                </div>
              </>
            )}

            {compact && (
              <p className="upload-zone__compact-label">
                {isDragging ? 'Drop file to open' : 'Drop .txt or .zip file, or click to browse'}
              </p>
            )}
          </div>
        )}
      </div>

      {!compact && (
        <div className="upload-zone__footer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <p className="upload-zone__footer-text">
            Supports <strong>English, Spanish, Arabic, Urdu, and Portuguese (Brazil)</strong> device exports — messages work in any language.{' '}
            <button
              type="button"
              className="upload-zone__feedback-link"
              onClick={() => window.dispatchEvent(new CustomEvent('chatparser:open-feedback'))}
            >
              Request a language
            </button>
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="upload-zone__error" role="alert">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
          </svg>
          {error}
          <button
            type="button"
            className="upload-zone__error-dismiss"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
};
