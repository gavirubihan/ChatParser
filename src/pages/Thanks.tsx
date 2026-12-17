import React from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useLicense } from '../context/licenseContextValue';
import './Thanks.css';

export const Thanks: React.FC = () => {
  const { openPaywall } = useLicense();

  useSEO({
    title: 'Thank You | ChatParser Pro',
    description: 'Your ChatParser Pro license key is on its way by email.',
    canonical: '',
    noindex: true,
  });

  return (
    <div className="thanks-page">
      <NavBar />

      <main className="thanks-page__main">
        <div className="thanks-page__card">
          <span className="thanks-page__eyebrow">Payment received</span>

          <div className="thanks-page__check" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>

          <h1 className="thanks-page__title">Thank you!</h1>
          <p className="thanks-page__description">
            Polar is sending your purchase confirmation email now. Follow these quick steps to copy your Pro license key:
          </p>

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

          <div className="thanks-page__actions">
            <Link to="/" className="thanks-page__btn thanks-page__btn--primary">
              Back to home
            </Link>
            <button
              type="button"
              className="thanks-page__btn thanks-page__btn--ghost"
              onClick={() => openPaywall()}
            >
              Redeem key now
            </button>
          </div>

          <div className="thanks-page__help">
            <h2 className="thanks-page__help-title">Didn&apos;t see the email yet?</h2>
            <ul className="thanks-page__help-list">
              <li>Check your spam, junk, or promotions folder for a message from Polar.</li>
              <li>Delivery usually takes less than a minute — refresh your inbox if needed.</li>
              <li>Still missing after a few minutes? Email <code>[SUPPORT_EMAIL]</code> with your checkout email address.</li>
            </ul>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};
