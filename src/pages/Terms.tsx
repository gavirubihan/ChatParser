import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './Privacy.css';

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

const TOC_ITEMS = [
  { id: 'overview', label: '1. What Pro Covers' },
  { id: 'license', label: '2. License & Pass Duration' },
  { id: 'payments', label: '3. Payments & Polar' },
  { id: 'revocation', label: '4. Revocation & Abuse' },
  { id: 'warranty', label: '5. Personal Use & Warranty' },
  { id: 'contact', label: '6. Contact' },
];

export const Terms: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef, 'privacy-page--js');

  useSEO({
    title: 'Terms of Service | ChatParser',
    description: 'Draft Terms of Service for ChatParser and ChatParser Pro.',
    canonical: '/terms',
    breadcrumbs: [
      { name: 'Home', item: 'https://chatparser.online/' },
      { name: 'Terms of Service', item: 'https://chatparser.online/terms' },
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
                Terms of Service
              </h1>
              <p className="privacy-page__lede privacy-page__rise" style={rise(120)}>
                Draft terms governing the use of ChatParser and ChatParser Pro. Please review and finalize before production go-live.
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
              <section id="overview" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">1. What ChatParser Pro Covers</h2>
                <div className="privacy-page__card privacy-page__card--featured">
                  <p className="privacy-page__text">
                    Viewing chats, searching messages, bookmarks, notes, live page-1 PDF previews, and exporting PDFs up to <strong>1,000 messages</strong> are free.
                  </p>
                  <p className="privacy-page__text">
                    <strong>ChatParser Pro</strong> provides a license key that unlocks client-side PDF generation for exports containing more than 1,000 messages.
                  </p>
                </div>
              </section>

              <section id="license" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">2. License Grant &amp; Duration</h2>
                <ul className="privacy-page__list">
                  <li className="privacy-page__list-item">Each ChatParser Pro purchase grants a 1-month or 1-year one-time pass (no auto-renewal) for personal, non-commercial use.</li>
                  <li className="privacy-page__list-item">The pass duration and any expiration date are displayed clearly at checkout and enforced according to your Polar license key.</li>
                  <li className="privacy-page__list-item">Your license key is validated in-browser and stored locally on your device. Once unlocked, offline use continues during the grace period until expiry.</li>
                </ul>
              </section>

              <section id="payments" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">3. Payments &amp; Taxes</h2>
                <p className="privacy-page__text">
                  All payments, invoices, and applicable taxes are processed by <strong>Polar</strong> (polar.sh) acting as Merchant of Record. By purchasing a Pro pass, you also agree to Polar&apos;s checkout terms. For refund rules, see our{' '}
                  <Link to="/refunds">Refund Policy</Link>.
                </p>
              </section>

              <section id="revocation" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">4. Revocation &amp; Abuse</h2>
                <p className="privacy-page__text">
                  You may not resell, redistribute, or publicly share your Pro license key. We reserve the right to revoke keys that are abused, issued fraudulently, disputed via chargeback, or refunded.
                </p>
              </section>

              <section id="warranty" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">5. Personal Use &amp; No Warranty</h2>
                <p className="privacy-page__text">
                  ChatParser runs entirely locally in your web browser and is provided &quot;as is&quot;, without warranties of any kind. Because exports depend on device memory, browser APIs, and the structure of your WhatsApp backup files, uninterrupted operation across every browser or archive size cannot be guaranteed.
                </p>
              </section>

              <section id="contact" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">6. Contact</h2>
                <p className="privacy-page__text">
                  Questions about these draft terms ([YEAR])? Contact us at <code>[SUPPORT_EMAIL]</code>.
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
