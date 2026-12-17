import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './CookieConsent.css';

const COOKIE_CONSENT_KEY = 'chatparser_cookie_consent';

export const CookieConsent: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    try {
      const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!consent) {
        timer = window.setTimeout(() => {
          setIsVisible(true);
        }, 900);
      }
    } catch {
      /* storage unavailable */
    }

    const handleShowSettings = () => {
      setIsVisible(true);
    };

    window.addEventListener('chatparser:show-cookie-consent', handleShowSettings);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener('chatparser:show-cookie-consent', handleShowSettings);
    };
  }, []);

  const handleChoice = (choice: 'accepted' | 'declined') => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, choice);
    } catch {
      /* ignore storage errors */
    }
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="cookie-consent" role="region" aria-label="Cookie preferences">
      <div className="cookie-consent__banner">
        <div className="cookie-consent__head">
          <p className="cookie-consent__eyebrow">Privacy / Cookies</p>
          <button
            type="button"
            className="cookie-consent__close"
            onClick={() => setIsVisible(false)}
            aria-label="Dismiss cookie notice"
            title="Dismiss"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <h3 className="cookie-consent__title">Cookie preferences</h3>
        <p className="cookie-consent__text">
          We use cookies for site analytics and advertising. Your WhatsApp chats never leave your device. Read our{' '}
          <Link to="/privacy" className="cookie-consent__link">Privacy Policy</Link>.
        </p>

        <div className="cookie-consent__actions">
          <button
            type="button"
            className="cookie-consent__btn cookie-consent__btn--decline"
            onClick={() => handleChoice('declined')}
          >
            Decline
          </button>
          <button
            type="button"
            className="cookie-consent__btn cookie-consent__btn--accept"
            onClick={() => handleChoice('accepted')}
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
};
