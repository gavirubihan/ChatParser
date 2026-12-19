import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadZone } from '../components/UploadZone';
import { NavBar } from '../components/NavBar';
import type { ProcessResult } from '../lib/zipHandler';
import { createSampleChat } from '../lib/sampleData';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import './Landing.css';

const ICON_PATHS: Record<string, string[]> = {
  chat: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
  search: ['M21 21l-4.35-4.35', 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z'],
  users: ['M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M23 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  db: ['M12 8c4.97 0 9-1.34 9-3s-4.03-3-9-3-9 1.34-9 3 4.03 3 9 3z', 'M21 12c0 1.66-4 3-9 3s-9-1.34-9-3', 'M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5'],
  sun: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M12 1v3M12 20v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M1 12h3M20 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12'],
  share: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M17 8l-5-5-5 5', 'M12 3v12'],
  pdf: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13h8M8 17h5'],
  globe: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M2 12h20', 'M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z'],
  lock: ['M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M7 11V7a5 5 0 0 1 10 0v4'],
  bolt: ['M13 2L3 14h9l-1 8 10-12h-9l1-8z'],
};

const Icon: React.FC<{ name: string; size?: number }> = ({ name, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICON_PATHS[name].map((d, i) => <path key={i} d={d} />)}
  </svg>
);

const CORE_CAPABILITIES = [
  {
    icon: 'chat',
    title: 'All Message Types',
    desc: 'Text, images, videos, audio, stickers, GIFs, documents, contacts, and locations — all rendered cleanly.',
  },
  {
    icon: 'search',
    title: 'Smart Search',
    desc: 'Search by keyword, filter by date, or instantly isolate media types like Images, Voice, and Documents.',
  },
  {
    icon: 'users',
    title: 'Group Chat Support',
    desc: 'Supports both private and group chats. Distinct sender names and avatars for every participant.',
  },
  {
    icon: 'db',
    title: 'Persistent Storage',
    desc: 'Uploaded chats are saved locally in your browser. Access them any time without re-uploading.',
  },
  {
    icon: 'sun',
    title: 'Dark & Light Mode',
    desc: 'Fully themed dark and light modes that respect your system preference. Switch instantly.',
  },
  {
    icon: 'share',
    title: 'PWA Direct Share',
    desc: 'Install the app and share your .zip or .txt chat exports directly from your system share menu (Android & Windows).',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Export from WhatsApp',
    desc: 'Open any chat → Menu → More → Export Chat. Choose "Include media" for a ZIP file or "Without media" for a text file.',
  },
  {
    step: '02',
    title: 'Upload here',
    desc: 'Drag & drop your .txt or .zip file onto the upload area, or click to browse. Supports Android & iOS exports.',
  },
  {
    step: '03',
    title: 'Browse, Search & Export PDF',
    desc: 'Your chat is instantly rendered with all messages, media, and timestamps. Search any moment or export the entire chat to a clean PDF.',
  },
];

const FAQS = [
  {
    q: "Can I convert or export a WhatsApp chat to PDF?",
    a: "Yes! ChatParser includes a built-in, 100% private WhatsApp to PDF converter. Viewing and searching chats of any size is always free, and saving up to 1,000 messages (or the last 1,000 messages / a filtered date range) to PDF is free too. Saving a PDF with more than 1,000 messages needs a ChatParser Pro one-time pass ($1.49 for 1 month or $14.99 for 1 year). You can export an entire chat into a single A4 PDF at once — without splitting into parts — or filter by date range, participant, or selected messages. Choose from Classic, Dark, or Eco-Print themes, include photos, stickers, and personal notes, and preview page 1 live before exporting."
  },
  {
    q: "Can it export very large WhatsApp chats to PDF without crashing?",
    a: "Yes. ChatParser uses a streaming, page-by-page PDF engine designed for low RAM usage. Instead of loading every message and image into memory at once, it renders one page at a time, releases decoded images immediately, and streams pages directly to disk on supported desktop browsers (or via memory-efficient Blob storage on mobile) with live progress and cancel support. Viewing any chat size is always free; saving PDFs with more than 1,000 messages requires a ChatParser Pro pass."
  },
  {
    q: "Is my WhatsApp chat data safe?",
    a: "Yes, your data is 100% private and secure. All parsing and viewing happens locally inside your browser. Absolutely zero data is uploaded to any cloud or external servers. Unlocking Pro only sends your license key to the payment provider for validation; your chat content is never sent anywhere."
  },
  {
    q: "Can I view both Android and iOS exports?",
    a: "Yes! ChatParser is fully compatible with chat exports from both Android and iOS across multiple languages (English, Spanish, Arabic, Urdu, Portuguese). We support both plain .txt files and media .zip archives."
  },
  {
    q: "Which languages and system locales are supported?",
    a: "ChatParser natively supports WhatsApp chat exports in English, Spanish (Español), Arabic (العربية), Urdu (اردو), and Portuguese (Português do Brasil) across both Android and iOS devices. This includes automatic recognition of localized date/time patterns, 12h/24h clocks, Arabic-Indic numerals (٠-٩ and ۰-۹), right-to-left (RTL) directional marks, and translated system notices."
  },
  {
    q: "Are images, videos, and voice notes supported?",
    a: "Absolutely! If you choose 'Attach Media' when exporting your WhatsApp chat (generating a ZIP file), the viewer will seamlessly render your photos, videos, audio, and documents directly in the chat timeline."
  },
  {
    q: "Is this tool free and open source?",
    a: "Viewing, searching, and reading WhatsApp chats of any message count is 100% free, and saving up to 1,000 messages to PDF is free too. Saving a PDF with more than 1,000 messages requires a ChatParser Pro one-time pass ($1.49 for 1 month or $14.99 for 1 year, processed by Polar with no auto-renewal). The source code is on GitHub under its repository license."
  },
  {
    q: "Can I bookmark messages or add notes?",
    a: "Yes! You can bookmark important messages, attach private notes to any message, group them into organized collections, multi-select in bulk, and curate your chat view with instant undo. Everything is stored locally in your browser."
  },
  {
    q: "How do I export a WhatsApp chat history?",
    a: "Open WhatsApp, go to the chat you want to export, tap the 'More' menu (three dots or name), choose 'Export Chat', and select 'Include Media' to generate a ZIP file that you can upload here."
  },
  {
    q: "Does ChatParser work offline?",
    a: "Yes! Once the app is loaded, you can disconnect from the internet. All chat parsing and media rendering happen locally on your computer. Your privacy is guaranteed. Unlocking Pro needs one online check; after that it keeps working offline, and re-checks about once a week when you're online."
  },
  {
    q: "Is there a limit on the message count?",
    a: "No — there is no message limit for viewing, searching, or browsing chats. ChatParser uses high-performance virtualization so whether your chat has 100 messages or 100,000+, it loads smoothly for free. Only saving a PDF with more than 1,000 messages requires a ChatParser Pro pass (and you can still save up to 1,000 messages or the last 1,000 messages to PDF for free)."
  },
  {
    q: "Why was ChatParser created?",
    a: "WhatsApp allows you to export your chat history into raw text or ZIP files, but it doesn't provide a built-in way to actually read or search those exports. We created ChatParser to provide a beautiful, intuitive, and private way to relive your memories without needing a server."
  }
];

type StageView = 'chat' | 'pdf';
type PdfPreviewTheme = 'classic' | 'dark' | 'eco';

interface ParseLine {
  stamp: string;
  who: string;
  side: 'in' | 'out';
  kind: 'text' | 'photo' | 'voice';
  text?: string;
  file?: string;
  time: string;
}

const PARSE_LINES: ParseLine[] = [
  { stamp: '20/03/2024, 10:23 am', who: 'Amara', side: 'in', kind: 'text', text: 'Hey! Did you see the photos from the coast trip?', time: '10:23 am' },
  { stamp: '20/03/2024, 10:25 am', who: 'Jake', side: 'out', kind: 'text', text: 'Yes, they came out crisp. Sending the raw folder too.', time: '10:25 am' },
  { stamp: '20/03/2024, 10:26 am', who: 'Amara', side: 'in', kind: 'photo', file: 'IMG-20240320-WA0014.jpg', time: '10:26 am' },
  { stamp: '20/03/2024, 10:28 am', who: 'Jake', side: 'out', kind: 'voice', file: 'PTT-20240320-WA0015.opus', time: '10:28 am' },
  { stamp: '20/03/2024, 10:31 am', who: 'Amara', side: 'in', kind: 'text', text: 'Saved everything to our trip archive.', time: '10:31 am' },
];

const WAVE_HEIGHTS = [6, 12, 16, 8, 14, 10, 16, 6, 12, 8, 14, 6, 10, 4, 8, 12, 6, 14, 8, 10];

const rise = (ms: number) => ({ '--d': `${ms}ms` } as React.CSSProperties);

export const Landing: React.FC = () => {
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const uploadRef = useRef<HTMLDivElement>(null);
  const howRef = useRef<HTMLDivElement>(null);
  const [isGeneratingDemo, setIsGeneratingDemo] = useState(false);
  const [stageView, setStageView] = useState<StageView>('chat');
  const [pdfTheme, setPdfTheme] = useState<PdfPreviewTheme>('classic');
  const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [parseStep, setParseStep] = useState(prefersReducedMotion ? PARSE_LINES.length : 2);
  const [isStagePaused, setIsStagePaused] = useState(false);
  const [openFaqs, setOpenFaqs] = useState<Set<number>>(() => new Set());
  const toggleFaq = (index: number) => {
    setOpenFaqs((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  useSEO({
    title: 'WhatsApp Chat Viewer & PDF Export – Free | ChatParser',
    description: 'Free, private WhatsApp chat viewer. Open .txt or .zip exports, search messages, and export chats to PDF in your browser. Nothing uploaded.',
    canonical: '/',
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': ['WebApplication', 'SoftwareApplication'],
          name: 'ChatParser',
          url: 'https://chatparser.online/',
          description:
            'Free, private WhatsApp chat viewer and PDF exporter. Open and search .txt or .zip backups of any size free, and save up to 1,000 messages to PDF free locally in your browser.',
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'Any',
          browserRequirements: 'Requires JavaScript',
          featureList:
            'View unlimited WhatsApp chat messages free, Upload .txt and .zip files, Free PDF export up to 1,000 messages, Pro full-chat PDF export over 1,000 messages, Streaming low-RAM PDF generation, Classic/Dark/Eco-Print PDF themes, Filter by date range or participant, Private browser-only processing, No server uploads',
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
              description: '1-month one-time pass unlocking unlimited PDF exports, media gallery, and ad-free viewing.',
            },
            {
              '@type': 'Offer',
              name: 'ChatParser Pro (1-Year Pass)',
              price: '14.99',
              priceCurrency: 'USD',
              description: '1-year one-time pass unlocking unlimited PDF exports, media gallery, and ad-free viewing.',
            },
          ],
          author: {
            '@type': 'Organization',
            name: 'Neovise',
            url: 'https://neovise.me',
          },
        },
        {
          '@type': 'FAQPage',
          mainEntity: FAQS.map((faq) => ({
            '@type': 'Question',
            name: faq.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.a,
            },
          })),
        },
      ],
    },
  });

  // Live "parsing" loop: raw lines convert into chat messages one by one.
  useEffect(() => {
    const total = PARSE_LINES.length;
    if (prefersReducedMotion || isStagePaused) return;
    const id = window.setInterval(() => {
      setParseStep((s) => (s >= total + 2 ? 1 : s + 1));
    }, 1250);
    return () => window.clearInterval(id);
  }, [isStagePaused, prefersReducedMotion]);

  // Scroll reveal. Content is always in the DOM (SEO-safe); the hidden state
  // only applies once JS adds `landing--js`, and never with reduced motion.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    root.classList.add('landing--js');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [prefersReducedMotion]);

  const handleUploadSuccess = (result: ProcessResult) => {
    navigate(`/chat/${result.sessionId}`);
  };

  const handleTryDemo = async () => {
    setIsGeneratingDemo(true);
    try {
      const sessionId = await createSampleChat();
      setTimeout(() => {
        navigate(`/chat/${sessionId}`);
      }, 500);
    } catch (error) {
      console.error('Failed to create demo chat', error);
      alert('Failed to generate demo chat. Please try again.');
    } finally {
      setIsGeneratingDemo(false);
    }
  };

  const scrollToUpload = () => {
    uploadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const scrollToHow = () => {
    howRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const visibleCount = Math.min(parseStep, PARSE_LINES.length);
  const isDone = parseStep >= PARSE_LINES.length;

  return (
    <div className="landing" ref={rootRef}>
      <NavBar />

      <main>
        {/* ===== HERO ===== */}
        <section className="landing__hero" aria-labelledby="hero-title">
          <div className="landing__wrap landing__hero-inner">
            <div className="landing__hero-copy">
              <p className="landing__pill landing__rise" style={rise(0)}>
                <span>Local browser engine</span>
                <span className="landing__pill-sep" aria-hidden="true">/</span>
                <span>Zero server uploads</span>
                <span className="landing__pill-sep" aria-hidden="true">/</span>
                <span>Open source</span>
              </p>

              <h1 id="hero-title" className="landing__hero-title landing__rise" style={rise(70)}>
                Secure <span className="landing__hero-accent">WhatsApp Chat Export Viewer</span>
                <span className="landing__hero-kicker">Fast, Free &amp; Private</span>
              </h1>

              <p className="landing__hero-subtitle landing__rise" style={rise(140)}>
                A <strong>private WhatsApp chat viewer online</strong>. Open your exported <code>.txt</code> or <code>.zip</code> chats,
                search every message, and <strong>export them to PDF</strong> — all in your browser, with nothing uploaded.
              </p>

              <div className="landing__hero-actions landing__rise" style={rise(210)}>
                <button className="landing__btn landing__btn--primary" onClick={scrollToUpload} id="hero-upload-btn">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  Upload Chat Now
                </button>
                <button className="landing__btn landing__btn--ghost" onClick={handleTryDemo} disabled={isGeneratingDemo}>
                  <span className="landing__play-ring" aria-hidden="true">
                    {isGeneratingDemo ? (
                      <span className="landing__loader" />
                    ) : (
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3" /></svg>
                    )}
                  </span>
                  {isGeneratingDemo ? 'Generating Demo…' : 'Try Sample Chat'}
                </button>
              </div>

              <ul className="landing__proof landing__rise" style={rise(280)}>
                <li><strong>On-device only:</strong> data never leaves your browser</li>
                <li>
                  <a href="https://github.com/gavirubihan/ChatParser" target="_blank" rel="noopener noreferrer">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 2C6.477 2 2 6.477 2 12c0 4.419 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.463-1.11-1.463-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.92.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.161 22 16.416 22 12c0-5.523-4.477-10-10-10z" />
                    </svg>
                    <strong>100% Open Source</strong> on GitHub ↗
                  </a>
                </li>
                <li>
                  <button type="button" onClick={scrollToHow}>How it works ↓</button>
                </li>
              </ul>
            </div>

            {/* Product preview: the raw export fills a chat window as it is parsed */}
            <div
              className="landing__hero-visual landing__rise"
              style={rise(160)}
              onMouseEnter={() => setIsStagePaused(true)}
              onMouseLeave={() => setIsStagePaused(false)}
            >
              <span className="landing__blob" aria-hidden="true" />
              <div className="landing__float landing__float--top" aria-hidden="true">
                <span className="landing__float-ico"><Icon name="bolt" /></span>
                <span><strong>Zero server uploads</strong><small>Everything stays on your device</small></span>
                <b>0 KB</b>
              </div>

              <div className="landing__tilt">
                <div className="landing__window" aria-label="Interactive ChatParser preview">
                  <div className="landing__window-head">
                    <div className="landing__window-avatar">AJ</div>
                    <div className="landing__window-who">
                      <strong>Amara &amp; Jake</strong>
                      <span>2 participants · 1,247 messages</span>
                    </div>
                    <div className="landing__seg" role="tablist" aria-label="Preview modes">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={stageView === 'chat'}
                        className={`landing__seg-btn ${stageView === 'chat' ? 'is-active' : ''}`}
                        onClick={() => setStageView('chat')}
                      >
                        Chat
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={stageView === 'pdf'}
                        className={`landing__seg-btn ${stageView === 'pdf' ? 'is-active' : ''}`}
                        onClick={() => setStageView('pdf')}
                      >
                        PDF
                      </button>
                    </div>
                  </div>

                  {stageView === 'chat' && (
                    <div className="landing__chat-body">
                      <div className="landing__chat-date">20 Mar 2024</div>
                      {PARSE_LINES.slice(0, visibleCount).map((m, idx) => (
                        <div key={m.stamp} className={`landing__msg landing__msg--${m.side}`}>
                          {m.kind === 'text' && (
                            <div className="landing__bubble">
                              {idx === 0 ? (
                                <>Hey! Did you see the <mark>photos</mark> from the coast trip?</>
                              ) : (
                                m.text
                              )}
                              <span className="landing__bubble-time">
                                {m.time}
                                {m.side === 'out' && <span className="landing__ticks" aria-hidden="true">✓✓</span>}
                              </span>
                            </div>
                          )}
                          {m.kind === 'photo' && (
                            <div className="landing__bubble landing__bubble--media">
                              <div className="landing__photo" aria-hidden="true">
                                <svg viewBox="0 0 240 90" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
                                  <rect width="240" height="90" className="landing__ph-sky" />
                                  <circle cx="188" cy="24" r="11" className="landing__ph-sun" />
                                  <path d="M0 72L62 30L112 60L158 36L240 76V90H0V72Z" className="landing__ph-far" />
                                  <path d="M0 80L88 46L144 72L196 52L240 74V90H0V80Z" className="landing__ph-near" />
                                </svg>
                              </div>
                              <div className="landing__media-foot">
                                <span>{m.file}</span>
                                <span className="landing__bubble-time">{m.time}</span>
                              </div>
                            </div>
                          )}
                          {m.kind === 'voice' && (
                            <div className="landing__bubble landing__bubble--voice">
                              <span className="landing__play" aria-hidden="true">▶</span>
                              <span className="landing__wave" aria-hidden="true">
                                {WAVE_HEIGHTS.map((h, i) => (
                                  <i key={i} style={{ height: `${h}px` }} />
                                ))}
                              </span>
                              <span className="landing__bubble-time">0:14</span>
                            </div>
                          )}
                        </div>
                      ))}
                      {visibleCount < PARSE_LINES.length && (
                        <div className="landing__typing" aria-hidden="true">
                          <i /><i /><i />
                        </div>
                      )}
                    </div>
                  )}

                  {stageView === 'pdf' && (
                    <div className="landing__pdf">
                      <div className="landing__pdf-controls">
                        <span>A4 Print Theme</span>
                        <div className="landing__pdf-pills">
                          {(['classic', 'dark', 'eco'] as PdfPreviewTheme[]).map((theme) => (
                            <button
                              key={theme}
                              type="button"
                              className={`landing__pdf-pill ${pdfTheme === theme ? 'is-active' : ''}`}
                              onClick={() => setPdfTheme(theme)}
                            >
                              {theme === 'eco' ? 'Eco-Print' : theme.charAt(0).toUpperCase() + theme.slice(1)}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className={`landing__a4 landing__a4--${pdfTheme}`}>
                        <div className="landing__a4-head">
                          <strong>Amara &amp; Jake</strong>
                          <span>Page 1 of 42 · A4</span>
                        </div>
                        <div className="landing__a4-row landing__a4-row--in">
                          <span>Amara · 10:23 am</span>
                          <p>Hey! Did you see the photos from the coast trip?</p>
                        </div>
                        <div className="landing__a4-row landing__a4-row--out">
                          <span>Jake · 10:25 am</span>
                          <p>Yes, they came out crisp. Sending the raw folder too.</p>
                        </div>
                        <div className="landing__a4-row landing__a4-row--in">
                          <span>Amara · 10:26 am</span>
                          <p>[Photo] IMG-20240320-WA0014.jpg</p>
                        </div>
                        <div className="landing__a4-foot">
                          <span>Streaming low-RAM PDF · Single file</span>
                          <span>chatparser.online</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="landing__window-foot">
                    <span className="landing__progress" aria-hidden="true">
                      <span style={{ width: `${(visibleCount / PARSE_LINES.length) * 100}%` }} />
                    </span>
                    <span className="landing__window-status">
                      {isDone ? 'Parsed 5/5 lines' : `Parsing line ${Math.max(visibleCount, 1)}/${PARSE_LINES.length}`}
                      <span className="landing__window-ok">0 KB uploaded</span>
                    </span>
                  </div>
                </div>

              </div>

              <div className="landing__rawcard" aria-hidden="true">
                <div className="landing__rawcard-head">
                  <span className="landing__rawcard-ext">TXT</span>
                  <span>_chat.txt</span>
                  <span className="landing__rawcard-meta">UTF-8 · en-US</span>
                </div>
                <pre className="landing__raw">
                  {PARSE_LINES.map((l, i) => (
                    <span
                      key={l.stamp}
                      className={`landing__raw-line ${i < visibleCount ? 'is-parsed' : ''} ${i === visibleCount - 1 && !isDone ? 'is-current' : ''}`}
                    >
                      <span className="landing__raw-ts">{l.stamp.slice(11)} </span>
                      <span className="landing__raw-who">{l.who}:</span>{' '}
                      {l.kind === 'text' ? l.text : <span className="landing__raw-file">{l.file}</span>}
                      {'\n'}
                    </span>
                  ))}
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* ===== FACTS STRIP ===== */}
        <section className="landing__strip" aria-label="Key facts">
          <div className="landing__wrap" data-reveal>
            <p className="landing__strip-title">Private by design, built for big archives</p>
            <ul className="landing__strip-list">
              <li><b>0 KB</b> uploaded</li>
              <li><b>100,000+</b> messages, no lag</li>
              <li><b>5</b> system languages + RTL</li>
              <li><b>1</b> single-file A4 PDF</li>
              <li><b>.txt</b> + <b>.zip</b> exports</li>
            </ul>
          </div>
        </section>

        {/* ===== FEATURES ===== */}
        <section className="landing__section landing__features" aria-labelledby="features-title">
          <div className="landing__wrap">
            <div className="landing__split">
              <div className="landing__split-copy" data-reveal>
                <span className="landing__pill">Why choose ChatParser?</span>
                <h2 id="features-title" className="landing__title">Everything You Need</h2>
                <p className="landing__lede">
                  A complete WhatsApp chat viewer with all the features that matter — built for large archives, multi-language exports, and private PDF generation.
                </p>
                <ul className="landing__minis">
                  <li>
                    <span className="landing__ico landing__ico--t0"><Icon name="pdf" /></span>
                    <strong>PDF export</strong>
                    <span>One A4 file, three themes</span>
                  </li>
                  <li>
                    <span className="landing__ico landing__ico--t1"><Icon name="globe" /></span>
                    <strong>Locales</strong>
                    <span>5 languages + RTL</span>
                  </li>
                  <li>
                    <span className="landing__ico landing__ico--t2"><Icon name="lock" /></span>
                    <strong>Private</strong>
                    <span>0 KB uploaded</span>
                  </li>
                </ul>
              </div>

              <div className="landing__showcase" data-reveal style={rise(100)} aria-hidden="true">
                <span className="landing__blob landing__blob--alt" />
                <div className="landing__showcase-card">
                  <div className="landing__showcase-head">Export preview</div>
                  <div className="landing__sheets">
                    <div className="landing__sheet landing__sheet--classic"><i /><i /><i /><em>Classic A4</em></div>
                    <div className="landing__sheet landing__sheet--dark"><i /><i /><i /><em>Dark Mode</em></div>
                    <div className="landing__sheet landing__sheet--eco"><i /><i /><i /><em>Eco-Print</em></div>
                  </div>
                  <div className="landing__stats">
                    <div><b>0 KB</b><span>Uploaded</span></div>
                    <div><b>100,000+</b><span>Messages</span></div>
                    <div><b>1</b><span>A4 PDF</span></div>
                  </div>
                </div>
                <div className="landing__float landing__float--badge">
                  <span className="landing__float-ico"><Icon name="lock" /></span>
                  <span><strong>100% Private</strong><small>Offline ready</small></span>
                </div>
              </div>
            </div>

            <div className="landing__bento">
              <article className="landing__cell landing__cell--a" data-reveal>
                <div className="landing__cell-copy">
                  <span className="landing__label">Streaming Engine</span>
                  <h3 className="landing__cell-title">Export Entire Chat to PDF</h3>
                  <p className="landing__cell-desc">
                    Convert your complete WhatsApp chat into a single A4 PDF in one go — no splitting into parts. Powered by a streaming, low-RAM engine with Classic, Dark, and Eco-Print themes, custom date/participant filters, media, notes, and live preview.
                  </p>
                </div>
                <div className="landing__sheets" aria-hidden="true">
                  <div className="landing__sheet landing__sheet--classic"><i /><i /><i /><em>Classic A4</em></div>
                  <div className="landing__sheet landing__sheet--dark"><i /><i /><i /><em>Dark Mode</em></div>
                  <div className="landing__sheet landing__sheet--eco"><i /><i /><i /><em>Eco-Print</em></div>
                </div>
              </article>

              <article className="landing__cell landing__cell--b" data-reveal style={rise(80)}>
                <div className="landing__cell-copy">
                  <span className="landing__label">Auto-Detect</span>
                  <h3 className="landing__cell-title">Multi-Language &amp; Locales</h3>
                  <p className="landing__cell-desc">
                    Seamless compatibility with exports in English, Spanish (Español), Arabic (العربية), Urdu (اردو), and Portuguese (Português). Automatically detects localized timestamps, native numerals, and RTL formatting.
                  </p>
                </div>
                <div className="landing__locales" aria-hidden="true">
                  <span>English</span>
                  <span>Español</span>
                  <span className="is-lg" dir="rtl">العربية</span>
                  <span className="is-lg" dir="rtl">اردو</span>
                  <span>Português</span>
                  <span className="is-tag">RTL</span>
                </div>
              </article>

              <article className="landing__cell landing__cell--c" data-reveal>
                <div className="landing__cell-copy">
                  <span className="landing__label">Curate</span>
                  <h3 className="landing__cell-title">Bookmarks, Notes &amp; Groups</h3>
                  <p className="landing__cell-desc">
                    Bookmark important messages, attach private notes, group them into collections, multi-select in bulk, and curate your chat view.
                  </p>
                </div>
                <div className="landing__notes" aria-hidden="true">
                  <div className="landing__note-msg">Flight confirmation attached — PNR in the PDF.</div>
                  <div className="landing__note-card">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                    </svg>
                    <span><b>Trip Archive</b> · “Include invoice &amp; flight confirmation in final PDF”</span>
                  </div>
                </div>
              </article>

              <article className="landing__cell landing__cell--d" data-reveal style={rise(80)}>
                <div className="landing__cell-copy">
                  <span className="landing__label">Zero Servers</span>
                  <h3 className="landing__cell-title">100% Private</h3>
                  <p className="landing__cell-desc">
                    All processing happens in your browser. Nothing is uploaded to any server. Your chats stay on your device.
                  </p>
                </div>
                <dl className="landing__readout" aria-hidden="true">
                  <div><dt>Upload</dt><dd>0 KB</dd></div>
                  <div><dt>Storage</dt><dd>IndexedDB</dd></div>
                  <div><dt>Network</dt><dd>Offline Ready</dd></div>
                </dl>
              </article>
            </div>

            <ul className="landing__core" role="list">
              {CORE_CAPABILITIES.map((f, i) => (
                <li key={f.title} className="landing__core-item" data-reveal style={rise((i % 3) * 70)}>
                  <span className={`landing__ico landing__ico--t${i % 3}`}><Icon name={f.icon} /></span>
                  <h3 className="landing__core-title">{f.title}</h3>
                  <p className="landing__core-desc">{f.desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ===== HOW IT WORKS ===== */}
        <section className="landing__section landing__how" aria-labelledby="how-title" ref={howRef}>
          <div className="landing__wrap">
            <div className="landing__head" data-reveal>
              <span className="landing__pill">Simple by design</span>
              <h2 id="how-title" className="landing__title">How to Read a WhatsApp Exported Chat in 3 Steps</h2>
              <p className="landing__lede">
                From raw WhatsApp backup to a searchable timeline or A4 PDF in under a minute.
              </p>
            </div>
            <ol className="landing__steps">
              {HOW_IT_WORKS.map((step, i) => (
                <li key={step.step} className="landing__step" data-reveal style={rise(i * 90)}>
                  <span className="landing__step-num">{step.step}</span>
                  <h3 className="landing__step-title">{step.title}</h3>
                  <p className="landing__step-desc">{step.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ===== UPLOAD ===== */}
        <section className="landing__upload-section" id="upload" ref={uploadRef} aria-labelledby="upload-title">
          <div className="landing__wrap">
            <div className="landing__upload-panel landing__upload-grid">
              <div className="landing__upload-aside" data-reveal>
                <h2 id="upload-title" className="landing__title">Upload Your Chat Export</h2>
                <p className="landing__lede">
                  Drag &amp; drop or click to browse. Supports <strong>.txt</strong> and <strong>.zip</strong> exports from Android and iOS.
                </p>
                <ul className="landing__guarantees">
                  <li>
                    <strong>Zero server uploads</strong>
                    <span>Your data never leaves your device. All processing happens locally in your browser.</span>
                  </li>
                  <li>
                    <strong>Instant large-chat parsing</strong>
                    <span>Handles 100,000+ messages and full ZIP media folders smoothly.</span>
                  </li>
                  <li>
                    <strong>Works offline</strong>
                    <span>Disconnect your internet once loaded — everything runs in-browser.</span>
                  </li>
                </ul>
              </div>
              <div className="landing__upload-frame" data-reveal style={rise(100)}>
                <UploadZone onSuccess={handleUploadSuccess} />
              </div>
            </div>
          </div>
        </section>

        {/* ===== FAQ ===== */}
        <section className="landing__section landing__faq" aria-labelledby="faq-title">
          <div className="landing__wrap landing__faq-layout">
            <div className="landing__faq-aside" data-reveal>
              <span className="landing__pill">Questions, answered</span>
              <h2 id="faq-title" className="landing__title">Frequently Asked Questions</h2>
              <p className="landing__lede">
                Everything you need to know about privacy, PDF exports, supported locales, and large archives.
              </p>
            </div>
            <div className="landing__faq-list" data-reveal style={rise(80)}>
              {FAQS.map((faq, i) => {
                const isOpen = openFaqs.has(i);
                return (
                  <div key={i} className={`landing__faq-item${isOpen ? ' is-open' : ''}`}>
                    <h3 className="landing__faq-heading">
                      <button
                        type="button"
                        id={`faq-trigger-${i}`}
                        className="landing__faq-q"
                        aria-expanded={isOpen}
                        aria-controls={`faq-panel-${i}`}
                        onClick={() => toggleFaq(i)}
                      >
                        <span>{faq.q}</span>
                        <span className="landing__faq-icon" aria-hidden="true">+</span>
                      </button>
                    </h3>
                    <div
                      id={`faq-panel-${i}`}
                      role="region"
                      aria-labelledby={`faq-trigger-${i}`}
                      className="landing__faq-collapse"
                    >
                      <div className="landing__faq-collapse-inner">
                        <p className="landing__faq-a">{faq.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== CTA ===== */}
        <section className="landing__cta-section" aria-labelledby="cta-title">
          <div className="landing__wrap">
            <div className="landing__cta-panel" data-reveal>
              <span className="landing__cta-orb" aria-hidden="true" />
              <div className="landing__cta-copy">
                <h2 id="cta-title" className="landing__cta-title">Ready to view your exported chats?</h2>
                <p className="landing__cta-sub">
                  Upload your Android or iOS WhatsApp export and start browsing or exporting to PDF in seconds.
                </p>
              </div>
              <div className="landing__cta-actions">
                <button className="landing__btn landing__btn--light" onClick={scrollToUpload} id="cta-upload-btn">
                  Upload Your Chat
                </button>
                <button type="button" className="landing__btn landing__btn--outline-light" onClick={handleTryDemo} disabled={isGeneratingDemo}>
                  {isGeneratingDemo ? 'Generating Demo…' : 'Try Sample Chat'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};