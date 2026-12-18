import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './About.css';

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

export const About: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef, 'about--js');
  useSEO({
    title: 'About ChatParser — Private WhatsApp Chat Viewer',
    description: 'Learn more about ChatParser, the private WhatsApp chat export viewer built and maintained by Neovise. Fast, local-only parsing with zero cloud uploads.',
    canonical: '/about',
    breadcrumbs: [
      { name: 'Home', item: 'https://chatparser.online/' },
      { name: 'About', item: 'https://chatparser.online/about' },
    ],
    schema: {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'About ChatParser',
      url: 'https://chatparser.online/about',
      description: 'ChatParser is a private client-side WhatsApp chat export viewer built, maintained, and owned by Neovise.',
      publisher: {
        '@type': 'Organization',
        name: 'Neovise',
        url: 'https://neovise.me',
      },
    },
  });

  return (
    <div className="about" ref={rootRef}>
      <NavBar />

      <main className="about__main">
        {/* ===== HERO ===== */}
        <section className="about__hero" aria-labelledby="about-hero-title">
          <div className="about__wrap">
            <div className="about__hero-content">
              <p className="about__eyebrow about__rise" style={{ '--d': '0ms' } as React.CSSProperties}>
                Our Mission
              </p>
              <h1 id="about-hero-title" className="about__hero-title about__rise" style={{ '--d': '70ms' } as React.CSSProperties}>
                Relive your memories, <br />
                <span className="about__accent">privately.</span>
              </h1>
              <p className="about__hero-subtitle about__rise" style={{ '--d': '140ms' } as React.CSSProperties}>
                WhatsApp provides a convenient way to export and share your chat history, but lacks a built-in tool to actually view and navigate those exports.{' '}
                <strong>ChatParser was built to bridge that gap</strong>—bringing your raw conversations back to life in a beautiful, readable format where your chats stay on your device.
              </p>
            </div>
          </div>
        </section>

        {/* ===== PRIVACY SECTION ===== */}
        <section className="about__section" aria-labelledby="about-privacy-title">
          <div className="about__wrap">
            <div className="about__split">
              <div className="about__content" data-reveal>
                <div className="about__label">The Privacy Pillar</div>
                <h2 id="about-privacy-title" className="about__title">Your Data, Your Device. Always.</h2>
                <p className="about__text">
                  Unlike cloud-based tools, ChatParser parses your chats locally in your browser. When you drop in a chat export,
                  your messages and media stay on your device.
                </p>
                <p className="about__text">
                  Our parsing engine runs entirely within your browser's memory. We don't store your conversations on any server
                  because your chats belong to you.
                </p>
              </div>
              <div className="about__arch-card" data-reveal style={rise(100)}>
                <div className="about__arch-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                </div>
                <h3 className="about__arch-title">Client-Side Only</h3>
                <p className="about__arch-desc">
                  We use modern Web APIs to process large ZIP files and text logs in your browser. Your chat
                  content is never uploaded to our servers.
                </p>
                <div className="about__arch-meta">
                  <span>0 KB uploaded</span>
                  <span aria-hidden="true">·</span>
                  <span>Browser RAM</span>
                  <span aria-hidden="true">·</span>
                  <span>IndexedDB</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===== HOW IT WORKS SECTION ===== */}
        <section className="about__section about__section--alt" aria-labelledby="about-how-title">
          <div className="about__wrap">
            <div className="about__head" data-reveal>
              <div className="about__label">Guide</div>
              <h2 id="about-how-title" className="about__title">How our WhatsApp chat viewer works</h2>
            </div>
            <ol className="about__steps">
              <li className="about__step" data-reveal style={rise(0)}>
                <span className="about__step-num" aria-hidden="true">01</span>
                <p className="about__step-text">
                  In WhatsApp, open a chat and choose <strong>Export Chat</strong> (with or without media).{' '}
                  <Link to="/how-to-export-whatsapp-chat" className="about__link">Step-by-step guide</Link>.
                </p>
              </li>
              <li className="about__step" data-reveal style={rise(90)}>
                <span className="about__step-num" aria-hidden="true">02</span>
                <p className="about__step-text">
                  Drop the <strong>.zip</strong> or <strong>.txt</strong> file into ChatParser. Parsing happens directly in your browser.
                </p>
              </li>
              <li className="about__step" data-reveal style={rise(180)}>
                <span className="about__step-num" aria-hidden="true">03</span>
                <p className="about__step-text">
                  Browse, search, bookmark, add notes, and{' '}
                  <Link to="/export-whatsapp-chat-to-pdf" className="about__link">export your chat to PDF</Link>. Your sessions are saved locally in IndexedDB.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* ===== TECH SECTION ===== */}
        <section className="about__section" aria-labelledby="about-tech-title">
          <div className="about__wrap">
            <div className="about__split about__split--reverse">
              <div className="about__content" data-reveal>
                <div className="about__label">Engineering</div>
                <h2 id="about-tech-title" className="about__title">High Performance for High Memory.</h2>
                <p className="about__text">
                  Digital lifetimes are long. Some of the chats we support contain very large message histories and media archives.
                </p>
                <p className="about__text">
                  We use advanced <strong>Virtual List rendering</strong> and <strong>Concurrent Processing</strong> to ensure that
                  scrolling through a 10-year-old conversation feels as smooth as a fresh one. No lag, no crashing, just speed.
                </p>
              </div>
              <div className="about__matrix">
                <div className="about__matrix-cell" data-reveal style={rise(0)}>
                  <div className="about__feature-icon" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m12 14 4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" />
                    </svg>
                  </div>
                  <div className="about__feature-name">Smooth Scrolling</div>
                  <div className="about__feature-desc">Virtualization handles very large chats with ease</div>
                </div>
                <div className="about__matrix-cell" data-reveal style={rise(70)}>
                  <div className="about__feature-icon" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
                    </svg>
                  </div>
                  <div className="about__feature-name">Media Rendering</div>
                  <div className="about__feature-desc">Images, video, audio, and documents</div>
                </div>
                <div className="about__matrix-cell" data-reveal style={rise(140)}>
                  <div className="about__feature-icon" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5V19A9 3 0 0 0 21 19V5" /><path d="M3 12A9 3 0 0 0 21 12" />
                    </svg>
                  </div>
                  <div className="about__feature-name">Local Storage</div>
                  <div className="about__feature-desc">IndexedDB saves your sessions locally for later</div>
                </div>
                <div className="about__matrix-cell" data-reveal style={rise(210)}>
                  <div className="about__feature-icon" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
                    </svg>
                  </div>
                  <div className="about__feature-name">Open Source</div>
                  <div className="about__feature-desc">
                    <a
                      href="https://github.com/gavirubihan/ChatParser"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="about__link"
                    >
                      View source code on GitHub
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===== ABOUT NEOVISE / BRAND SECTION ===== */}
        <section className="about__section about__section--alt" aria-labelledby="about-brand-title">
          <div className="about__wrap">
            <div className="about__brand-layout">
              <div data-reveal>
                <div className="about__label">Brand & Origin</div>
                <h2 id="about-brand-title" className="about__title">Built and Owned by Neovise</h2>
              </div>
              <div className="about__brand-copy" data-reveal style={rise(90)}>
                <p className="about__text">
                  ChatParser is built, maintained, and owned by{' '}
                  <a href="https://neovise.me" target="_blank" rel="noopener noreferrer" className="about__link">Neovise</a>.
                  We focus on building privacy-first web utilities and tools that operate entirely client-side, giving users complete control over their personal data.
                  Source code is available on{' '}
                  <a href="https://github.com/gavirubihan/ChatParser" target="_blank" rel="noopener noreferrer" className="about__link">GitHub</a>.
                </p>
                <p className="about__text">
                  ChatParser is free to use and supported by advertising. Ads are served separately and never
                  have access to your chat content.
                </p>
                <p className="about__text">
                  Questions or feedback?{' '}
                  <a href="mailto:contact@chatparser.online" className="about__link">Email us</a> or see our{' '}
                  <Link to="/privacy" className="about__link">Privacy Policy</Link>.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ===== CTA ===== */}
        <section className="about__cta-section">
          <div className="about__wrap">
            <div className="about__cta-panel" data-reveal>
              <div className="about__cta-copy">
                <h2 className="about__cta-title">Ready to take a look?</h2>
                <p className="about__cta-text">
                  Relive your favorite moments in a beautiful interface with your chats staying on your device.
                </p>
              </div>
              <Link to="/chat" className="about__cta-btn">
                Start Viewing Now
                <span className="about__arrow" aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
