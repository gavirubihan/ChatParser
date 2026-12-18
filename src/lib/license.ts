// src/lib/license.ts
const API_BASE = import.meta.env.VITE_POLAR_API_BASE || 'https://api.polar.sh/v1';
const ORG_ID = import.meta.env.VITE_POLAR_ORG_ID;
const BENEFIT_ID_MONTH = import.meta.env.VITE_POLAR_BENEFIT_ID_MONTH?.trim() || '';
const BENEFIT_ID_YEARLY = import.meta.env.VITE_POLAR_BENEFIT_ID_YEARLY?.trim() || '';
const ALLOWED_BENEFIT_IDS = [BENEFIT_ID_MONTH, BENEFIT_ID_YEARLY]
  .flatMap((v) => v.split(','))
  .map((v) => v.trim())
  .filter(Boolean);
const VALIDATE_URL = `${API_BASE}/customer-portal/license-keys/validate`;
const LIST_KEYS_URL = `${API_BASE}/customer-portal/license-keys/`;

// Storage key includes the org id so sandbox and live keys can never be mixed up.
const STORE = `cp_license_${(ORG_ID || 'unset').slice(0, 8)}`;
export const LICENSE_STORE_KEY = STORE;

const RECHECK_MS = 60 * 60 * 1000;   // re-validate hourly
const OFFLINE_GRACE_MS = 30 * 864e5; // keep working offline this long (we promise offline use)

export const FREE_MESSAGE_LIMIT = 1000;
export const CHECKOUT_TOKEN_PATTERN = /^polar_cst_[A-Za-z0-9_-]{16,128}$/;
export const CLAIM_RETRY_DELAYS_MS = [
  0, 1000, 1500, 2000, 2500, 3000, 3500, 3500, 4000, 4000,
] as const;

export class ProRequiredError extends Error {
  constructor(message = 'This export needs ChatParser Pro') {
    super(message);
    this.name = 'ProRequiredError';
  }
}

type CheckResult = { state: 'valid' | 'invalid' | 'unknown'; expiresAt?: number };
type Stored = { key: string; at: number; expiresAt?: number };

export interface PolarCustomerLicenseItem {
  key?: string;
  benefit_id?: string;
  status?: string;
  expires_at?: string | null;
  created_at?: string;
}

export type ClaimResult =
  | { status: 'activated'; key: string; expiresAt?: number }
  | { status: 'invalid_token' | 'timeout' | 'aborted' };

interface GuardWindow extends Window {
  __cpConsumeCheckoutToken?: () => string | null;
}

export function isAllowedBenefit(benefitId?: string | null): boolean {
  if (ALLOWED_BENEFIT_IDS.length === 0) return false;
  return Boolean(benefitId && ALLOWED_BENEFIT_IDS.includes(benefitId));
}

export function consumePendingCheckoutToken(): string | null {
  if (typeof window === 'undefined') return null;

  const w = window as GuardWindow;
  if (typeof w.__cpConsumeCheckoutToken === 'function') {
    try {
      const guarded = w.__cpConsumeCheckoutToken();
      if (guarded && CHECKOUT_TOKEN_PATTERN.test(guarded)) {
        return guarded;
      }
      if (guarded !== null) return null;
    } catch {
      /* fall through to URL cleanup fallback */
    }
  }

  // Defensive fallback if token-guard.js didn't execute before app mount.
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('customer_session_token')) return null;
    const raw = url.searchParams.get('customer_session_token');
    url.searchParams.delete('customer_session_token');
    const clean = url.pathname + (url.search ? url.search : '') + (url.hash ? url.hash : '');
    window.history.replaceState(window.history.state, '', clean);
    return raw && CHECKOUT_TOKEN_PATTERN.test(raw) ? raw : null;
  } catch {
    return null;
  }
}

async function check(key: string, benefitId?: string): Promise<CheckResult> {
  // Fail closed when no benefit allowlist is configured.
  if (ALLOWED_BENEFIT_IDS.length === 0) return { state: 'invalid' };
  if (benefitId !== undefined && !isAllowedBenefit(benefitId)) {
    return { state: 'invalid' };
  }

  try {
    const payload: { key: string; organization_id: string | undefined; benefit_id?: string } = {
      key: key.trim(),
      organization_id: ORG_ID,
    };
    if (benefitId) payload.benefit_id = benefitId;

    const res = await fetch(VALIDATE_URL, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.status === 400 || res.status === 403 || res.status === 404) {
      return { state: 'invalid' };
    }
    if (!res.ok) return { state: 'unknown' }; // 429, 5xx: do not punish a paying user
    const d = (await res.json()) as {
      status?: string;
      expires_at?: string | null;
      benefit_id?: string;
    };
    const effectiveBenefitId = d.benefit_id ?? benefitId;
    if (!isAllowedBenefit(effectiveBenefitId)) {
      return { state: 'invalid' };
    }
    const expiresAt = d.expires_at ? Date.parse(d.expires_at) : undefined;
    // Do not trust `status` alone: an expired pass must fail even if status says "granted".
    if (d.status !== 'granted' || (expiresAt && expiresAt < Date.now())) {
      return { state: 'invalid' };
    }
    return { state: 'valid', expiresAt };
  } catch {
    return { state: 'unknown' }; // offline
  }
}

function read(): Stored | null {
  try {
    const raw = localStorage.getItem(STORE);
    return raw ? (JSON.parse(raw) as Stored) : null;
  } catch {
    return null; // private mode or corrupted value
  }
}

function write(s: Stored) {
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

function clear() {
  try {
    localStorage.removeItem(STORE);
  } catch {
    /* ignore */
  }
}

export async function activateKey(key: string, benefitId?: string): Promise<boolean> {
  const trimmed = key.trim();
  if (!trimmed) return false;
  const r = await check(trimmed, benefitId);
  if (r.state !== 'valid') return false;
  write({ key: trimmed, at: Date.now(), expiresAt: r.expiresAt });
  return true;
}

export async function isUnlocked(options?: { force?: boolean }): Promise<boolean> {
  if (ALLOWED_BENEFIT_IDS.length === 0) return false;
  const s = read();
  if (!s) return false;
  // Hard stop at expiry, even offline or between hourly re-checks.
  if (s.expiresAt && Date.now() > s.expiresAt) {
    clear();
    return false;
  }
  if (!options?.force && Date.now() - s.at < RECHECK_MS) return true;
  const r = await check(s.key);
  if (r.state === 'valid') {
    write({ key: s.key, at: Date.now(), expiresAt: r.expiresAt });
    return true;
  }
  if (r.state === 'unknown') return Date.now() - s.at < OFFLINE_GRACE_MS;
  clear(); // refunded, revoked or expired
  return false;
}

export function hasActiveCachedLicense(): boolean {
  if (ALLOWED_BENEFIT_IDS.length === 0) return false;
  const s = read();
  if (!s) return false;
  if (s.expiresAt && Date.now() > s.expiresAt) return false;
  return Date.now() - s.at < OFFLINE_GRACE_MS;
}

export function expiryDate(): Date | null {
  const e = read()?.expiresAt;
  return e ? new Date(e) : null;
}

// One function decides, so the UI and the PDF engine can never disagree.
export async function canExport(messageCount: number): Promise<boolean> {
  return messageCount <= FREE_MESSAGE_LIMIT || (await isUnlocked({ force: true }));
}

function expiryRank(expiresAt?: string | null): number {
  if (!expiresAt) return Number.POSITIVE_INFINITY; // lifetime / no expiry wins
  const parsed = Date.parse(expiresAt);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function pickLongestValidLicense(
  items: PolarCustomerLicenseItem[],
  now = Date.now(),
): PolarCustomerLicenseItem | null {
  const valid = items.filter((item) => {
    if (!item.key || item.status !== 'granted') return false;
    if (!isAllowedBenefit(item.benefit_id)) return false;
    if (item.expires_at) {
      const exp = Date.parse(item.expires_at);
      if (Number.isNaN(exp) || exp <= now) return false;
    }
    return true;
  });

  if (valid.length === 0) return null;

  valid.sort((a, b) => {
    const expDiff = expiryRank(b.expires_at) - expiryRank(a.expires_at);
    if (expDiff !== 0) return expDiff;
    const aCreated = a.created_at ? Date.parse(a.created_at) : 0;
    const bCreated = b.created_at ? Date.parse(b.created_at) : 0;
    return bCreated - aCreated;
  });

  return valid[0];
}

function waitAbortable(ms: number, signal?: AbortSignal): Promise<boolean> {
  if (ms <= 0) return Promise.resolve(!signal?.aborted);
  if (signal?.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const timer = globalThis.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      globalThis.clearTimeout(timer);
      resolve(false);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function claimLicenseFromSessionToken(
  token: string,
  opts?: {
    signal?: AbortSignal;
    onAttempt?: (attempt: number, total: number) => void;
  },
): Promise<ClaimResult> {
  const trimmed = token.trim();
  if (!CHECKOUT_TOKEN_PATTERN.test(trimmed) || ALLOWED_BENEFIT_IDS.length === 0) {
    return { status: 'invalid_token' };
  }

  for (let i = 0; i < CLAIM_RETRY_DELAYS_MS.length; i++) {
    const okToContinue = await waitAbortable(CLAIM_RETRY_DELAYS_MS[i], opts?.signal);
    if (!okToContinue) return { status: 'aborted' };

    opts?.onAttempt?.(i + 1, CLAIM_RETRY_DELAYS_MS.length);

    try {
      const res = await fetch(LIST_KEYS_URL, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${trimmed}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
        signal: opts?.signal,
      });

      if (res.status === 401 || res.status === 403) {
        return { status: 'invalid_token' };
      }

      if (res.ok) {
        const data = (await res.json()) as { items?: PolarCustomerLicenseItem[] };
        const best = pickLongestValidLicense(Array.isArray(data.items) ? data.items : []);
        if (best?.key) {
          const activated = await activateKey(best.key, best.benefit_id);
          if (activated) {
            return {
              status: 'activated',
              key: best.key.trim(),
              expiresAt: best.expires_at ? Date.parse(best.expires_at) : undefined,
            };
          }
        }
      }
    } catch {
      if (opts?.signal?.aborted) return { status: 'aborted' };
      // Transient network error or async provisioning delay: keep retrying up to 10 attempts.
    }
  }

  return { status: 'timeout' };
}
