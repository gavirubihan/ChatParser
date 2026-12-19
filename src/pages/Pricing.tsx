import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { useLicense } from '../context/licenseContextValue';
import { FREE_MESSAGE_LIMIT } from '../lib/license';
import './Pricing.css';

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

interface CompareRow {
  feature: string;
  detail?: string;
  free: string;
  pro: string;
  proHighlight?: boolean;
}

const COMPARE_ROWS: CompareRow[] = [
  {
    feature: 'Chat viewing & media playback',
    detail: 'Photos, videos, voice notes, stickers & docs',
    free: 'Unlimited',
    pro: 'Unlimited',
  },
  {
    feature: 'Search, filters, bookmarks & notes',
    detail: 'Search history by keyword, sender, or date',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Local browser-only privacy',
    detail: 'Chats are parsed in memory — 0 KB uploaded',
    free: '100% private',
    pro: '100% private',
  },
  {
    feature: 'PDF themes & live Page 1 preview',
    detail: 'Classic, Dark & Eco-Print A4 layouts',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Date, participant & selection filters',
    free: 'Included',
    pro: 'Included',
  },
  {
    feature: 'Chat Info media gallery',
    detail: 'Filter photos, videos, links, stickers, docs & audio',
    free: 'Pro only',
    pro: 'Included',
    proHighlight: true,
  },
  {
    feature: 'PDF message limit',
    detail: 'Per exported PDF document',
    free: `Up to ${FREE_MESSAGE_LIMIT.toLocaleString()} (or last ${FREE_MESSAGE_LIMIT.toLocaleString()})`,
    pro: 'Unlimited messages',
    proHighlight: true,
  },
  {
    feature: 'Sponsor popups',
    free: 'Occasional',
    pro: 'Ad-free',
    proHighlight: true,
  },
  {
    feature: 'Offline support',
    detail: 'Works without an internet connection',
    free: 'Full offline',
    pro: 'Works offline after activation',
  },
  {
    feature: 'Billing',
    free: '$0 forever',
    pro: '$1.49 (1 mo) or $14.99 (1 yr) — one-time',
    proHighlight: true,
  },
];

interface PricingFaqItem {
  q: string;
  a: string;
  link?: { to: string; label: string };
}

const PRICING_FAQS: PricingFaqItem[] = [
  {
    q: 'Are $1.49 and $14.99 subscriptions or one-time passes?',
    a: 'Both plans ($1.49 for 1 month or $14.99 for 1 year) are single one-time purchases handled securely by Polar (Merchant of Record) — never recurring subscriptions and never auto-renewed. Your exact expiration date is shown at checkout before you pay.',
  },
  {
    q: 'My chat has more than 1,000 messages — can I still view and export it for free?',
    a: `Yes! Viewing, searching, and reading chats of any size (even 100,000+ messages) is always 100% free. Only saving more than ${FREE_MESSAGE_LIMIT.toLocaleString()} messages into a PDF requires Pro — and even on huge chats, you can pick "Last ${FREE_MESSAGE_LIMIT.toLocaleString()}" (or use date-range, participant, or message-selection filters) to save up to ${FREE_MESSAGE_LIMIT.toLocaleString()} messages to PDF completely free.`,
  },
  {
    q: 'Does ChatParser Pro remove ads?',
    a: 'Yes. Once your Pro license key is active, all sponsor popups in the chat viewer are hidden automatically.',
  },
  {
    q: 'How do I get and activate my license key?',
    a: 'After checkout, Polar sends a confirmation email to your inbox. Open that email and click the "Access purchase" button to open your Polar Customer Portal, where you can copy your license key starting with "CHATPARSER-". Then open "Redeem key" in the footer or inside Export as PDF, paste your key, and ChatParser Pro unlocks immediately.',
  },
  {
    q: 'What is your refund policy?',
    a: 'Refunds are available within 24 hours (1 day) of purchase if you encounter a technical issue and email contact@chatparser.online with your Polar order ID and proof of the issue. Change-of-mind refunds are not accepted once a license key is issued. Under Polar’s policy, payment processing and transaction fees are non-refundable and are deducted from approved refunds, and refunded keys are revoked. We strongly recommend testing all free features (including exporting up to 1,000 messages) before upgrading.',
    link: { to: '/refunds', label: 'Read full Refund Policy' },
  },
];

const CheckIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const Pricing: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef, 'pricing--js');
  const { isPro, expires, openPaywall } = useLicense();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('monthly');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const monthlyCheckoutUrl = import.meta.env.VITE_POLAR_CHECKOUT_URL_MONTH?.trim() || '';
  const yearlyCheckoutUrl = import.meta.env.VITE_POLAR_CHECKOUT_URL_YEARLY?.trim() || '';
  const checkoutUrl = selectedPlan === 'yearly' ? yearlyCheckoutUrl : monthlyCheckoutUrl;
  const activePrice = selectedPlan === 'yearly' ? '$14.99' : '$1.49';
  const activeCadence =
    selectedPlan === 'yearly' ? '/ 1-year one-time pass · ~$1.25/mo' : '/ 1-month one-time pass';
  const activeCtaLabel =
    selectedPlan === 'yearly' ? 'Get 1-Year Pro Pass — $14.99' : 'Get 1-Month Pro Pass — $1.49';

  const proExpiryLabel = expires
    ? expires.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  useSEO({
    title: 'Pricing: Free vs Pro Pass (from $1.49) | ChatParser',
    description:
      'View & search unlimited WhatsApp messages free. Save up to 1,000 messages to PDF free, or unlock full-chat PDF exports over 1,000 messages with Pro ($1.49).',
    canonical: '/pricing',
    breadcrumbs: [
      { name: 'Home', item: 'https://chatparser.online/' },
      { name: 'Pricing', item: 'https://chatparser.online/pricing' },
    ],
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: 'ChatParser Pricing — Free vs Pro',
          url: 'https://chatparser.online/pricing',
          description:
            'Compare ChatParser Free vs Pro plans for viewing WhatsApp exports and converting full conversations to PDF.',
          mainEntity: {
            '@type': 'SoftwareApplication',
            name: 'ChatParser',
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'Any',
            offers: [
              {
                '@type': 'Offer',
                name: 'ChatParser Free',
                price: '0',
                priceCurrency: 'USD',
                description: 'Free unlimited chat viewing (any message count) and PDF export up to 1,000 messages.',
              },
              {
                '@type': 'Offer',
                name: 'ChatParser Pro (1-Month Pass)',
                price: '1.49',
                priceCurrency: 'USD',
                description: '1-month one-time pass unlocking unlimited PDF exports, media gallery, and ad-free viewing (no auto-renewal).',
              },
              {
                '@type': 'Offer',
                name: 'ChatParser Pro (1-Year Pass)',
                price: '14.99',
                priceCurrency: 'USD',
                description: '1-year one-time pass unlocking unlimited PDF exports, media gallery, and ad-free viewing (no auto-renewal).',
              },
            ],
          },
        },
        {
          '@type': 'FAQPage',
          mainEntity: PRICING_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        },
      ],
    },
  });

  return (
    <div className="pricing" ref={rootRef}>
      <NavBar />

      <main className="pricing__main">
        {/* ===== HERO ===== */}
        <section className="pricing__hero" aria-labelledby="pricing-hero-title">
          <div className="pricing__wrap">
            <div className="pricing__hero-content">
              <p className="pricing__eyebrow pricing__rise" style={rise(0)}>
                <span>Pricing</span>
                <span className="pricing__eyebrow-sep" aria-hidden="true">/</span>
                <span>Free &amp; Pro</span>
              </p>
              <h1 id="pricing-hero-title" className="pricing__hero-title pricing__rise" style={rise(70)}>
                Simple, <span className="pricing__accent">honest</span> pricing.
              </h1>
              <p className="pricing__hero-subtitle pricing__rise" style={rise(140)}>
                View and search WhatsApp chats of any size free forever — no message limit. Save up to {FREE_MESSAGE_LIMIT.toLocaleString()} messages to PDF free, or unlock full-chat PDFs over {FREE_MESSAGE_LIMIT.toLocaleString()} messages, the media gallery, and an ad-free viewer with a 1-month ($1.49) or 1-year ($14.99) one-time Pro pass.
              </p>

              {isPro && (
                <div className="pricing__status pricing__rise" style={rise(190)} role="status">
                  <span className="pricing__status-icon" aria-hidden="true">
                    <CheckIcon />
                  </span>
                  <span className="pricing__status-text">
                    <strong>ChatParser Pro active</strong>
                    {proExpiryLabel ? ` until ${proExpiryLabel}` : ''}
                  </span>
                  <button
                    type="button"
                    className="pricing__status-btn"
                    onClick={() => openPaywall()}
                  >
                    Manage key
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ===== PLAN CARDS ===== */}
        <section className="pricing__section" aria-label="Plans">
          <div className="pricing__wrap">
            <div className="pricing__grid">
              {/* Free Card */}
              <article className="pricing__card" data-reveal>
                <div className="pricing__card-top">
                  <div className="pricing__plan-head">
                    <h2 className="pricing__plan-name">Free</h2>
                    <span className="pricing__tag">No account needed</span>
                  </div>
                  <div className="pricing__price-row">
                    <span className="pricing__price">$0</span>
                    <span className="pricing__cadence">/ forever</span>
                  </div>
                  <p className="pricing__plan-desc">
                    Read, search, and browse chats of any size privately — plus save up to {FREE_MESSAGE_LIMIT.toLocaleString()} messages to PDF free.
                  </p>
                </div>

                <ul className="pricing__features">
                  <li>
                    <span className="pricing__check"><CheckIcon /></span>
                    <span><strong>Unlimited</strong> <code>.txt</code> &amp; <code>.zip</code> chat viewing (any message count) with media playback</span>
                  </li>
                  <li>
                    <span className="pricing__check"><CheckIcon /></span>
                    <span>Instant search, date &amp; media filters, bookmarks &amp; notes</span>
                  </li>
                  <li>
                    <span className="pricing__check"><CheckIcon /></span>
                    <span>
                      Free PDF export up to <strong>{FREE_MESSAGE_LIMIT.toLocaleString()} messages</strong> (or the <strong>last {FREE_MESSAGE_LIMIT.toLocaleString()}</strong> of any big chat)
                    </span>
                  </li>
                  <li>
                    <span className="pricing__check"><CheckIcon /></span>
                    <span>Classic, Dark &amp; Eco-Print PDF themes + live Page 1 preview</span>
                  </li>
                  <li>
                    <span className="pricing__check"><CheckIcon /></span>
                    <span>Fast, low-memory PDF saving directly to your device</span>
                  </li>
                  <li>
                    <span className="pricing__check"><CheckIcon /></span>
                    <span>100% in-browser &amp; works offline — zero cloud uploads</span>
                  </li>
                </ul>

                <p className="pricing__card-footnote">
                  Includes occasional sponsor popups to support free hosting.
                </p>

                <div className="pricing__card-actions">
                  <Link to="/chat" className="pricing__btn pricing__btn--outline">
                    Open Chat Viewer
                  </Link>
                </div>
              </article>

              {/* Pro Card */}
              <article className="pricing__card pricing__card--pro" data-reveal style={rise(90)}>
                <div className="pricing__card-top">
                  <div className="pricing__plan-head">
                    <h2 className="pricing__plan-name">ChatParser Pro</h2>
                    <span className="pricing__tag pricing__tag--pro">One-time · No subscription</span>
                  </div>
                  <div className="pricing__billing-switch" role="radiogroup" aria-label="Pro pass duration">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={selectedPlan === 'monthly'}
                      className={`pricing__billing-opt ${selectedPlan === 'monthly' ? 'is-active' : ''}`}
                      onClick={() => setSelectedPlan('monthly')}
                    >
                      1 Month · $1.49
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={selectedPlan === 'yearly'}
                      className={`pricing__billing-opt ${selectedPlan === 'yearly' ? 'is-active' : ''}`}
                      onClick={() => setSelectedPlan('yearly')}
                    >
                      <span>1 Year · $14.99</span>
                      <span className="pricing__save-pill">Save 16%</span>
                    </button>
                  </div>
                  <div className="pricing__price-row">
                    <span className="pricing__price">{activePrice}</span>
                    <span className="pricing__cadence">{activeCadence}</span>
                  </div>
                  <p className="pricing__plan-desc">
                    Built for full-history PDF archives and a distraction-free experience.
                  </p>
                </div>

                <ul className="pricing__features">
                  <li>
                    <span className="pricing__check pricing__check--pro"><CheckIcon /></span>
                    <span><strong>Everything in Free</strong>, plus:</span>
                  </li>
                  <li>
                    <span className="pricing__check pricing__check--pro"><CheckIcon /></span>
                    <span><strong>Unlimited PDF messages</strong> — export 10,000+ or 100,000+ messages in one A4 file</span>
                  </li>
                  <li>
                    <span className="pricing__check pricing__check--pro"><CheckIcon /></span>
                    <span><strong>Ad-free viewing</strong> — no sponsor popups while reading chats</span>
                  </li>
                  <li>
                    <span className="pricing__check pricing__check--pro"><CheckIcon /></span>
                    <span><strong>Media, links &amp; docs gallery</strong> — filter photos, videos, links, stickers, docs &amp; audio in Chat Info</span>
                  </li>
                  <li>
                    <span className="pricing__check pricing__check--pro"><CheckIcon /></span>
                    <span><strong>Works offline after unlocking</strong> — only needs internet once to verify your key</span>
                  </li>
                  <li>
                    <span className="pricing__check pricing__check--pro"><CheckIcon /></span>
                    <span>Secure checkout via <strong>Polar</strong> (Card, Apple Pay, Google Pay)</span>
                  </li>
                </ul>

                <div className="pricing__card-actions">
                  {isPro ? (
                    <>
                      <Link to="/chat" className="pricing__btn pricing__btn--primary">
                        Open Chat Viewer
                      </Link>
                      <p className="pricing__redeem-row">
                        <button type="button" className="pricing__text-btn" onClick={() => openPaywall()}>
                          Switch license key
                        </button>
                      </p>
                    </>
                  ) : checkoutUrl ? (
                    <>
                      <a
                        href={checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pricing__btn pricing__btn--primary"
                      >
                        {activeCtaLabel}
                      </a>
                      <p className="pricing__redeem-row">
                        Already have a key?{' '}
                        <button type="button" className="pricing__text-btn" onClick={() => openPaywall()}>
                          Redeem key
                        </button>
                      </p>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="pricing__btn pricing__btn--primary"
                      onClick={() => openPaywall()}
                    >
                      {activeCtaLabel}
                    </button>
                  )}
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ===== COMPARISON TABLE ===== */}
        <section className="pricing__section pricing__section--alt" aria-labelledby="pricing-compare-title">
          <div className="pricing__wrap">
            <header className="pricing__head" data-reveal>
              <div className="pricing__label">Side-by-side</div>
              <h2 id="pricing-compare-title" className="pricing__title">
                Compare Free vs Pro
              </h2>
              <p className="pricing__sub">
                Every core viewing, search, and privacy guarantee is identical across both tiers.
              </p>
            </header>

            <div className="pricing__table-card" data-reveal>
              <table className="pricing__table">
                <thead>
                  <tr>
                    <th scope="col">Feature</th>
                    <th scope="col">Free</th>
                    <th scope="col" className="is-pro">Pro</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE_ROWS.map((row) => (
                    <tr key={row.feature}>
                      <td>
                        <span className="pricing__cell-title">{row.feature}</span>
                        {row.detail && <span className="pricing__cell-detail">{row.detail}</span>}
                      </td>
                      <td className="pricing__cell-val">{row.free}</td>
                      <td className={`pricing__cell-val is-pro ${row.proHighlight ? 'is-strong' : ''}`}>
                        {row.pro}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ===== TRUST ROW ===== */}
        <section className="pricing__section" aria-label="Guarantees">
          <div className="pricing__wrap">
            <div className="pricing__trust">
              <div className="pricing__trust-card" data-reveal>
                <div className="pricing__trust-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                </div>
                <h3>No recurring billing</h3>
                <p>1-month ($1.49) and 1-year ($14.99) one-time passes handled by Polar with no auto-renewal. The exact expiry date is shown before payment.</p>
              </div>

              <div className="pricing__trust-card" data-reveal style={rise(80)}>
                <div className="pricing__trust-icon pricing__trust-icon--cyan" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                </div>
                <h3>Same zero-upload privacy</h3>
                <p>Only your license key is sent to Polar for validation. Your chats and PDFs stay strictly on your device.</p>
              </div>

              <div className="pricing__trust-card" data-reveal style={rise(160)}>
                <div className="pricing__trust-icon pricing__trust-icon--lime" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                </div>
                <h3>Clear policies</h3>
                <p>
                  Read our <Link to="/terms">Terms</Link> and <Link to="/refunds">Refund Policy</Link> any time before purchasing.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ===== FAQ ACCORDION ===== */}
        <section className="pricing__section pricing__section--alt" aria-labelledby="pricing-faq-title">
          <div className="pricing__wrap">
            <div className="pricing__faq-layout">
              <div className="pricing__faq-aside" data-reveal>
                <div className="pricing__label">Questions</div>
                <h2 id="pricing-faq-title" className="pricing__title">
                  Pricing FAQ
                </h2>
                <p className="pricing__sub">
                  Quick answers on unlimited free viewing, the 1,000-message PDF export limit, Polar license keys, and refunds.
                </p>
              </div>

              <div className="pricing__faq-list" data-reveal style={rise(80)}>
                {PRICING_FAQS.map((item, idx) => {
                  const open = openFaq === idx;
                  const panelId = `pricing-faq-panel-${idx}`;
                  return (
                    <div key={item.q} className={`pricing__faq-item ${open ? 'is-open' : ''}`}>
                      <button
                        type="button"
                        className="pricing__faq-trigger"
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => setOpenFaq(open ? null : idx)}
                      >
                        <span>{item.q}</span>
                        <span className="pricing__faq-plus" aria-hidden="true" />
                      </button>
                      <div id={panelId} className="pricing__faq-panel">
                        <div className="pricing__faq-body">
                          <p>
                            {item.a}
                            {item.link && (
                              <>
                                {' '}
                                <Link to={item.link.to}>{item.link.label}</Link>.
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
