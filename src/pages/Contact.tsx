import React, { useRef } from 'react';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { FeedbackForm } from '../components/FeedbackForm';
import { useSEO } from '../hooks/useSEO';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './Contact.css';

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

export const Contact: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef, 'contact-page--js');
  useSEO({
    title: 'Contact & Support | ChatParser',
    description: 'Get in touch with the ChatParser team. Send us feedback, report bugs, or reach out to us directly via email at contact@chatparser.online.',
    canonical: '/contact',
    breadcrumbs: [
      { name: 'Home', item: 'https://chatparser.online/' },
      { name: 'Contact', item: 'https://chatparser.online/contact' },
    ],
  });

  return (
    <div className="contact-page" ref={rootRef}>
      <NavBar />

      <main className="contact-page__main">
        {/* ===== HERO ===== */}
        <section className="contact-page__hero" aria-labelledby="contact-hero-title">
          <div className="contact-page__wrap">
            <div className="contact-page__hero-content">
              <div className="contact-page__eyebrow contact-page__rise" style={{ '--d': '0ms' } as React.CSSProperties}>
                <span className="contact-page__eyebrow-dot" aria-hidden="true" />
                <span>Support &amp; Feedback</span>
              </div>
              <h1 id="contact-hero-title" className="contact-page__hero-title contact-page__rise" style={{ '--d': '70ms' } as React.CSSProperties}>
                Get in <span className="contact-page__accent">Touch.</span>
              </h1>
              <p className="contact-page__hero-subtitle contact-page__rise" style={{ '--d': '140ms' } as React.CSSProperties}>
                Whether you have a feature request, found a bug, or just want to say hello—we'd love to hear from you.
                Drop us a message below or reach out via email.
              </p>
            </div>
          </div>
        </section>

        {/* ===== CONTACT SECTION ===== */}
        <section className="contact-page__section">
          <div className="contact-page__wrap">
            <div className="contact-page__grid">
              {/* Left Column: Direct Info */}
              <div className="contact-page__info">
                <div className="contact-page__info-card" data-reveal style={rise(0)}>
                  <div className="contact-page__icon-wrapper" aria-hidden="true">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                  <h2 className="contact-page__card-title">Email Us Directly</h2>
                  <p className="contact-page__card-desc">
                    For general inquiries, partnerships, or to send us sample chat exports for debugging, you can email us at:
                  </p>
                  <a href="mailto:contact@chatparser.online" className="contact-page__email-link">
                    contact@chatparser.online
                  </a>
                </div>

                <div className="contact-page__info-card contact-page__info-card--alt" data-reveal style={rise(90)}>
                  <div className="contact-page__icon-wrapper" aria-hidden="true">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                  </div>
                  <h2 className="contact-page__card-title">Privacy First</h2>
                  <p className="contact-page__card-desc">
                    Remember, ChatParser runs entirely in your browser. We do <strong>not</strong> have access to your parsed chat history unless you explicitly attach and email a sample file to us.
                  </p>
                </div>
              </div>

              {/* Right Column: Feedback Form */}
              <div className="contact-page__form-panel" data-reveal style={rise(120)}>
                <h3 className="contact-page__form-title">Send a Message</h3>
                <FeedbackForm />
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
