import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './Privacy.css';

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

const TOC_ITEMS = [
  { id: 'android', label: '1. Export on Android' },
  { id: 'iphone', label: '2. Export on iPhone (iOS)' },
  { id: 'media-vs-text', label: '3. ZIP vs TXT & Limits' },
  { id: 'crypt-backups', label: '4. Encrypted Backups (.crypt)' },
  { id: 'open-viewer', label: '5. View & Convert to PDF' },
];

export const GuideExportChat: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollReveal(rootRef, 'privacy-page--js');

  useSEO({
    title: 'How to Export WhatsApp Chat History (Android & iOS) | ChatParser',
    description:
      'Learn how to export any WhatsApp chat with or without media on Android and iPhone, understand .txt vs .zip files, and open your backup privately.',
    canonical: '/how-to-export-whatsapp-chat',
    article: {
      publishedTime: '2026-12-18T00:00:00Z',
      modifiedTime: '2026-12-20T00:00:00Z',
    },
    breadcrumbs: [
      { name: 'Home', item: 'https://chatparser.online/' },
      {
        name: 'How to Export WhatsApp Chat',
        item: 'https://chatparser.online/how-to-export-whatsapp-chat',
      },
    ],
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          headline: 'How to Export WhatsApp Chat History (Android & iOS)',
          description:
            'Learn how to export any WhatsApp chat with or without media on Android and iPhone, understand .txt vs .zip files, and open your backup privately.',
          image: 'https://chatparser.online/chatparser_preview.webp',
          datePublished: '2026-12-18T00:00:00Z',
          dateModified: '2026-12-20T00:00:00Z',
          inLanguage: 'en',
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': 'https://chatparser.online/how-to-export-whatsapp-chat',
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
          name: 'How to Export WhatsApp Chat History on Android and iOS',
          description:
            'Step-by-step instructions to export a WhatsApp conversation as a .zip or .txt file from Android or iPhone and read it locally in ChatParser.',
          step: [
            {
              '@type': 'HowToStep',
              position: 1,
              name: 'Open the WhatsApp chat you want to save',
              text: 'Launch WhatsApp and navigate to the individual or group conversation.',
            },
            {
              '@type': 'HowToStep',
              position: 2,
              name: 'Choose Export Chat (Include Media or Without Media)',
              text: 'On Android tap Menu > More > Export chat. On iPhone tap the chat name at the top > Export Chat.',
            },
            {
              '@type': 'HowToStep',
              position: 3,
              name: 'Open the exported .zip or .txt file in ChatParser',
              text: 'Save the export locally or share it directly to ChatParser to browse history, search messages, and export PDF.',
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
                Android &amp; iOS Walkthrough · Published{' '}
                <time dateTime="2026-12-18">Dec 18, 2026</time> · Updated{' '}
                <time dateTime="2026-12-20">Dec 20, 2026</time>
              </span>
              <h1 className="privacy-page__title privacy-page__rise" style={rise(60)}>
                How to Export WhatsApp Chat History
              </h1>
              <p className="privacy-page__lede privacy-page__rise" style={rise(120)}>
                Everything you need to export a WhatsApp conversation on Android or iPhone into a <code>.zip</code> or <code>.txt</code> file and read it safely offline.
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
              <section id="android" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">1. Export a Chat on Android</h2>
                <div className="privacy-page__card privacy-page__card--featured">
                  <ul className="privacy-page__list">
                    <li className="privacy-page__list-item">Open WhatsApp and tap the individual or group chat you want to save.</li>
                    <li className="privacy-page__list-item">Tap the three vertical dots (<strong>⋮</strong>) in the top-right corner, then select <strong>More</strong> → <strong>Export chat</strong>.</li>
                    <li className="privacy-page__list-item">Pick <strong>Include media</strong> (creates a <code>.zip</code> with photos, videos, voice notes, stickers, and documents) or <strong>Without media</strong> (creates a small <code>.txt</code> file).</li>
                    <li className="privacy-page__list-item">Save the file to Google Drive, your Downloads folder, or share it directly into the installed <strong>ChatParser</strong> PWA using Android&apos;s share sheet.</li>
                  </ul>
                </div>
              </section>

              <section id="iphone" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">2. Export a Chat on iPhone (iOS)</h2>
                <ul className="privacy-page__list">
                  <li className="privacy-page__list-item">Open WhatsApp and enter the chat you want to export.</li>
                  <li className="privacy-page__list-item">Tap the contact&apos;s name or group subject in the top header bar.</li>
                  <li className="privacy-page__list-item">Scroll to the bottom and tap <strong>Export Chat</strong>.</li>
                  <li className="privacy-page__list-item">Choose <strong>Attach Media</strong> (saves a <code>.zip</code> bundle) or <strong>Without Media</strong>, then tap <strong>Save to Files</strong>.</li>
                </ul>
              </section>

              <section id="media-vs-text" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">3. With Media (.zip) vs. Without Media (.txt) &amp; WhatsApp Limits</h2>
                <div className="privacy-page__subgrid">
                  <div className="privacy-page__card" data-reveal style={rise(0)}>
                    <h3 className="privacy-page__card-title">Without Media (.txt)</h3>
                    <p className="privacy-page__text">
                      Includes up to the <strong>40,000 most recent messages</strong> (WhatsApp&apos;s own export cap). Fast to generate and only a few megabytes.
                    </p>
                  </div>
                  <div className="privacy-page__card" data-reveal style={rise(90)}>
                    <h3 className="privacy-page__card-title">Include Media (.zip)</h3>
                    <p className="privacy-page__text">
                      Includes <code>_chat.txt</code> plus attached photos, voice notes, stickers, videos, and contacts — typically capped by WhatsApp at around <strong>10,000 recent messages</strong> with attachments.
                    </p>
                  </div>
                </div>
              </section>

              <section id="crypt-backups" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">4. Note on Encrypted Backups (.crypt14 / .crypt15)</h2>
                <p className="privacy-page__text">
                  Encrypted local database backups (such as <code>msgstore.db.crypt14</code> or <code>.crypt15</code> from Android&apos;s internal WhatsApp folder) require your phone&apos;s private encryption key and cannot be opened directly in any browser tool. Always use WhatsApp&apos;s <strong>Export Chat</strong> option inside the app to produce a readable <code>.txt</code> or <code>.zip</code> file.
                </p>
              </section>

              <section id="open-viewer" className="privacy-page__section" data-reveal>
                <h2 className="privacy-page__section-title">5. Browse, Search &amp; Export to PDF Privately</h2>
                <p className="privacy-page__text">
                  Once you have your <code>.txt</code> or <code>.zip</code> file, open the <Link to="/chat">ChatParser Viewer</Link> or drop it on our <Link to="/">homepage</Link>. Everything parses locally on your device — 0 KB is uploaded. Now save your exported chat as a clean A4 PDF with our{' '}
                  <Link to="/export-whatsapp-chat-to-pdf">step-by-step guide on how to export a WhatsApp chat to PDF</Link>, or review <Link to="/pricing">Free vs. Pro features</Link>.
                </p>
              </section>

              <aside className="guide-cta" aria-label="Open ChatParser Viewer" data-reveal>
                <p className="guide-cta__eyebrow">Ready to browse your backup?</p>
                <h2 className="guide-cta__title">Open your WhatsApp export in ChatParser</h2>
                <p className="guide-cta__desc">
                  Drop your <code>.txt</code> or <code>.zip</code> file directly in your browser to search messages, play media, and save A4 PDFs — 100% private with zero uploads.
                </p>
                <div className="guide-cta__actions">
                  <Link to="/chat" className="guide-cta__btn">
                    Open WhatsApp Chat Viewer <span aria-hidden="true">→</span>
                  </Link>
                  <Link to="/export-whatsapp-chat-to-pdf" className="guide-cta__secondary">
                    Next: How to export a WhatsApp chat to PDF <span aria-hidden="true">→</span>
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
