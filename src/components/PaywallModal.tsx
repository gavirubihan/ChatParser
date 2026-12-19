import React, { useEffect, useRef, useState } from 'react';
import { useLicense } from '../context/licenseContextValue';
import './PaywallModal.css';

type ProPlan = 'monthly' | 'yearly';

const PaywallDialog: React.FC = () => {
  const {
    paywallCount,
    freeLimit,
    canExportLastFree,
    closePaywall,
    redeem,
    triggerExportLastFree,
  } = useLicense();
  const [selectedPlan, setSelectedPlan] = useState<ProPlan>('monthly');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const monthlyUrl = import.meta.env.VITE_POLAR_CHECKOUT_URL_MONTH?.trim() || '';
  const yearlyUrl = import.meta.env.VITE_POLAR_CHECKOUT_URL_YEARLY?.trim() || '';
  const checkoutUrl = selectedPlan === 'yearly' ? yearlyUrl : monthlyUrl;
  const ctaLabel =
    selectedPlan === 'yearly'
      ? 'Get 1-Year Pro Pass — $14.99'
      : 'Get 1-Month Pro Pass — $1.49';

  useEffect(() => {
    inputRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closePaywall();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [closePaywall]);

  const submit = async () => {
    const trimmed = key.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError('');
    const ok = await redeem(trimmed);
    setBusy(false);
    if (!ok) {
      setError('That key isn’t valid, or it has expired. Check it and try again.');
    }
  };

  return (
    <div
      className="paywall"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closePaywall();
      }}
    >
      <div
        className="paywall__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="paywall-title"
      >
        <div className="paywall__head">
          <span className="paywall__eyebrow">ChatParser Pro</span>
          <button
            type="button"
            className="paywall__close"
            onClick={closePaywall}
            aria-label="Close"
            title="Close (Esc)"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="paywall__body">
          <h2 id="paywall-title" className="paywall__title">
            {canExportLastFree || paywallCount ? 'Export this chat with Pro' : 'Unlock ChatParser Pro'}
          </h2>
          <p className="paywall__lead">
            {paywallCount
              ? `This PDF export has ${paywallCount.toLocaleString()} messages. Viewing chats of any size is always free, and PDFs up to ${freeLimit.toLocaleString()} messages are free — saving more than ${freeLimit.toLocaleString()} messages to PDF requires a Pro pass (1-month or 1-year one-time).`
              : 'Unlock unlimited full-chat A4 PDF exports, the Chat Info media gallery, and ad-free viewing with a 1-month or 1-year one-time Pro pass.'}{' '}
            Still 100% private. Nothing leaves your device.
          </p>

          <div className="paywall__plans" role="radiogroup" aria-label="Choose Pro pass duration">
            <button
              type="button"
              role="radio"
              aria-checked={selectedPlan === 'monthly'}
              className={`paywall__plan ${selectedPlan === 'monthly' ? 'is-active' : ''}`}
              onClick={() => setSelectedPlan('monthly')}
            >
              <span className="paywall__plan-top">
                <span className="paywall__plan-name">1 Month</span>
              </span>
              <span className="paywall__plan-price">$1.49</span>
              <span className="paywall__plan-sub">One-time pass</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={selectedPlan === 'yearly'}
              className={`paywall__plan ${selectedPlan === 'yearly' ? 'is-active' : ''}`}
              onClick={() => setSelectedPlan('yearly')}
            >
              <span className="paywall__plan-top">
                <span className="paywall__plan-name">1 Year</span>
                <span className="paywall__plan-save">Save 16%</span>
              </span>
              <span className="paywall__plan-price">$14.99</span>
              <span className="paywall__plan-sub">~$1.25/mo · One-time</span>
            </button>
          </div>

          {checkoutUrl ? (
            <a
              className="paywall__buy"
              href={checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{ctaLabel}</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </a>
          ) : (
            <span className="paywall__buy paywall__buy--disabled" aria-disabled="true">
              Checkout URL not configured
            </span>
          )}
          <p className="paywall__small">One-time payment · No auto-renewal · Key delivered via Polar</p>

          {canExportLastFree && (
            <button
              type="button"
              className="paywall__free-btn"
              onClick={triggerExportLastFree}
            >
              Export Only Last {freeLimit.toLocaleString()} Messages (Free)
            </button>
          )}

          <div className="paywall__redeem">
            <label htmlFor="license-key" className="paywall__label">
              Already have a key?
            </label>
            <div className="paywall__row">
              <input
                id="license-key"
                ref={inputRef}
                type="text"
                value={key}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setKey(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && key.trim()) {
                    e.preventDefault();
                    void submit();
                  }
                }}
                placeholder="CHATPARSER-…"
              />
              <button
                type="button"
                className="paywall__unlock"
                onClick={() => {
                  void submit();
                }}
                disabled={busy || !key.trim()}
              >
                {busy ? 'Checking…' : 'Unlock'}
              </button>
            </div>
            {error && (
              <p className="paywall__error" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const PaywallModal: React.FC = () => {
  const { paywallOpen } = useLicense();
  return paywallOpen ? <PaywallDialog /> : null;
};
