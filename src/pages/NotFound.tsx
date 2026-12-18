import React from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/NavBar';
import { Footer } from '../components/Footer';
import { useSEO } from '../hooks/useSEO';
import './NotFound.css';

export const NotFound: React.FC = () => {
  useSEO({
    title: 'Page Not Found | ChatParser',
    canonical: '',
    noindex: true,
  });

  return (
    <div className="not-found">
      <NavBar />

      <main className="not-found__main">
        <div className="not-found__card">
          <div className="not-found__badge not-found__rise" style={{ '--d': '60ms' } as React.CSSProperties}>
            <span className="not-found__badge-dot" aria-hidden="true" />
            <span>Error 404</span>
          </div>

          <h1 className="not-found__title not-found__rise" style={{ '--d': '120ms' } as React.CSSProperties}>404</h1>
          <h2 className="not-found__subtitle not-found__rise" style={{ '--d': '170ms' } as React.CSSProperties}>Oops! Page not found</h2>
          <p className="not-found__description not-found__rise" style={{ '--d': '210ms' } as React.CSSProperties}>
            The page you're looking for doesn't exist or has been moved to a new location.
          </p>

          <div className="not-found__actions not-found__rise" style={{ '--d': '260ms' } as React.CSSProperties}>
            <Link to="/" className="not-found__btn not-found__btn--primary">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              Return Home
            </Link>
            <Link to="/chat" className="not-found__btn not-found__btn--ghost">
              Open Chat Viewer
              <span className="not-found__arrow" aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};
