import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import './V2Announcement.css';

const DISMISS_KEY = 'chatparser_v2_announcement_dismissed';

interface ReleaseNote {
  label: string;
  detail: string;
}

const RELEASE_NOTES: ReleaseNote[] = [
  {
    label: 'PDF export',
    detail: 'Save full chats or selected messages as PDFs',
  },
  {
    label: 'Media gallery',
    detail: 'Filter photos, videos, links, stickers & docs',
  },
  {
    label: 'Faster search',
    detail: 'Smooth search across 20,000+ message chats',
  },
  {
    label: 'Refreshed UI',
    detail: 'Cleaner layout for both light & dark themes',
  },
];

export const V2Announcement: React.FC = () => {
  const location = useLocation();
  const isChatRoute = location.pathname.startsWith('/chat');

  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [expanded, setExpanded] = useState(false);

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* storage blocked */
    }
    setDismissed(true);
  };

  const handleSuggestFeature = () => {
    window.dispatchEvent(new CustomEvent('chatparser:open-feedback'));
  };

  if (dismissed) return null;

  return (
    <aside
      className={`v2-notice ${isChatRoute ? 'v2-notice--chat' : ''}`}
      role="region"
      aria-label="ChatParser v2 release notice"
    >
      <div className="v2-notice__body">
        <div className="v2-notice__meta">
          <div className="v2-notice__meta-left">
            <span className="v2-notice__version">v2.0</span>
            <span className="v2-notice__status">Coming soon</span>
          </div>
          <button
            type="button"
            className="v2-notice__close"
            onClick={handleDismiss}
            aria-label="Dismiss notice"
            title="Dismiss"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <h3 className="v2-notice__title">PDF export &amp; v2 are on the way</h3>
        <p className="v2-notice__desc">
          Export chats as WhatsApp-style PDFs, browse shared media in one place, and search large chats faster.
        </p>

        {expanded && (
          <ul id="v2-release-notes" className="v2-notice__notes">
            {RELEASE_NOTES.map(item => (
              <li key={item.label} className="v2-notice__note">
                <span className="v2-notice__note-label">{item.label}</span>
                <span className="v2-notice__note-detail">{item.detail}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="v2-notice__footer">
        <button
          type="button"
          className="v2-notice__toggle"
          aria-expanded={expanded}
          aria-controls="v2-release-notes"
          onClick={() => setExpanded(prev => !prev)}
        >
          <span>{expanded ? 'Hide list' : "What's included"}</span>
          <svg
            className={`v2-notice__chevron ${expanded ? 'v2-notice__chevron--open' : ''}`}
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        <button
          type="button"
          className="v2-notice__feedback"
          onClick={handleSuggestFeature}
        >
          <span>Request a feature</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
      </div>
    </aside>
  );
};
