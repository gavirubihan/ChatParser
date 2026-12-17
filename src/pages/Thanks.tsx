import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useLicense } from '../context/licenseContextValue';
import {
  CLAIM_RETRY_DELAYS_MS,
  claimLicenseFromSessionToken,
  consumePendingCheckoutToken,
} from '../lib/license';
import './Thanks.css';

type ThanksPhase = 'checking' | 'activating' | 'activated' | 'timeout' | 'fallback';

function maskLicenseKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 12) return '••••••••';
  const prefix = trimmed.slice(0, trimmed.indexOf('-') > 0 ? trimmed.indexOf('-') + 1 : 6);
  const suffix = trimmed.slice(-4);
  return `${prefix}••••-••••-${suffix}`;
}

export const Thanks: React.FC = () => {
  const { isPro, expires, openPaywall, refresh } = useLicense();
  const [phase, setPhase] = useState<ThanksPhase>('checking');
  const [attempt, setAttempt] = useState<{ current: number; total: number }>({
    current: 1,
    total: CLAIM_RETRY_DELAYS_MS.length,
  });
  const [claimedKey, setClaimedKey] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [retryRun, setRetryRun] = useState(0);

  // StrictMode guard: consume the one-time closure token once per mount lifecycle
  // and retain it across simulated unmount/remount until activation or 401/403.
  const tokenRef = useRef<string | null>(null);
  const initializedRef = useRef(false);
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useSEO({
    title: 'Thank You | ChatParser Pro',
    description: 'Activate and manage your ChatParser Pro license key.',
    canonical: '',
    noindex: true,
  });

  useEffect(() => {
    const ctrl = new AbortController();
    let cancelled = false;

    const run = async () => {
      await Promise.resolve();
      if (cancelled) return;

      if (!initializedRef.current) {
        initializedRef.current = true;
        tokenRef.current = consumePendingCheckoutToken();
      }

      const token = tokenRef.current;
      if (!token) {
        setPhase('fallback');
        return;
      }

      setPhase('activating');
      setAttempt({ current: 1, total: CLAIM_RETRY_DELAYS_MS.length });

      const result = await claimLicenseFromSessionToken(token, {
        signal: ctrl.signal,
        onAttempt: (current, total) => {
          if (!cancelled) setAttempt({ current, total });
        },
      });

      if (cancelled) return;

      if (result.status === 'activated') {
        tokenRef.current = null;
        setClaimedKey(result.key);
        await refreshRef.current();
        if (!cancelled) setPhase('activated');
      } else if (result.status === 'invalid_token') {
        tokenRef.current = null;
        setPhase('fallback');
      } else if (result.status === 'timeout') {
        setPhase('timeout');
      }
    };

    void run();
    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [retryRun]);

  const handleCopyKey = async () => {
    if (!claimedKey) return;
    try {
      await navigator.clipboard.writeText(claimedKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard permission denied */
    }
  };

  const handleRetry = () => {
    setRetryRun((n) => n + 1);
  };

  const proExpiryLabel = expires
    ? expires.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  return (
    <div className="thanks-page">
      <NavBar />

      <main className="thanks-page__main">
        <div className="thanks-page__card">
          {phase === 'checking' || phase === 'activating' ? (
            <>
              <span className="thanks-page__eyebrow">Confirming purchase</span>
              <div className="thanks-page__spinner-wrap" aria-hidden="true">
                <span className="thanks-page__spinner" />
              </div>
              <h1 className="thanks-page__title">Activating ChatParser Pro…</h1>
              <p className="thanks-page__description" role="status" aria-live="polite">
                Fetching and verifying your license key with Polar (attempt {attempt.current} of {attempt.total}). This usually finishes in a few seconds.
              </p>
              <div className="thanks-page__actions">
                <button
                  type="button"
                  className="thanks-page__btn thanks-page__btn--ghost"
                  onClick={() => openPaywall()}
                >
                  Enter key manually
                </button>
              </div>
            </>
          ) : phase === 'activated' && claimedKey ? (
            <>
              <span className="thanks-page__eyebrow">Pro unlocked</span>
              <div className="thanks-page__check" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h1 className="thanks-page__title">ChatParser Pro is active!</h1>
              <p className="thanks-page__description">
                {proExpiryLabel
                  ? `Your pass is unlocked on this browser until ${proExpiryLabel}.`
                  : 'Your pass is unlocked on this browser.'}{' '}
                If you opened checkout from another tab, your chat tab unlocks automatically too.
              </p>

              <div className="thanks-page__actions">
                <Link to="/chat" className="thanks-page__btn thanks-page__btn--primary">
                  Open Chat Viewer
                </Link>
                <Link to="/" className="thanks-page__btn thanks-page__btn--ghost">
                  Back to home
                </Link>
              </div>

              <div className="thanks-page__keybox" data-clarity-mask="true">
                <div className="thanks-page__keybox-head">
                  <span>Save backup license key</span>
                  <button
                    type="button"
                    className="thanks-page__keybox-toggle"
                    onClick={() => setRevealed((v) => !v)}
                  >
                    {revealed ? 'Hide' : 'Reveal'}
                  </button>
                </div>
                <div className="thanks-page__keybox-row">
                  <code className="thanks-page__keybox-val">
                    {revealed ? claimedKey : maskLicenseKey(claimedKey)}
                  </code>
                  <button
                    type="button"
                    className="thanks-page__keybox-copy"
                    onClick={() => {
                      void handleCopyKey();
                    }}
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <span className="thanks-page__eyebrow">
                {isPro ? 'Pro active' : 'Payment received'}
              </span>

              <div className="thanks-page__check" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>

              <h1 className="thanks-page__title">
                {isPro ? 'ChatParser Pro is active!' : 'Thank you!'}
              </h1>
              <p className="thanks-page__description">
                {phase === 'timeout'
                  ? 'Polar is still finalizing your license key. Try automatic activation again, or copy your key from the confirmation email below.'
                  : isPro
                    ? `Your Pro pass is already active on this browser${proExpiryLabel ? ` until ${proExpiryLabel}` : ''}.`
                    : 'Polar is sending your purchase confirmation email now. Follow these quick steps to copy your Pro license key:'}
              </p>

              {!isPro && (
                <div className="thanks-page__steps">
                  <h2 className="thanks-page__steps-title">How to find your key</h2>
                  <ol className="thanks-page__step-list">
                    <li>
                      <span className="thanks-page__step-num" aria-hidden="true">1</span>
                      <span>Open the confirmation email from <strong>Polar</strong> in your inbox.</span>
                    </li>
                    <li>
                      <span className="thanks-page__step-num" aria-hidden="true">2</span>
                      <span>Click the <strong>&ldquo;Access purchase&rdquo;</strong> button to open your Polar Customer Portal.</span>
                    </li>
                    <li>
                      <span className="thanks-page__step-num" aria-hidden="true">3</span>
                      <span>Copy your license key starting with <code>CHATPARSER-</code>, then click <strong>Redeem key now</strong> below (or press <strong>Export</strong> in any chat).</span>
                    </li>
                  </ol>
                </div>
              )}

              <div className="thanks-page__actions">
                {phase === 'timeout' ? (
                  <button
                    type="button"
                    className="thanks-page__btn thanks-page__btn--primary"
                    onClick={handleRetry}
                  >
                    Try again
                  </button>
                ) : isPro ? (
                  <Link to="/chat" className="thanks-page__btn thanks-page__btn--primary">
                    Open Chat Viewer
                  </Link>
                ) : (
                  <Link to="/" className="thanks-page__btn thanks-page__btn--primary">
                    Back to home
                  </Link>
                )}

                <button
                  type="button"
                  className="thanks-page__btn thanks-page__btn--ghost"
                  onClick={() => openPaywall()}
                >
                  {isPro ? 'Switch license key' : 'Redeem key now'}
                </button>
              </div>

              <div className="thanks-page__help">
                <h2 className="thanks-page__help-title">Didn&apos;t see the email yet?</h2>
                <ul className="thanks-page__help-list">
                  <li>Check your spam, junk, or promotions folder for a message from Polar.</li>
                  <li>Delivery usually takes less than a minute — refresh your inbox if needed.</li>
                  <li>Still missing after a few minutes? Email <code>contact@chatparser.online</code> with your checkout email address.</li>
                </ul>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};
