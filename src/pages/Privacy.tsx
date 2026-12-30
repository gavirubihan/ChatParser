import React, { useRef } from 'react';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './Privacy.css';

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

const TOC_ITEMS = [
  { id: 'chat-data', label: '1. Local Chat Data' },
  { id: 'analytics', label: '2. Analytics & Usage' },
  { id: 'advertising', label: '3. Advertising' },
  { id: 'pro-licensing', label: '4. Pro & License Keys' },
  { id: 'cookies', label: '5. Cookies & Consent' },
  { id: 'rights', label: '6. Your Rights' },
  { id: 'children', label: "7. Children's Privacy" },
  { id: 'changes', label: '8. Policy Changes' },
  { id: 'contact', label: '9. Contact Us' },
];

export const Privacy: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef, 'privacy-page--js');

  useSEO({
    title: 'Privacy Policy | ChatParser',
    description: 'ChatParser Privacy Policy. Your WhatsApp chat exports are processed locally in your browser and never uploaded. Learn how analytics, cookies, and ads work.',
    canonical: '/privacy',
    breadcrumbs: [
      { name: 'Home', item: 'https://chatparser.online/' },
      { name: 'Privacy Policy', item: 'https://chatparser.online/privacy' },
    ],
  });

  return (
    <div className="privacy-page" ref={rootRef}>
      <NavBar />

      <main className="privacy-page__main">
        {/* ===== HERO ===== */}
        <header className="privacy-page__hero">
          <div className="privacy-page__wrap">
            <div className="privacy-page__hero-inner">
              <span className="privacy-page__last-updated privacy-page__rise" style={{ '--d': '0ms' } as React.CSSProperties}>
                Last Updated: October 23, 2026
              </span>
              <h1 className="privacy-page__title privacy-page__rise" style={{ '--d': '60ms' } as React.CSSProperties}>
                Privacy Policy
              </h1>
              <p className="privacy-page__lede privacy-page__rise" style={{ '--d': '120ms' } as React.CSSProperties}>
                At ChatParser (owned by <a href="https://neovise.me" target="_blank" rel="noopener noreferrer">neovise.me</a>), your privacy is our core value. This policy explains how we handle your data, our client-side architecture, and the advertising and analytics services we use to keep this tool free.
              </p>
            </div>
          </div>
        </header>

        {/* ===== DOCUMENTATION LAYOUT ===== */}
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
              <button
                type="button"
                className="privacy-page__cookie-btn"
                onClick={() => window.dispatchEvent(new CustomEvent('chatparser:show-cookie-consent'))}
              >
                Manage Cookie Settings
              </button>
            </aside>

            <div className="privacy-page__body">
              <section id="chat-data" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">1. Your Chat Data (Processed Locally)</h2>
                <div className="privacy-page__card privacy-page__card--featured">
                  <p className="privacy-page__text">
                    <strong className="privacy-page__highlight">ChatParser does not upload your WhatsApp chat exports to any server.</strong>
                  </p>
                  <ul className="privacy-page__list">
                    <li className="privacy-page__list-item">All parsing, processing, and rendering of your chat messages happens <strong>locally</strong> in your browser.</li>
                    <li className="privacy-page__list-item">Your messages, photos, videos, voice notes, and documents never leave your device or touch our servers.</li>
                    <li className="privacy-page__list-item">We use browser-based storage (IndexedDB) to save your sessions locally on your machine, so you can access them later without re-uploading. You can delete them at any time.</li>
                  </ul>
                </div>
              </section>

              <section id="analytics" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">2. Analytics &amp; Usage Tracking</h2>
                <p className="privacy-page__text">
                  To understand how users interact with ChatParser and to improve our service, we use the following third-party analytics tools:
                </p>

                <div className="privacy-page__subgrid">
                  <div className="privacy-page__card" data-reveal style={rise(0)}>
                    <h3 className="privacy-page__card-title">Google Analytics</h3>
                    <p className="privacy-page__text">
                      We use Google Analytics to collect aggregate information about how often users visit our site, what pages they visit, and basic browser/device types. This helps us optimize site performance and user experience. No chat content or personal communication data is ever shared with Google.
                    </p>
                  </div>

                  <div className="privacy-page__card" data-reveal style={rise(90)}>
                    <h3 className="privacy-page__card-title">Microsoft Clarity</h3>
                    <p className="privacy-page__text">
                      We use Microsoft Clarity to understand how visitors interact with our website through
                      behavioral metrics, heatmaps, and session recordings. Session recordings mask on-screen
                      chat content, so your messages are not captured. Clarity may still collect technical data
                      such as your device type, browser, and interaction patterns. Learn more in{' '}
                      <a href="https://www.microsoft.com/en-us/privacy/privacystatement" target="_blank" rel="noopener noreferrer">
                        Microsoft's Privacy Statement
                      </a>.
                    </p>
                  </div>
                </div>
              </section>

              <section id="advertising" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">3. Advertising</h2>
                <div className="privacy-page__card">
                  <p className="privacy-page__text">
                    ChatParser is free and supported by advertising. We show ads from third-party networks,
                    including Google AdSense and A-ADS.
                  </p>
                  <ul className="privacy-page__list">
                    <li className="privacy-page__list-item">
                      Third-party vendors, including Google, use cookies to serve ads based on your prior visits
                      to this and other websites.
                    </li>
                    <li className="privacy-page__list-item">
                      Google's advertising cookies let Google and its partners show you ads based on your visits
                      to our site and other sites on the internet.
                    </li>
                    <li className="privacy-page__list-item">
                      You can opt out of personalized advertising at{' '}
                      <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>, or opt out of
                      some third-party vendors' personalized ads at{' '}
                      <a href="https://youradchoices.com/" target="_blank" rel="noopener noreferrer">aboutads.info</a>.
                    </li>
                    <li className="privacy-page__list-item">
                      Learn how Google uses data from sites that use its services:{' '}
                      <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">policies.google.com/technologies/partner-sites</a>.
                    </li>
                  </ul>
                  <p className="privacy-page__text">
                    <strong className="privacy-page__highlight">Your chat content is separate from ads.</strong>{' '}
                    Chats are processed locally in your browser and are never sent to our servers or to
                    advertisers. Ad providers may still see standard technical data such as your IP address,
                    browser type, and cookie identifiers when an ad loads.
                  </p>
                </div>
              </section>

              <section id="pro-licensing" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">4. ChatParser Pro &amp; License Validation</h2>
                <div className="privacy-page__card">
                  <p className="privacy-page__text">
                    Viewing and searching chats of any size is always free. If you choose to upgrade to <strong>ChatParser Pro</strong> to save chats with more than 1,000 messages as PDF (or unlock the media gallery and ad-free viewing):
                  </p>
                  <ul className="privacy-page__list">
                    <li className="privacy-page__list-item">Your license key is stored locally in your browser&apos;s <code>localStorage</code> so Pro remains available offline.</li>
                    <li className="privacy-page__list-item">To verify or refresh your pass, ChatParser sends <strong>only</strong> your license key along with the public organization ID and benefit ID to <strong>Polar</strong> (Merchant of Record).</li>
                    <li className="privacy-page__list-item">After checkout, Polar redirects to our confirmation page with a short-lived customer session token. That token is stripped from the URL before analytics run, sent directly from your browser to Polar to fetch your license key, and is never stored or logged.</li>
                    <li className="privacy-page__list-item">Your email address and payment details are collected directly by Polar during checkout, not by ChatParser.</li>
                    <li className="privacy-page__list-item">Your chat messages, media, and exported PDFs are never transmitted during license checks.</li>
                  </ul>
                </div>
              </section>

              <section id="cookies" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">5. Cookies &amp; Consent</h2>
                <p className="privacy-page__text">We and our partners use cookies and similar technologies to:</p>
                <ul className="privacy-page__list">
                  <li className="privacy-page__list-item">Remember your theme preference (dark or light mode).</li>
                  <li className="privacy-page__list-item">Measure traffic and usage (Google Analytics, Microsoft Clarity).</li>
                  <li className="privacy-page__list-item">Serve and measure advertising (Google AdSense, A-ADS).</li>
                </ul>
                <p className="privacy-page__text">
                  If you are in the EEA, the UK, or Switzerland, we request your consent before using
                  non-essential cookies where required by law. You can also block or delete cookies in your
                  browser settings, though some features may be affected.
                </p>
                <p className="privacy-page__text">
                  Outside the EEA, the UK and Switzerland, Google Analytics cookies are enabled by default.
                  You can turn them off at any time via Manage Cookie Settings.
                </p>
              </section>

              <section id="rights" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">6. Your Rights</h2>
                <p className="privacy-page__text">
                  Depending on where you live (for example under the GDPR or the CCPA/CPRA), you may have the
                  right to access, correct, delete, or restrict the use of your personal data, and to opt out of
                  the sale or sharing of personal information for advertising. Because we do not store your chats
                  or account data on our servers, most of your data lives only in your browser: clear it anytime
                  by deleting sessions in the app or clearing site data. For other requests, email us at the
                  address below.
                </p>
              </section>

              <section id="children" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">7. Children's Privacy</h2>
                <p className="privacy-page__text">
                  ChatParser is not directed at children under 13, and we do not knowingly collect personal
                  information from them.
                </p>
              </section>

              <section id="changes" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">8. Changes to This Policy</h2>
                <p className="privacy-page__text">
                  We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the &quot;Last Updated&quot; date at the top.
                </p>
              </section>

              <section id="contact" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">9. Contact Us</h2>
                <p className="privacy-page__text">
                  Questions about this policy? You can reach us directly via email:
                </p>
                <p className="privacy-page__text">
                  <a href="mailto:contact@chatparser.online" className="privacy-page__email-link">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                    contact@chatparser.online
                  </a>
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
