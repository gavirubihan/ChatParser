import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './Privacy.css';

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

const TOC_ITEMS = [
  { id: 'merchant', label: '1. Merchant of Record' },
  { id: 'eligibility', label: '2. Refund Policy' },
  { id: 'revocation', label: '3. Key Revocation' },
  { id: 'request', label: '4. Request a Refund' },
];

export const Refunds: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef, 'privacy-page--js');

  useSEO({
    title: 'Refund Policy | ChatParser',
    description: 'Draft Refund Policy for ChatParser Pro purchases processed via Polar.',
    canonical: '/refunds',
    breadcrumbs: [
      { name: 'Home', item: 'https://chatparser.online/' },
      { name: 'Refund Policy', item: 'https://chatparser.online/refunds' },
    ],
  });

  return (
    <div className="privacy-page" ref={rootRef}>
      <NavBar />

      <main className="privacy-page__main">
        <header className="privacy-page__hero">
          <div className="privacy-page__wrap">
            <div className="privacy-page__hero-inner">
              <span className="privacy-page__last-updated privacy-page__rise" style={rise(0)}>
                Draft for Owner Review · [YEAR]
              </span>
              <h1 className="privacy-page__title privacy-page__rise" style={rise(60)}>
                Refund Policy
              </h1>
              <p className="privacy-page__lede privacy-page__rise" style={rise(120)}>
                Draft refund policy for ChatParser Pro license passes. Please review and replace the placeholders below before going live.
              </p>
            </div>
          </div>
        </header>

        <div className="privacy-page__wrap">
          <div className="privacy-page__layout">
            <aside className="privacy-page__toc" aria-label="On this page" data-reveal style={rise(60)}>
              <div className="privacy-page__toc-title">On this page</div>
              <nav className="privacy-page__toc-nav">
                {TOC_ITEMS.map((item) => (
                  <a key={item.id} href={`#${item.id}`} className="privacy-page__toc-link">
                    {item.label}
                  </a>
                ))}
              </nav>
            </aside>

            <div className="privacy-page__body">
              <section id="merchant" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">1. Processed Through Polar</h2>
                <div className="privacy-page__card privacy-page__card--featured">
                  <p className="privacy-page__text">
                    All ChatParser Pro purchases and refunds are handled by <strong>Polar</strong> (polar.sh) as Merchant of Record. Approved refunds are returned to your original payment method.
                  </p>
                </div>
              </section>

              <section id="eligibility" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">2. Refund Eligibility</h2>
                <p className="privacy-page__text">
                  Our refund terms are: <code>[REFUND_POLICY, e.g. within 7 days if export fails]</code>.
                </p>
                <p className="privacy-page__text">
                  Because PDF exports up to 1,000 messages and live page-1 previews are free for everyone, we encourage testing your chat backup before upgrading. See our{' '}
                  <Link to="/terms">Terms of Service</Link> for license details.
                </p>
              </section>

              <section id="revocation" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">3. Key Revocation on Refund</h2>
                <p className="privacy-page__text">
                  Once a refund is issued, the associated ChatParser Pro license key is revoked and will stop unlocking exports above 1,000 messages at the next license check.
                </p>
              </section>

              <section id="request" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">4. How to Request a Refund</h2>
                <p className="privacy-page__text">
                  To request a refund ([YEAR]), email <code>[SUPPORT_EMAIL]</code> with the email address used at checkout, your Polar order ID, and a brief note describing the issue.
                </p>
              </section>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};
