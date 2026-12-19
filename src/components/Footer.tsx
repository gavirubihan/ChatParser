import React from 'react';
import { Link } from 'react-router-dom';
import { useLicense } from '../context/licenseContextValue';
import './Footer.css';

export const Footer: React.FC = () => {
  const { openPaywall, isPro } = useLicense();
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <Link to="/" className="site-footer__logo">
            <img
              src="/chatparser.svg"
              alt="ChatParser Logo"
              width="28"
              height="28"
              className="site-footer__logo-icon"
            />
            <span>
              Chat<span className="site-footer__logo-accent">Parser</span>
            </span>
          </Link>
          <p className="site-footer__tagline">
            A private and seamless way to view WhatsApp chat exports.
          </p>
          <p className="site-footer__pill">
            <span>100% client-side</span>
            <span className="site-footer__pill-sep" aria-hidden="true">/</span>
            <span>Zero uploads</span>
          </p>
        </div>

        <nav className="site-footer__col" aria-label="Product">
          <h3 className="site-footer__col-title">Product</h3>
          <ul className="site-footer__links">
            <li><Link to="/" className="site-footer__link">Home</Link></li>
            <li><Link to="/chat" className="site-footer__link">Chat Viewer</Link></li>
            <li><Link to="/pricing" className="site-footer__link">Pricing</Link></li>
            <li><Link to="/export-whatsapp-chat-to-pdf" className="site-footer__link">PDF Export Guide</Link></li>
            <li><Link to="/how-to-export-whatsapp-chat" className="site-footer__link">Export Chat Guide</Link></li>
          </ul>
        </nav>

        <nav className="site-footer__col" aria-label="Company and legal">
          <h3 className="site-footer__col-title">Company &amp; Legal</h3>
          <ul className="site-footer__links">
            <li><Link to="/about" className="site-footer__link">About</Link></li>
            <li><Link to="/contact" className="site-footer__link">Contact Us</Link></li>
            <li><Link to="/privacy" className="site-footer__link">Privacy Policy</Link></li>
            <li><Link to="/terms" className="site-footer__link">Terms of Service</Link></li>
            <li><Link to="/refunds" className="site-footer__link">Refund Policy</Link></li>
          </ul>
        </nav>

        <div className="site-footer__col site-footer__col--connect">
          <h3 className="site-footer__col-title">Connect</h3>
          <div className="site-footer__links">
            <a href="mailto:contact@chatparser.online" className="site-footer__link">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
              contact@chatparser.online
            </a>
            <a href="https://web.facebook.com/chatparser" target="_blank" rel="noopener noreferrer" className="site-footer__link">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
              Facebook
            </a>
            <a href="https://www.linkedin.com/company/chatparser" target="_blank" rel="noopener noreferrer" className="site-footer__link">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                <rect x="2" y="9" width="4" height="12" />
                <circle cx="4" cy="4" r="2" />
              </svg>
              LinkedIn
            </a>
            <a href="https://github.com/gavirubihan/ChatParser" target="_blank" rel="noopener noreferrer" className="site-footer__link">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
              </svg>
              GitHub
            </a>
          </div>
        </div>

        <div className="site-footer__col site-footer__col--prefs">
          <h3 className="site-footer__col-title">Preferences</h3>
          <div className="site-footer__actions">
            <button
              type="button"
              className="site-footer__action-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('chatparser:show-cookie-consent'))}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5" />
                <circle cx="12" cy="12" r="1" />
              </svg>
              Cookie Settings
            </button>
            <button
              type="button"
              className="site-footer__action-btn"
              onClick={() => openPaywall()}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
              </svg>
              {isPro ? 'Pro Key Active' : 'Redeem Key'}
            </button>
            <button
              type="button"
              className="site-footer__action-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('chatparser:open-feedback'))}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              Send Feedback
            </button>
          </div>
        </div>
      </div>

      <div className="site-footer__bottom">
        <div className="site-footer__bottom-row">
          <p className="site-footer__copy">
            © {new Date().getFullYear()} ChatParser · A product by{' '}
            <a href="https://neovise.me" target="_blank" rel="noopener noreferrer" className="site-footer__credit-link">
              Neovise
            </a>
          </p>
          <p className="site-footer__meta">
            Built for privacy · Chat data never leaves your device
          </p>
        </div>
        <p className="site-footer__disclaimer">
          <strong>Disclaimer:</strong> We are not affiliated with WhatsApp Inc. WhatsApp is a trademark of WhatsApp LLC.
        </p>
      </div>
    </footer>
  );
};
