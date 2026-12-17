import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './Privacy.css';

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

const TOC_ITEMS = [
  { id: 'test-first', label: '1. Try Free First' },
  { id: 'eligibility', label: '2. 24-Hour Eligibility' },
  { id: 'fees', label: '3. Transaction Fees' },
  { id: 'revocation', label: '4. Key Revocation' },
  { id: 'request', label: '5. Request a Refund' },
];

export const Refunds: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef, 'privacy-page--js');

  useSEO({
    title: 'Refund Policy | ChatParser',
    description:
      'Refund Policy for ChatParser Pro purchases processed via Polar. Refunds are available within 24 hours with proof of a technical issue, minus non-refundable Polar transaction fees.',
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
                Effective: December 2026
              </span>
              <h1 className="privacy-page__title privacy-page__rise" style={rise(60)}>
                Refund Policy
              </h1>
              <p className="privacy-page__lede privacy-page__rise" style={rise(120)}>
                Refund terms for ChatParser Pro one-time passes (1-month and 1-year) processed through Polar.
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
                <section id="test-first" className="privacy-page__section" data-reveal>
                  <h2 className="privacy-page__section-title">1. Try Free Before You Buy</h2>
                  <div className="privacy-page__card privacy-page__card--featured">
                    <p className="privacy-page__text">
                      We strongly advise checking that every free feature works properly with your WhatsApp chat export before purchasing a Pro pass. You can parse chats, search history, play media, preview Page 1, and export up to <strong>1,000 messages</strong> (or the <strong>last 1,000 messages</strong> of larger chats) to PDF completely free.
                    </p>
                    <p className="privacy-page__text">
                      See our <Link to="/pricing">Pricing page</Link> for a full comparison and our <Link to="/terms">Terms of Service</Link> for license rules.
                    </p>
                  </div>
                </section>

                <section id="eligibility" className="privacy-page__section" data-reveal>
                  <h2 className="privacy-page__section-title">2. 24-Hour Refund Eligibility</h2>
                  <ul className="privacy-page__list">
                    <li className="privacy-page__list-item">
                      Refunds are only available within <strong>1 day (24 hours)</strong> of your purchase.
                    </li>
                    <li className="privacy-page__list-item">
                      You must contact us within <strong>24 hours</strong> of purchase and provide clear <strong>proof of the technical issue</strong> you experienced (such as screenshots, screen recordings, or error details).
                    </li>
                    <li className="privacy-page__list-item">
                      <strong>Change-of-mind refunds are not accepted</strong> once a license key has been issued.
                    </li>
                  </ul>
                </section>

                <section id="fees" className="privacy-page__section" data-reveal>
                  <h2 className="privacy-page__section-title">3. Non-Refundable Transaction Fees</h2>
                  <p className="privacy-page__text">
                    All payments and refunds are processed by <strong>Polar</strong> (polar.sh) as Merchant of Record. Under Polar&apos;s refund policy, original payment processing and transaction fees are <strong>not refunded</strong>.
                  </p>
                  <p className="privacy-page__text">
                    Approved refunds are returned to your original payment method <strong>without the transaction fee</strong> deducted by Polar. You can review Polar&apos;s fee breakdown directly in{' '}
                    <a
                      href="https://polar.sh/docs/merchant-of-record/fees"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Polar&apos;s Fees documentation
                    </a>
                    . That is another reason we encourage testing all free features thoroughly before upgrading.
                  </p>
                </section>

                <section id="revocation" className="privacy-page__section" data-reveal>
                  <h2 className="privacy-page__section-title">4. Key Revocation on Refund</h2>
                  <p className="privacy-page__text">
                    Once a refund is processed, the associated ChatParser Pro license key is revoked and will stop unlocking Pro features (PDF exports over 1,000 messages, the Chat Info media gallery, and ad-free viewing) at the next license check.
                  </p>
                </section>

                <section id="request" className="privacy-page__section" data-reveal>
                  <h2 className="privacy-page__section-title">5. How to Request a Refund</h2>
                  <p className="privacy-page__text">
                    To submit a request within 24 hours of purchase, email{' '}
                    <a href="mailto:contact@chatparser.online">contact@chatparser.online</a>{' '}
                    with:
                  </p>
                  <ul className="privacy-page__list">
                    <li className="privacy-page__list-item">The email address used at checkout</li>
                    <li className="privacy-page__list-item">Your Polar order ID</li>
                    <li className="privacy-page__list-item">Proof and a brief description of the technical issue encountered</li>
                  </ul>
                </section>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};
