import React, { useState } from 'react';
import { usePrivacyMode } from '../hooks/usePrivacyMode';
import './PrivacyModeToggle.css';

export const PrivacyModeToggle: React.FC = () => {
  const { mode, changeMode } = usePrivacyMode();
  const [showInfo, setShowInfo] = useState(false);

  const isSession = mode === 'session';

  return (
    <div className="privacy-toggle">
      <div className="privacy-toggle__row">
        {/* Icon + label */}
        <div className="privacy-toggle__label">
          <div
            className={`privacy-toggle__icon ${isSession ? 'privacy-toggle__icon--session' : 'privacy-toggle__icon--persist'}`}
            aria-hidden="true"
          >
            {isSession ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <polyline points="9 12 11 14 15 10" />
              </svg>
            )}
          </div>
          <div className="privacy-toggle__text">
            <span className="privacy-toggle__title">
              {isSession ? 'Session mode' : 'Persistent storage'}
            </span>
            <span className="privacy-toggle__sub">
              {isSession ? 'Data clears on tab close' : 'Data kept between sessions'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="privacy-toggle__controls">
          <button
            type="button"
            className="privacy-toggle__info-btn"
            onClick={() => setShowInfo(v => !v)}
            aria-expanded={showInfo}
            aria-label="Privacy mode info"
            title="Learn more"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </button>

          {/* Toggle switch */}
          <button
            type="button"
            className={`privacy-toggle__switch ${isSession ? 'privacy-toggle__switch--on' : ''}`}
            onClick={() => changeMode(isSession ? 'persistent' : 'session')}
            role="switch"
            aria-checked={isSession}
            aria-label="Toggle session mode"
            id="privacy-mode-toggle"
          >
            <span className="privacy-toggle__thumb" />
          </button>
        </div>
      </div>

      {/* Info panel */}
      {showInfo && (
        <div className="privacy-toggle__info-panel" role="note">
          <div className="privacy-toggle__info-grid">
            <div className="privacy-toggle__info-item">
              <span className="privacy-toggle__info-dot privacy-toggle__info-dot--green" aria-hidden="true" />
              <span><strong>Persistent</strong> — data stays until you delete it manually. Best for regular use.</span>
            </div>
            <div className="privacy-toggle__info-item">
              <span className="privacy-toggle__info-dot privacy-toggle__info-dot--amber" aria-hidden="true" />
              <span><strong>Session</strong> — all chat data is wiped the next time you open this page. Refresh keeps data; closing the tab clears it.</span>
            </div>
          </div>
          <p className="privacy-toggle__info-note">
            Applies from the next fresh tab open. Current session data is unaffected.
          </p>
        </div>
      )}
    </div>
  );
};
