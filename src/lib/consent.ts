import clarity from '@microsoft/clarity';

export const COOKIE_CONSENT_KEY = 'chatparser_cookie_consent';
export type ConsentChoice = 'accepted' | 'declined';

const CLARITY_PROJECT_ID = import.meta.env.VITE_CLARITY_PROJECT_ID?.trim();
let clarityInitialized = false;

interface GtagWindow extends Window {
  gtag?: (...args: unknown[]) => void;
}

export function isSensitiveRoute(pathname: string): boolean {
  return pathname === '/chat' || pathname.startsWith('/chat/') || pathname === '/thanks';
}

export function getCookieConsent(): ConsentChoice | null {
  try {
    const val = localStorage.getItem(COOKIE_CONSENT_KEY);
    return val === 'accepted' || val === 'declined' ? val : null;
  } catch {
    return null;
  }
}

function updateGtagConsent(choice: ConsentChoice): void {
  if (typeof window === 'undefined') return;
  const state = choice === 'accepted' ? 'granted' : 'denied';
  try {
    (window as GtagWindow).gtag?.('consent', 'update', {
      analytics_storage: state,
      ad_storage: state,
      ad_user_data: state,
      ad_personalization: state,
    });
  } catch {
    /* ignore gtag errors */
  }
}

export function syncAnalyticsForRoute(pathname: string): void {
  if (typeof window === 'undefined') return;
  const consent = getCookieConsent();
  if (consent) {
    updateGtagConsent(consent);
  }

  const allowClarity = Boolean(CLARITY_PROJECT_ID) && consent === 'accepted' && !isSensitiveRoute(pathname);
  if (allowClarity) {
    if (!clarityInitialized) {
      clarityInitialized = true;
      try {
        clarity.init(CLARITY_PROJECT_ID!);
      } catch {
        clarityInitialized = false;
      }
    } else {
      try {
        clarity.consent(true);
      } catch {
        /* ignore */
      }
    }
  } else if (clarityInitialized) {
    try {
      clarity.consent(false);
    } catch {
      /* ignore */
    }
  }
}

export function setCookieConsent(choice: ConsentChoice): void {
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, choice);
  } catch {
    /* ignore storage errors */
  }
  syncAnalyticsForRoute(typeof window !== 'undefined' ? window.location.pathname : '/');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('chatparser:consent-changed', { detail: choice }));
  }
}
