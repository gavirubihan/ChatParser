import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Landing } from './pages/Landing';
import { CookieConsent } from './components/CookieConsent';
import { ScrollToTop } from './components/ScrollToTop';
import { useTheme } from './hooks/useTheme';
import { enforcePrivacyModeOnStartup, getStorageMode } from './lib/privacyMode';
import { syncAnalyticsForRoute } from './lib/consent';
import { FeedbackModal } from './components/FeedbackModal';
import { LicenseProvider } from './context/LicenseContext';
import { PaywallModal } from './components/PaywallModal';

const ChatViewer = lazy(() => import('./pages/ChatViewer').then((m) => ({ default: m.ChatViewer })));
const Pricing = lazy(() => import('./pages/Pricing').then((m) => ({ default: m.Pricing })));
const Privacy = lazy(() => import('./pages/Privacy').then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import('./pages/Terms').then((m) => ({ default: m.Terms })));
const Refunds = lazy(() => import('./pages/Refunds').then((m) => ({ default: m.Refunds })));
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })));
const Contact = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })));
const Thanks = lazy(() => import('./pages/Thanks').then((m) => ({ default: m.Thanks })));
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })));
const GuidePdfExport = lazy(() => import('./pages/GuidePdfExport').then((m) => ({ default: m.GuidePdfExport })));
const GuideExportChat = lazy(() => import('./pages/GuideExportChat').then((m) => ({ default: m.GuideExportChat })));

const RouteSpinner: React.FC = () => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: 'var(--bg-base)',
    }}
  >
    <div
      style={{
        width: 32,
        height: 32,
        border: '3px solid var(--border-default)',
        borderTopColor: 'var(--brand-primary)',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }}
    />
  </div>
);

const ThemeInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme } = useTheme();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return <>{children}</>;
};

const RouteAnalyticsSync: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    syncAnalyticsForRoute(pathname);
  }, [pathname]);
  return null;
};

const ChatViewerGate: React.FC = () => {
  const [ready, setReady] = useState(() => getStorageMode() !== 'session');

  useEffect(() => {
    let active = true;
    enforcePrivacyModeOnStartup().finally(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!ready) return <RouteSpinner />;
  return <ChatViewer />;
};

const App: React.FC = () => {
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  // Enforce session-only wipe on initial app entry without blocking static route hydration
  useEffect(() => {
    if (getStorageMode() === 'session') {
      void enforcePrivacyModeOnStartup();
    }
  }, []);

  // Listener for global feedback modal trigger
  useEffect(() => {
    const handleOpenFeedback = () => setShowFeedbackModal(true);
    window.addEventListener('chatparser:open-feedback', handleOpenFeedback);
    return () => window.removeEventListener('chatparser:open-feedback', handleOpenFeedback);
  }, []);

  return (
    <BrowserRouter>
      <ThemeInitializer>
        <RouteAnalyticsSync />
        <LicenseProvider>
          <Suspense fallback={<RouteSpinner />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/chat" element={<ChatViewerGate />} />
              <Route path="/chat/:sessionId" element={<ChatViewerGate />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/refunds" element={<Refunds />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/export-whatsapp-chat-to-pdf" element={<GuidePdfExport />} />
              <Route path="/how-to-export-whatsapp-chat" element={<GuideExportChat />} />
              <Route path="/thanks" element={<Thanks />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          <CookieConsent />
          <ScrollToTop />
          <PaywallModal />
          {showFeedbackModal && (
            <FeedbackModal onClose={() => setShowFeedbackModal(false)} />
          )}
        </LicenseProvider>
      </ThemeInitializer>
    </BrowserRouter>
  );
};

export default App;
