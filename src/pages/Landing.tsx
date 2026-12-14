import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadZone } from '../components/UploadZone';
import { NavBar } from '../components/NavBar';
import type { ProcessResult } from '../lib/zipHandler';
import { createSampleChat } from '../lib/sampleData';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import './Landing.css';


// Feature cards data
interface FeatureItem {
  icon: React.ReactNode;
  title: string;
  desc: string;
  color: string;
  badge?: string;
  tags?: string[];
}

const FEATURES: FeatureItem[] = [
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
    title: 'All Message Types',
    desc: 'Text, images, videos, audio, stickers, GIFs, documents, contacts, and locations — all rendered beautifully.',
    color: '#00a884',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
      </svg>
    ),
    title: 'Smart Search',
    desc: 'Search by keyword, filter by date, or instantly isolate media types like Images, Voice, and Documents.',
    color: '#3b82f6',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <path d="M12 18v-6" />
        <path d="m9 15 3 3 3-3" />
      </svg>
    ),
    badge: 'New',
    title: 'Export Entire Chat to PDF',
    desc: 'Convert your complete WhatsApp chat into a single A4 PDF in one go — no splitting into parts. Powered by a streaming, low-RAM engine with Classic, Dark, and Eco-Print themes, custom date/participant filters, media, notes, and live preview.',
    tags: ['Full Chat PDF', 'Low RAM', 'Themes', 'Filters', '100% Private'],
    color: '#0ea5e9',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
    badge: 'New',
    title: 'Multi-Language & Locales',
    desc: 'Seamless compatibility with exports in English, Spanish (Español), Arabic (العربية), Urdu (اردو), and Portuguese (Português). Automatically detects localized timestamps, native numerals, and RTL formatting.',
    tags: ['English', 'Español', 'العربية', 'اردو', 'Português', 'RTL'],
    color: '#059669',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        <line x1="9" y1="8" x2="15" y2="8" />
        <line x1="9" y1="12" x2="13" y2="12" />
      </svg>
    ),
    badge: 'New',
    title: 'Bookmarks, Notes & Groups',
    desc: 'Bookmark important messages, attach private notes, group them into collections, multi-select in bulk, and curate your chat view.',
    tags: ['Bookmarks', 'Notes', 'Groups', 'Multi-Select'],
    color: '#6366f1',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <rect x="7" y="7" width="3" height="9" /><rect x="14" y="7" width="3" height="5" />
      </svg>
    ),
    title: 'Group Chat Support',
    desc: 'Supports both private and group chats. Coloured sender names and avatars for every participant.',
    color: '#8b5cf6',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    title: '100% Private',
    desc: 'All processing happens in your browser. Nothing is uploaded to any server. Your chats stay on your device.',
    color: '#f59e0b',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
      </svg>
    ),
    title: 'Persistent Storage',
    desc: 'Uploaded chats are saved locally in your browser. Access them any time without re-uploading.',
    color: '#ec4899',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" /><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
      </svg>
    ),
    title: 'Dark & Light Mode',
    desc: 'Fully themed dark and light modes that respect your system preference. Switch instantly.',
    color: '#14b8a6',
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
    title: 'PWA Direct Share',
    desc: 'Install the app and share your .zip or .txt chat exports directly from your system share menu (Android & Windows).',
    color: '#00a884',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    ),
    title: 'Export from WhatsApp',
    desc: 'Open any chat → Menu → More → Export Chat. Choose "Include media" for a ZIP file or "Without media" for a text file.',
  },
  {
    step: '02',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
    title: 'Upload here',
    desc: 'Drag & drop your .txt or .zip file onto the upload area, or click to browse. Supports Android & iOS exports.',
  },
  {
    step: '03',
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
      </svg>
    ),
    title: 'Browse, Search & Export PDF',
    desc: 'Your chat is instantly rendered with all messages, media, and timestamps. Search any moment or export the entire chat to a clean PDF.',
  },
];

const FAQS = [
  {
    q: "Can I convert or export a WhatsApp chat to PDF?",
    a: "Yes! ChatParser includes a built-in, 100% private WhatsApp to PDF converter. You can export an entire chat into a single A4 PDF at once — without splitting into parts — or filter by date range, participant, or selected messages. Choose from Classic, Dark, or Eco-Print themes, include photos, stickers, and personal notes, and preview page 1 live before exporting."
  },
  {
    q: "Can it export very large WhatsApp chats to PDF without crashing?",
    a: "Yes. ChatParser uses a streaming, page-by-page PDF engine designed for low RAM usage. Instead of loading every message and image into memory at once, it renders one page at a time, releases decoded images immediately, and streams pages directly to disk on supported desktop browsers (or via memory-efficient Blob storage on mobile) with live progress and cancel support."
  },
  {
    q: "Is my WhatsApp chat data safe?",
    a: "Yes, your data is 100% private and secure. All parsing and viewing happens locally inside your browser. Absolutely zero data is uploaded to any cloud or external servers."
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
    a: "Yes, ChatParser is completely free and 100% open source. You can inspect the codebase for complete peace of mind, or run it on your own hardware."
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
    a: "Yes! Once the app is loaded, you can disconnect from the internet. All chat parsing and media rendering happen locally on your computer. Your privacy is guaranteed."
  },
  {
    q: "Is there a limit on the message count?",
    a: "No, ChatParser is built with high-performance virtualization. Whether your chat has 100 messages or 100,000, it will load smoothly and quickly without slowing down your browser."
  },
  {
    q: "Why was ChatParser created?",
    a: "WhatsApp allows you to export your chat history into raw text or ZIP files, but it doesn't provide a built-in way to actually read or search those exports. We created ChatParser to provide a beautiful, intuitive, and private way to relive your memories without needing a server."
  }
];


export const Landing: React.FC = () => {
  const navigate = useNavigate();
  const uploadRef = useRef<HTMLDivElement>(null);
  const howRef = useRef<HTMLDivElement>(null);
  const [isGeneratingDemo, setIsGeneratingDemo] = React.useState(false);

  useSEO({
    title: 'WhatsApp Chat Viewer & PDF Export (Free & Private) | ChatParser',
    description: 'Free, private WhatsApp chat viewer & PDF exporter. Open .txt or .zip backups, search history, and export entire chats to PDF locally in your browser.',
    canonical: '/',
    schema: {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": FAQS.map(faq => ({
        "@type": "Question",
        "name": faq.q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.a
        }
      }))
    }
  });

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

  return (
    <div className="landing">
      {/* ===== NAV ===== */}
      <NavBar />

      <main>
        {/* ===== HERO ===== */}
        <section className="landing__hero" aria-labelledby="hero-title">
          {/* Background blobs */}
          <div className="landing__blob landing__blob--1" aria-hidden="true" />
          <div className="landing__blob landing__blob--2" aria-hidden="true" />
          <div className="landing__blob landing__blob--3" aria-hidden="true" />

          <div className="landing__hero-inner">
            <div className="landing__hero-content">
            {/* Badge */}
            <div className="landing__badge animate-fade-in-up">
              <span className="landing__badge-dot" />
              Secure | Open Source | Local Storage Only
            </div>

            <h1 id="hero-title" className="landing__hero-title animate-fade-in-up delay-100">
              Secure <span className="landing__whatsapp-gradient">WhatsApp Chat Export Viewer</span>
              <br />Fast, Free & Private
            </h1>

            <p className="landing__hero-subtitle animate-fade-in-up delay-200">
              Wondering <strong>how to read WhatsApp exported chat</strong> files or <strong>export WhatsApp chat to PDF</strong>? ChatParser is a <strong>private WhatsApp chat viewer online</strong> that turns messy `.txt` and `.zip` backups into a beautiful, familiar interface. Securely <strong>open WhatsApp exported chat files</strong> and convert entire conversations into clean PDFs directly in your local browser—with full media support and zero cloud uploads.
            </p>

            <div className="landing__hero-actions animate-fade-in-up delay-300">
              <button className="landing__cta-btn" onClick={scrollToUpload} id="hero-upload-btn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                Upload Chat Now
              </button>
              <button
                className="landing__demo-btn"
                onClick={handleTryDemo}
                disabled={isGeneratingDemo}
              >
                {isGeneratingDemo ? (
                  <span className="landing__demo-loader" />
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="M12 8v4M12 16h.01" />
                  </svg>
                )}
                {isGeneratingDemo ? 'Generating Demo...' : 'Try Sample Chat'}
              </button>
              <button className="landing__secondary-btn" onClick={scrollToHow}>
                See How It Works ↓
              </button>
            </div>

            {/* Security Promise */}
            <div className="landing__trust-badges animate-fade-in-up delay-400">
              <div className="landing__trust-badge">
                <div className="landing__trust-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                </div>
                <span><strong>Secure:</strong> Only Store Data On Your Device</span>
              </div>
              <a href="https://github.com/gavirubihan/ChatParser" target="_blank" rel="noopener noreferrer" className="landing__trust-badge landing__trust-badge--link">
                <div className="landing__trust-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.477 2 2 6.477 2 12c0 4.419 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.463-1.11-1.463-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.92.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.161 22 16.416 22 12c0-5.523-4.477-10-10-10z" />
                  </svg>
                </div>
                <span><strong>Transparent:</strong> 100% Open Source</span>
              </a>
            </div>
          </div>

          {/* Chat preview mockup */}
          <div className="landing__mockup animate-fade-in-up delay-200" aria-hidden="true">
            <div className="landing__mockup-window">
              <div className="landing__mockup-header">
                <div className="landing__mockup-avatar">A</div>
                <div className="landing__mockup-header-info">
                  <span className="landing__mockup-name">Amara & Jake</span>
                  <span className="landing__mockup-status">2 participants · 1,247 messages</span>
                </div>
                <div className="landing__mockup-actions">
                  <div className="landing__mockup-search">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
                    </svg>
                  </div>
                  <div className="landing__mockup-dots" aria-hidden="true">
                    <span /><span /><span />
                  </div>
                </div>
              </div>
              <div className="landing__mockup-chat">
                <div className="landing__mockup-date-sep">Today</div>
                <div className="landing__mockup-msg landing__mockup-msg--in">
                  <div className="landing__mockup-bubble">
                    Hey! Did you see the photos from last night? 😄
                    <span className="landing__mockup-time">10:23 am</span>
                  </div>
                </div>
                <div className="landing__mockup-msg landing__mockup-msg--out">
                  <div className="landing__mockup-bubble">
                    Yes!! They turned out amazing 🔥
                    <span className="landing__mockup-time">10:25 am</span>
                  </div>
                </div>
                <div className="landing__mockup-msg landing__mockup-msg--in">
                  <div className="landing__mockup-bubble landing__mockup-bubble--img">
                    <div className="landing__mockup-img-placeholder">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" /></svg>
                    </div>
                    <span className="landing__mockup-caption">IMG-20240320.jpg</span>
                    <span className="landing__mockup-time">10:26 am</span>
                  </div>
                </div>
                <div className="landing__mockup-msg landing__mockup-msg--out">
                  <div className="landing__mockup-bubble">
                    Send me the others too!
                    <span className="landing__mockup-time">10:28 am</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* ===== UPLOAD SECTION ===== */}
        <section className="landing__upload-section" id="upload" ref={uploadRef} aria-labelledby="upload-title">
          <div className="landing__section-inner">
            <div className="landing__section-label">Get Started</div>
            <h2 id="upload-title" className="landing__section-title">Upload Your Chat Export</h2>
            <p className="landing__section-subtitle">
              Drag & drop or click to browse. Supports <strong>.txt</strong> and <strong>.zip</strong> exports from Android and iOS.
            </p>
            <UploadZone onSuccess={handleUploadSuccess} />
            <div className="landing__upload-note">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              Your data never leaves your device. All processing happens locally in your browser.
            </div>
          </div>
        </section>

        {/* ===== FEATURES ===== */}
        <section className="landing__features" aria-labelledby="features-title">
          <div className="landing__section-inner">
            <div className="landing__section-label">Features</div>
            <h2 id="features-title" className="landing__section-title">Everything You Need</h2>
            <p className="landing__section-subtitle">
              A complete WhatsApp chat viewer with all the features that matter.
            </p>
            <ul className="landing__feature-grid" role="list">
              {FEATURES.map((f, i) => (
                <li
                  key={f.title}
                  className={`landing__feature-card animate-fade-in-up delay-${Math.min(i * 100, 500)}`}
                >
                  <div className="landing__feature-header">
                    <div className="landing__feature-icon" style={{ '--feature-color': f.color } as React.CSSProperties}>
                      {f.icon}
                    </div>
                    {f.badge && <span className="landing__feature-badge">{f.badge}</span>}
                  </div>
                  <h3 className="landing__feature-title">{f.title}</h3>
                  <p className="landing__feature-desc">{f.desc}</p>
                  {f.tags && f.tags.length > 0 && (
                    <div className="landing__feature-tags">
                      {f.tags.map(tag => (
                        <span key={tag} className="landing__feature-tag">{tag}</span>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ===== HOW IT WORKS ===== */}
        <section className="landing__how" aria-labelledby="how-title" ref={howRef}>
          <div className="landing__section-inner">
            <div className="landing__section-label">How It Works</div>
            <h2 id="how-title" className="landing__section-title">Three Simple Steps</h2>
            <div className="landing__steps-grid">
              {HOW_IT_WORKS.map((step, i) => (
                <div key={step.step} className={`landing__step-card animate-fade-in-up delay-${Math.min(i * 100, 500)}`}>
                  <div className="landing__step-icon-wrap">
                    <div className="landing__step-icon">{step.icon}</div>
                    <div className="landing__step-number">{step.step}</div>
                  </div>
                  <h3 className="landing__step-title">{step.title}</h3>
                  <p className="landing__step-desc">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== FAQ SECTION ===== */}
        <section className="landing__faq" aria-labelledby="faq-title">
          <div className="landing__section-inner landing__section-inner--narrow">
            <div className="landing__section-label">FAQ</div>
            <h2 id="faq-title" className="landing__section-title">Frequently Asked Questions</h2>
            <div className="landing__faq-list">
              {FAQS.map((faq, i) => (
                <details key={i} className={`landing__faq-item animate-fade-in-up delay-${Math.min((i + 1) * 100, 500)}`}>
                  <summary className="landing__faq-q">
                    {faq.q}
                    <span className="landing__faq-icon">+</span>
                  </summary>
                  <p className="landing__faq-a">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ===== CTA ===== */}
        <section className="landing__cta-section" aria-labelledby="cta-title">
          <div className="landing__cta-inner">
            <h2 id="cta-title" className="landing__cta-title">Ready to view your exported chats?</h2>
            <p className="landing__cta-sub">Upload your Android or iOS WhatsApp export and start browsing in seconds.</p>
            <button className="landing__cta-btn landing__cta-btn--large" onClick={scrollToUpload} id="cta-upload-btn">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              Upload Your Chat
            </button>
          </div>
        </section>
      </main>

      {/* ===== FOOTER ===== */}
      <Footer />

    </div>
  );
};
