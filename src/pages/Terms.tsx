import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './Privacy.css';

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

const TOC_ITEMS = [
  { id: 'overview', label: '1. Service Overview' },
  { id: 'license', label: '2. License & Duration' },
  { id: 'payments', label: '3. Payments & Refunds' },
  { id: 'revocation', label: '4. Acceptable Use' },
  { id: 'privacy', label: '5. Local Processing' },
  { id: 'disclaimer', label: '6. Disclaimer & Liability' },
  { id: 'contact', label: '7. Changes & Contact' },
];

export const Terms: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef, 'privacy-page--js');

  useSEO({
    title: 'Terms of Service | ChatParser',
    description:
      'Terms of Service for ChatParser and ChatParser Pro (1-month and 1-year one-time passes processed via Polar).',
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
                Effective: December 2026
              </span>
              <h1 className="privacy-page__title privacy-page__rise" style={rise(60)}>
                Terms of Service
              </h1>
              <p className="privacy-page__lede privacy-page__rise" style={rise(120)}>
                Terms governing your use of ChatParser (chatparser.online) and ChatParser Pro, operated by{' '}
                <a href="https://neovise.me" target="_blank" rel="noopener noreferrer">
                  Neovise
                </a>
                .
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
                <h2 className="privacy-page__section-title">1. Service Overview &amp; Pro Features</h2>
                <div className="privacy-page__card privacy-page__card--featured">
                  <p className="privacy-page__text">
                    By accessing or using ChatParser, you agree to these Terms of Service. Viewing and searching WhatsApp backups of <strong>any message count</strong>, playing media, bookmarks, notes, and live Page 1 PDF previews are always free, along with saving PDFs of up to <strong>1,000 messages</strong> (or the <strong>last 1,000 messages</strong> of a larger chat).
                  </p>
                  <p className="privacy-page__text">
                    <strong>ChatParser Pro</strong> provides a license key that unlocks unlimited full-chat PDF exports, the Chat Info media gallery, and ad-free viewing. Compare plans on our{' '}
                    <Link to="/pricing">Pricing page</Link>.
                  </p>
                </div>
              </section>

              <section id="license" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">2. License Grant &amp; Pass Duration</h2>
                <ul className="privacy-page__list">
                  <li className="privacy-page__list-item">
                    Each ChatParser Pro purchase grants a <strong>1-month ($1.49)</strong> or <strong>1-year ($14.99)</strong> one-time pass (no subscription and no auto-renewal) for personal, non-commercial use.
                  </li>
                  <li className="privacy-page__list-item">
                    Your pass duration and exact expiration date are shown at checkout before payment and enforced according to your Polar license key.
                  </li>
                  <li className="privacy-page__list-item">
                    Your license key is validated in your browser against Polar and cached in your browser&apos;s <code>localStorage</code> so Pro continues working offline (up to the offline grace period) until the pass expires.
                  </li>
                </ul>
              </section>

              <section id="payments" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">3. Payments, Taxes &amp; Refunds</h2>
                <p className="privacy-page__text">
                  All payments, receipts, invoices, and applicable taxes are processed by <strong>Polar</strong> (polar.sh) acting as Merchant of Record. By purchasing a Pro pass, you also agree to Polar&apos;s checkout terms.
                </p>
                <p className="privacy-page__text">
                  Refunds are available within <strong>24 hours</strong> of purchase only with proof of a technical issue preventing Pro from working, and approved refunds exclude non-refundable Polar payment processing fees. Because all core viewing and up-to-1,000-message PDF exports are free to test, change-of-mind refunds are not accepted. Read the full{' '}
                  <Link to="/refunds">Refund Policy</Link>.
                </p>
              </section>

              <section id="revocation" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">4. Acceptable Use &amp; Key Revocation</h2>
                <ul className="privacy-page__list">
                  <li className="privacy-page__list-item">
                    You may only use ChatParser with chat exports you own or are authorized to access, and in compliance with applicable law.
                  </li>
                  <li className="privacy-page__list-item">
                    Your Pro license key is strictly for your personal use only. You may not share, transfer, resell, redistribute, or publicly post your license key. <strong>Sharing license keys with others may result in permanent license suspension without refund.</strong>
                  </li>
                  <li className="privacy-page__list-item">
                    We reserve the right to permanently suspend or revoke keys that are shared with others, abused, obtained fraudulently, disputed via chargeback, or refunded.
                  </li>
                </ul>
              </section>

              <section id="privacy" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">5. Privacy &amp; Local Processing</h2>
                <p className="privacy-page__text">
                  ChatParser parses and renders your WhatsApp exports <strong>100% locally in your web browser</strong>. Chat content, media files, and generated PDFs are never uploaded to our servers. When validating a Pro pass, only the license key (and post-checkout session token during auto-activation) is sent directly from your browser to Polar. See our{' '}
                  <Link to="/privacy">Privacy Policy</Link> for full details.
                </p>
              </section>

              <section id="disclaimer" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">6. Disclaimer &amp; Limitation of Liability</h2>
                <p className="privacy-page__text">
                  ChatParser is an independent utility and is <strong>not affiliated with, endorsed by, or sponsored by WhatsApp Inc.</strong> WhatsApp is a trademark of WhatsApp LLC.
                </p>
                <p className="privacy-page__text">
                  The service is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind. Because local parsing and PDF generation depend on device memory, browser APIs, and the structure of your backup files, uninterrupted operation across every browser or archive size cannot be guaranteed. To the maximum extent permitted by law, total liability for any claim relating to ChatParser Pro is limited to the amount you paid for your pass.
                </p>
              </section>

              <section id="contact" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">7. Changes &amp; Contact</h2>
                <p className="privacy-page__text">
                  We may update these Terms of Service from time to time; updates take effect when posted on this page. Questions about these terms? Email{' '}
                  <a href="mailto:contact@chatparser.online">contact@chatparser.online</a> or visit our{' '}
                  <Link to="/contact">Contact page</Link>.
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
