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

// Storage key includes the org id so sandbox and live keys can never be mixed up.
const STORE = `cp_license_${(ORG_ID || 'unset').slice(0, 8)}`;
const RECHECK_MS = 60 * 60 * 1000;   // re-validate hourly
const OFFLINE_GRACE_MS = 30 * 864e5; // keep working offline this long (we promise offline use)

export const FREE_MESSAGE_LIMIT = 1000;

export class ProRequiredError extends Error {
  constructor(message = 'This export needs ChatParser Pro') {
    super(message);
    this.name = 'ProRequiredError';
  }
}

type CheckResult = { state: 'valid' | 'invalid' | 'unknown'; expiresAt?: number };
type Stored = { key: string; at: number; expiresAt?: number };

async function check(key: string): Promise<CheckResult> {
  try {
    const res = await fetch(VALIDATE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: key.trim(), organization_id: ORG_ID }),
    });
    if (res.status === 404) return { state: 'invalid' };
    if (!res.ok) return { state: 'unknown' }; // 429, 5xx: do not punish a paying user
    const d = (await res.json()) as {
      status?: string;
      expires_at?: string | null;
      benefit_id?: string;
    };
    if (
      ALLOWED_BENEFIT_IDS.length > 0 &&
      d.benefit_id &&
      !ALLOWED_BENEFIT_IDS.includes(d.benefit_id)
    ) {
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

export async function activateKey(key: string): Promise<boolean> {
  const trimmed = key.trim();
  if (!trimmed) return false;
  const r = await check(trimmed);
  if (r.state !== 'valid') return false;
  write({ key: trimmed, at: Date.now(), expiresAt: r.expiresAt });
  return true;
}

export async function isUnlocked(options?: { force?: boolean }): Promise<boolean> {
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
