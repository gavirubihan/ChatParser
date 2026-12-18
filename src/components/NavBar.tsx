import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ThemeToggle } from './ThemeToggle';
import './NavBar.css';

const NAV_LINKS = [
  { to: '/', label: 'Home', isActive: (p: string) => p === '/' },
  { to: '/pricing', label: 'Pricing', isActive: (p: string) => p === '/pricing' },
  { to: '/privacy', label: 'Privacy', isActive: (p: string) => p === '/privacy' },
  { to: '/about', label: 'About', isActive: (p: string) => p === '/about' },
  { to: '/contact', label: 'Contact', isActive: (p: string) => p === '/contact' },
];

export const NavBar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(
    () => typeof window !== 'undefined' && window.scrollY > 12
  );
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const location = useLocation();
  const isMenuOpen = openMenuPath === location.pathname;

  // Track page scroll for frosted bar backdrop
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close the mobile menu on Escape
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuPath(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMenuOpen]);

  return (
    <nav
      className={`navbar ${isScrolled || isMenuOpen ? 'navbar--scrolled' : ''}`}
      aria-label="Main navigation"
    >
      <div className="navbar__inner">
        <Link to="/" className="navbar__logo" aria-label="ChatParser home" onClick={() => setOpenMenuPath(null)}>
          <img className="navbar__logo-icon" src="/chatparser.svg" alt="ChatParser Logo" width="34" height="34" />
          <span className="navbar__logo-text">Chat<span className="logo-gradient">Parser</span></span>
        </Link>

        <div id="navbar-menu" className={`navbar__menu ${isMenuOpen ? 'navbar__menu--open' : ''}`}>
          <div className="navbar__links">
            {NAV_LINKS.map((l) => {
              const active = l.isActive(location.pathname);
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className={`navbar__link ${active ? 'active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setOpenMenuPath(null)}
                >
                  {l.label}
                </Link>
              );
            })}
          </div>

          <div className="navbar__drawer-footer">
            <span className="navbar__drawer-label">Appearance</span>
            <ThemeToggle />
          </div>
        </div>

        <div className="navbar__right">
          <div className="navbar__desktop-theme">
            <ThemeToggle />
          </div>
          <Link to="/chat" className="navbar__cta" onClick={() => setOpenMenuPath(null)}>
            <span>Open Viewer</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </Link>
          <button
            type="button"
            className={`navbar__burger ${isMenuOpen ? 'navbar__burger--open' : ''}`}
            onClick={() => setOpenMenuPath((prev) => (prev === location.pathname ? null : location.pathname))}
            aria-label="Toggle menu"
            aria-expanded={isMenuOpen}
            aria-controls="navbar-menu"
          >
            <span /><span /><span />
          </button>
        </div>
      </div>
    </nav>
  );
};
