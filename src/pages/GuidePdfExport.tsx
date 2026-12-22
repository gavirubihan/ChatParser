import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { FREE_MESSAGE_LIMIT } from '../lib/license';
import './Privacy.css';

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

const TOC_ITEMS = [
  { id: 'overview', label: '1. Overview' },
  { id: 'step-export', label: '2. Export from WhatsApp' },
  { id: 'step-convert', label: '3. Convert to PDF Locally' },
  { id: 'customize', label: '4. Themes, Filters & Media' },
  { id: 'free-vs-pro', label: '5. Free Limit vs Pro' },
  { id: 'privacy', label: '6. Privacy & Performance' },
];

export const GuidePdfExport: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef, 'privacy-page--js');

  useSEO({
    title: 'How to Export WhatsApp Chat to PDF (Free & Private) | ChatParser',
    description:
      'Step-by-step guide to convert WhatsApp .txt or .zip chat exports into a clean A4 PDF locally in your browser. Zero uploads, themes, media, and filters.',
    canonical: '/export-whatsapp-chat-to-pdf',
    article: {
      publishedTime: '2026-12-18T00:00:00Z',
      modifiedTime: '2026-12-20T00:00:00Z',
    },
    breadcrumbs: [
      { name: 'Home', item: 'https://chatparser.online/' },
      {
        name: 'Export WhatsApp Chat to PDF',
        item: 'https://chatparser.online/export-whatsapp-chat-to-pdf',
      },
    ],
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          headline: 'How to Export a WhatsApp Chat to PDF (Free & Private)',
          description:
            'Step-by-step guide to convert WhatsApp .txt or .zip chat exports into a clean A4 PDF locally in your browser. Zero uploads, themes, media, and filters.',
          image: 'https://chatparser.online/chatparser_preview.webp',
          datePublished: '2026-12-18T00:00:00Z',
          dateModified: '2026-12-20T00:00:00Z',
          inLanguage: 'en',
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': 'https://chatparser.online/export-whatsapp-chat-to-pdf',
          },
          author: {
            '@type': 'Organization',
            name: 'ChatParser',
            url: 'https://chatparser.online/',
          },
          publisher: {
            '@type': 'Organization',
            name: 'Neovise',
            url: 'https://neovise.me',
            logo: {
              '@type': 'ImageObject',
              url: 'https://chatparser.online/chatparser.svg',
            },
          },
        },
        {
          '@type': 'HowTo',
          name: 'How to Export a WhatsApp Chat to PDF',
          description:
            'Convert an exported WhatsApp .txt or .zip chat archive into a print-ready A4 PDF directly in your browser without uploading files.',
          step: [
            {
              '@type': 'HowToStep',
              position: 1,
              name: 'Export your chat from WhatsApp',
              text: 'Open the conversation in WhatsApp on Android or iPhone, choose Export Chat, and select Include Media (.zip) or Without Media (.txt).',
            },
            {
              '@type': 'HowToStep',
              position: 2,
              name: 'Open the backup in ChatParser',
              text: 'Drop your .zip or .txt export into ChatParser. Messages and attachments parse locally inside browser memory with zero server uploads.',
            },
            {
              '@type': 'HowToStep',
              position: 3,
              name: 'Customize filters, theme, and export A4 PDF',
              text: 'Click the Export PDF button, pick Classic, Dark, or Eco-Print layout, optionally filter by date range or participant, preview page 1 live, and save your PDF.',
            },
          ],
        },
      ],
    },
  });

  return (
    <div className="privacy-page" ref={rootRef}>
      <NavBar />

      <main className="privacy-page__main">
        <article>
        <header className="privacy-page__hero">
          <div className="privacy-page__wrap">
            <div className="privacy-page__hero-inner">
              <span className="privacy-page__last-updated privacy-page__rise" style={rise(0)}>
                Step-by-Step Guide · Published{' '}
                <time dateTime="2026-12-18">Dec 18, 2026</time> · Updated{' '}
                <time dateTime="2026-12-20">Dec 20, 2026</time>
              </span>
              <h1 className="privacy-page__title privacy-page__rise" style={rise(60)}>
                How to Export a WhatsApp Chat to PDF
              </h1>
              <p className="privacy-page__lede privacy-page__rise" style={rise(120)}>
                Turn raw WhatsApp <code>.txt</code> or <code>.zip</code> exports into a formatted, searchable A4 PDF directly in your browser — with photos, stickers, personal notes, and zero cloud uploads.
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
              <Link to="/chat" className="privacy-page__cookie-btn" style={{ textAlign: 'center', textDecoration: 'none' }}>
                Open Chat Viewer
              </Link>
            </aside>

            <div className="privacy-page__body">
              <section id="overview" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">1. Why Convert WhatsApp Exports to PDF?</h2>
                <div className="privacy-page__card privacy-page__card--featured">
                  <p className="privacy-page__text">
                    WhatsApp&apos;s built-in <strong>Export Chat</strong> feature only saves a plain <code>_chat.txt</code> log plus loose media files inside a ZIP archive. It is hard to read, cannot be printed cleanly, and loses message bubbles, timestamps, and inline photos.
                  </p>
                  <p className="privacy-page__text">
                    ChatParser rebuilds the conversation into a single A4 PDF in your browser — ideal for court or legal documentation, project handovers, travel archives, or family keepsakes — without ever sending your private messages to a server.
                  </p>
                </div>
              </section>

              <section id="step-export" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">2. Export Your Chat from WhatsApp</h2>
                <ul className="privacy-page__list">
                  <li className="privacy-page__list-item">
                    <strong>Android:</strong> Open the chat → tap the three-dot menu (⋮) → <strong>More</strong> → <strong>Export chat</strong> → choose <strong>Include media</strong> (<code>.zip</code>) or <strong>Without media</strong> (<code>.txt</code>).
                  </li>
                  <li className="privacy-page__list-item">
                    <strong>iPhone (iOS):</strong> Open the chat → tap the contact or group name at the top → scroll down and tap <strong>Export Chat</strong> → choose <strong>Attach Media</strong> or <strong>Without Media</strong> → save to Files.
                  </li>
                </ul>
                <p className="privacy-page__text">
                  Need screenshots or platform-specific tips? Read our detailed guide on{' '}
                  <Link to="/how-to-export-whatsapp-chat">how to export a WhatsApp chat on Android and iPhone</Link>.
                </p>
              </section>

              <section id="step-convert" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">3. Convert Your Export to PDF in ChatParser</h2>
                <ul className="privacy-page__list">
                  <li className="privacy-page__list-item">
                    Open the <Link to="/chat">ChatParser Viewer</Link> (or drop your file on the <Link to="/">homepage upload area</Link>).
                  </li>
                  <li className="privacy-page__list-item">
                    Drag and drop your <code>.zip</code> or <code>.txt</code> archive. ChatParser automatically detects Android and iOS formats across English, Spanish, Arabic, Urdu, and Brazilian Portuguese.
                  </li>
                  <li className="privacy-page__list-item">
                    Click the <strong>Export PDF</strong> button in the header (or inside the mobile <strong>⋮</strong> menu), review the live Page 1 preview, and click <strong>Generate PDF</strong>.
                  </li>
                </ul>
              </section>

              <section id="customize" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">4. Themes, Filters &amp; Media Options</h2>
                <div className="privacy-page__subgrid">
                  <div className="privacy-page__card" data-reveal style={rise(0)}>
                    <h3 className="privacy-page__card-title">Three A4 Print Themes</h3>
                    <p className="privacy-page__text">
                      Pick <strong>Classic</strong> (light WhatsApp bubbles), <strong>Dark</strong> (low-glare night reading), or <strong>Eco-Print</strong> (high-contrast monochrome that saves printer ink).
                    </p>
                  </div>
                  <div className="privacy-page__card" data-reveal style={rise(90)}>
                    <h3 className="privacy-page__card-title">Precise Filtering &amp; Notes</h3>
                    <p className="privacy-page__text">
                      Export the whole chat, the <strong>last 7 or 30 days</strong>, a custom date window, a single participant, or manually selected messages — with optional photos, stickers, and personal annotations.
                    </p>
                  </div>
                </div>
              </section>

              <section id="free-vs-pro" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">5. Unlimited Viewing vs. 1,000-Message Free PDF Limit</h2>
                <ul className="privacy-page__list">
                  <li className="privacy-page__list-item">
                    <strong>Free forever:</strong> Viewing, searching, and reading chats of <strong>any message count</strong> is always free. Saving PDFs up to <strong>{FREE_MESSAGE_LIMIT.toLocaleString()} messages</strong> is also free with no watermark — and on larger chats, you can save the <strong>Last {FREE_MESSAGE_LIMIT.toLocaleString()} messages</strong> or filter down to a specific date range for free.
                  </li>
                  <li className="privacy-page__list-item">
                    <strong>ChatParser Pro ($1.49 for 1 month or $14.99 for 1 year, one-time):</strong> Required only to save PDFs containing more than <strong>{FREE_MESSAGE_LIMIT.toLocaleString()} messages</strong> (tens of thousands of messages in one file), plus the Chat Info media gallery and ad-free viewing. Compare plans on <Link to="/pricing">Pricing</Link>.
                  </li>
                </ul>
              </section>

              <section id="privacy" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">6. Built for Multi-Year Chats &amp; Complete Privacy</h2>
                <p className="privacy-page__text">
                  Unlike server-side converters that upload your private conversations to remote storage, ChatParser uses a streaming page-by-page PDF engine inside your browser. Decoded images are released as each page finishes, and desktop Chromium browsers can stream the PDF straight to your disk without holding the entire file in memory.
                </p>
                <p className="privacy-page__text">
                  Read our <Link to="/privacy">Privacy Policy</Link> or <Link to="/chat">open a chat export now</Link>.
                </p>
              </section>

              <aside className="guide-cta" aria-label="Open ChatParser Viewer" data-reveal>
                <p className="guide-cta__eyebrow">Free unlimited viewing · PDFs up to 1,000 messages free</p>
                <h2 className="guide-cta__title">Convert your WhatsApp chat to PDF now</h2>
                <p className="guide-cta__desc">
                  Preview Page 1 live, pick Classic, Dark, or Eco-Print themes, and generate your PDF locally on your device — 0 KB uploaded.
                </p>
                <div className="guide-cta__actions">
                  <Link to="/chat" className="guide-cta__btn">
                    Open WhatsApp Chat Viewer <span aria-hidden="true">→</span>
                  </Link>
                  <Link to="/how-to-export-whatsapp-chat" className="guide-cta__secondary">
                    Need the export first? How to export a WhatsApp chat <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </aside>
            </div>
          </div>
        </div>
        </article>
      </main>

      <Footer />
    </div>
  );
};
