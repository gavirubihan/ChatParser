import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const API_BASE = 'https://sandbox-api.polar.sh/v1';
const ORG_ID = 'org_1234567890';
const BENEFIT_ID = 'ben_9876543210';
const STORE_KEY = `cp_license_${ORG_ID.slice(0, 8)}`;
const VALIDATE_URL = `${API_BASE}/customer-portal/license-keys/validate`;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const FAKE_SESSION_TOKEN = ['polar', 'cst', 'testfixture00000001'].join('_');

interface MemoryStorage extends Storage {
  backing: Map<string, string>;
}

function createMemoryStorage(): MemoryStorage {
  const backing = new Map<string, string>();
  return {
    backing,
    get length() {
      return backing.size;
    },
    clear() {
      backing.clear();
    },
    getItem(key: string) {
      return backing.has(key) ? backing.get(key)! : null;
    },
    key(index: number) {
      return Array.from(backing.keys())[index] ?? null;
    },
    removeItem(key: string) {
      backing.delete(key);
    },
    setItem(key: string, value: string) {
      backing.set(key, String(value));
    },
  };
}

async function loadLicenseModule() {
  vi.resetModules();
  return import('./license');
}

describe('license module', () => {
  let storage: MemoryStorage;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-01T12:00:00.000Z'));

    storage = createMemoryStorage();
    fetchMock = vi.fn();

    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('VITE_POLAR_API_BASE', API_BASE);
    vi.stubEnv('VITE_POLAR_ORG_ID', ORG_ID);
    vi.stubEnv('VITE_POLAR_BENEFIT_ID_MONTH', BENEFIT_ID);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it('allows up to 1,000 messages free and blocks 1,001 without a key', async () => {
    const { FREE_MESSAGE_LIMIT, canExport } = await loadLicenseModule();

    expect(FREE_MESSAGE_LIMIT).toBe(1000);
    await expect(canExport(1000)).resolves.toBe(true);
    await expect(canExport(1001)).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('activateKey stores key and expiry when Polar returns 200 granted', async () => {
    const futureExpiry = '2026-11-01T12:00:00.000Z';
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ status: 'granted', expires_at: futureExpiry, benefit_id: BENEFIT_ID }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    const { activateKey, canExport, expiryDate, isUnlocked } = await loadLicenseModule();
    const ok = await activateKey('  CHATPARSER-ABC-123  ');

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(VALIDATE_URL, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: 'CHATPARSER-ABC-123',
        organization_id: ORG_ID,
      }),
    });

    const raw = storage.getItem(STORE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!) as { key: string; at: number; expiresAt?: number };
    expect(parsed.key).toBe('CHATPARSER-ABC-123');
    expect(parsed.at).toBe(Date.now());
    expect(parsed.expiresAt).toBe(Date.parse(futureExpiry));
    expect(expiryDate()?.toISOString()).toBe(futureExpiry);

    await expect(isUnlocked()).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ status: 'granted', expires_at: futureExpiry, benefit_id: BENEFIT_ID }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );
    await expect(canExport(5000)).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('activateKey returns false and stores nothing on 404', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));

    const { activateKey } = await loadLicenseModule();
    await expect(activateKey('CHATPARSER-INVALID')).resolves.toBe(false);
    expect(storage.getItem(STORE_KEY)).toBeNull();
  });

  it('activateKey returns false when expires_at is in the past', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ status: 'granted', expires_at: '2026-09-01T12:00:00.000Z' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const { activateKey } = await loadLicenseModule();
    await expect(activateKey('CHATPARSER-EXPIRED')).resolves.toBe(false);
    expect(storage.getItem(STORE_KEY)).toBeNull();
  });

  it('isUnlocked returns true inside 1-hour window without calling fetch', async () => {
    const now = Date.now();
    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-VALID', at: now - 30 * 60_000 }),
    );

    const { isUnlocked } = await loadLicenseModule();
    await expect(isUnlocked()).resolves.toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('isUnlocked returns false and clears storage after 1 hour if Polar returns 404', async () => {
    const now = Date.now();
    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-REVOKED', at: now - 2 * HOUR_MS }),
    );
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));

    const { isUnlocked } = await loadLicenseModule();
    await expect(isUnlocked()).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storage.getItem(STORE_KEY)).toBeNull();
  });

  it('isUnlocked stays true after 1 hour on network error within 30-day offline grace', async () => {
    const now = Date.now();
    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-OFFLINE', at: now - 10 * DAY_MS }),
    );
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const { isUnlocked } = await loadLicenseModule();
    await expect(isUnlocked()).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storage.getItem(STORE_KEY)).not.toBeNull();
  });

  it('canExport forces a live Polar check on > 1,000 messages even inside 1 hour and clears rotated keys', async () => {
    const now = Date.now();
    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-ROTATED', at: now - 5 * 60_000 }),
    );
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));

    const { canExport } = await loadLicenseModule();
    await expect(canExport(1001)).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storage.getItem(STORE_KEY)).toBeNull();
  });

  it.each([400, 403])('isUnlocked(force) returns false and clears storage when Polar returns %i', async (status) => {
    const now = Date.now();
    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-DISABLED', at: now - 5 * 60_000 }),
    );
    fetchMock.mockResolvedValueOnce(new Response(null, { status }));

    const { isUnlocked } = await loadLicenseModule();
    await expect(isUnlocked({ force: true })).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storage.getItem(STORE_KEY)).toBeNull();
  });

  it.each([429, 500])('isUnlocked(force) preserves 30-day offline grace when Polar returns %i', async (status) => {
    const now = Date.now();
    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-RATE-LIMIT', at: now - 5 * 60_000 }),
    );
    fetchMock.mockResolvedValueOnce(new Response(null, { status }));

    const { isUnlocked } = await loadLicenseModule();
    await expect(isUnlocked({ force: true })).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storage.getItem(STORE_KEY)).not.toBeNull();
  });

  it('canExport falls back to offline grace when Polar is unreachable within 30 days', async () => {
    const now = Date.now();
    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-OFFLINE-EXPORT', at: now - 5 * 60_000 }),
    );
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const { canExport } = await loadLicenseModule();
    await expect(canExport(1001)).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storage.getItem(STORE_KEY)).not.toBeNull();
  });

  it('canExport allows <= 1,000 messages without calling Polar even with a stored key', async () => {
    const now = Date.now();
    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-CACHED', at: now - 5 * 60_000 }),
    );

    const { canExport } = await loadLicenseModule();
    await expect(canExport(1000)).resolves.toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('isUnlocked returns false after 30 days on network error', async () => {
    const now = Date.now();
    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-STALE', at: now - 31 * DAY_MS }),
    );
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const { isUnlocked } = await loadLicenseModule();
    await expect(isUnlocked()).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('isUnlocked enforces expiresAt in the past immediately and clears storage', async () => {
    const now = Date.now();
    storage.setItem(
      STORE_KEY,
      JSON.stringify({
        key: 'CHATPARSER-PASS-ENDED',
        at: now - DAY_MS,
        expiresAt: now - 1000,
      }),
    );

    const { isUnlocked } = await loadLicenseModule();
    await expect(isUnlocked()).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(storage.getItem(STORE_KEY)).toBeNull();
  });

  it('handles localStorage throwing in private mode without crashing', async () => {
    const throwingStorage: Storage = {
      get length(): number {
        throw new Error('SecurityError');
      },
      clear() {
        throw new Error('SecurityError');
      },
      getItem() {
        throw new Error('SecurityError');
      },
      key() {
        throw new Error('SecurityError');
      },
      removeItem() {
        throw new Error('SecurityError');
      },
      setItem() {
        throw new Error('SecurityError');
      },
    };
    vi.stubGlobal('localStorage', throwingStorage);

    const { ProRequiredError, canExport, expiryDate, isUnlocked } = await loadLicenseModule();

    await expect(isUnlocked()).resolves.toBe(false);
    await expect(canExport(1001)).resolves.toBe(false);
    expect(expiryDate()).toBeNull();
    expect(new ProRequiredError()).toBeInstanceOf(Error);
  });

  it('hasActiveCachedLicense reflects stored key validity without network calls', async () => {
    const now = Date.now();
    const { hasActiveCachedLicense } = await loadLicenseModule();

    expect(hasActiveCachedLicense()).toBe(false);

    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-ACTIVE', at: now - 2 * DAY_MS, expiresAt: now + DAY_MS }),
    );
    expect(hasActiveCachedLicense()).toBe(true);

    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-EXPIRED', at: now - DAY_MS, expiresAt: now - 1000 }),
    );
    expect(hasActiveCachedLicense()).toBe(false);

    storage.setItem(
      STORE_KEY,
      JSON.stringify({ key: 'CHATPARSER-OLD', at: now - 31 * DAY_MS }),
    );
    expect(hasActiveCachedLicense()).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts keys from either monthly or yearly benefit IDs and rejects other benefits', async () => {
    const yearlyBenefitId = 'ben_yearly_12345';
    vi.stubEnv('VITE_POLAR_BENEFIT_ID_YEARLY', yearlyBenefitId);

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'granted', benefit_id: yearlyBenefitId }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'granted', benefit_id: 'ben_other_product' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    const { activateKey } = await loadLicenseModule();

    await expect(activateKey('CHATPARSER-YEARLY-1')).resolves.toBe(true);
    await expect(activateKey('CHATPARSER-OTHER-1')).resolves.toBe(false);
  });

  it('fails closed when no benefit IDs are configured', async () => {
    vi.stubEnv('VITE_POLAR_BENEFIT_ID_MONTH', '');
    vi.stubEnv('VITE_POLAR_BENEFIT_ID_YEARLY', '');

    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ status: 'granted', benefit_id: BENEFIT_ID }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const { activateKey, claimLicenseFromSessionToken } = await loadLicenseModule();

    await expect(activateKey('CHATPARSER-NO-ALLOWLIST')).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();

    const claimRes = await claimLicenseFromSessionToken(FAKE_SESSION_TOKEN);
    expect(claimRes.status).toBe('invalid_token');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('claimLicenseFromSessionToken picks the longest-lasting valid key and validates with its own benefit_id', async () => {
    const yearlyBenefitId = 'ben_yearly_12345';
    vi.stubEnv('VITE_POLAR_BENEFIT_ID_YEARLY', yearlyBenefitId);
    const token = FAKE_SESSION_TOKEN;

    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                key: 'CHATPARSER-MONTH-NEW',
                benefit_id: BENEFIT_ID,
                status: 'granted',
                expires_at: '2026-11-01T12:00:00.000Z',
                created_at: '2026-10-01T12:00:00.000Z',
              },
              {
                key: 'CHATPARSER-OTHER-LIFE',
                benefit_id: 'ben_unrelated_999',
                status: 'granted',
                expires_at: null,
                created_at: '2026-10-01T12:00:00.000Z',
              },
              {
                key: 'CHATPARSER-YEAR-BEST',
                benefit_id: yearlyBenefitId,
                status: 'granted',
                expires_at: '2027-10-01T12:00:00.000Z',
                created_at: '2026-09-20T12:00:00.000Z',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 'granted',
            benefit_id: yearlyBenefitId,
            expires_at: '2027-10-01T12:00:00.000Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const { claimLicenseFromSessionToken } = await loadLicenseModule();
    const res = await claimLicenseFromSessionToken(token);

    expect(res).toEqual({
      status: 'activated',
      key: 'CHATPARSER-YEAR-BEST',
      expiresAt: Date.parse('2027-10-01T12:00:00.000Z'),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      `${API_BASE}/customer-portal/license-keys/`,
      expect.objectContaining({
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(2, VALIDATE_URL, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: 'CHATPARSER-YEAR-BEST',
        organization_id: ORG_ID,
        benefit_id: yearlyBenefitId,
      }),
    });
  });

  it('pickLongestValidLicense prefers no-expiry (lifetime) over finite expiry', async () => {
    const { pickLongestValidLicense } = await loadLicenseModule();

    const chosen = pickLongestValidLicense([
      {
        key: 'CHATPARSER-1YR',
        benefit_id: BENEFIT_ID,
        status: 'granted',
        expires_at: '2027-10-01T12:00:00.000Z',
        created_at: '2026-10-01T12:00:00.000Z',
      },
      {
        key: 'CHATPARSER-LIFETIME',
        benefit_id: BENEFIT_ID,
        status: 'granted',
        expires_at: null,
        created_at: '2026-01-01T12:00:00.000Z',
      },
    ]);

    expect(chosen?.key).toBe('CHATPARSER-LIFETIME');
  });

  it('claimLicenseFromSessionToken retries across empty lists and aborts immediately on 401', async () => {
    const token = FAKE_SESSION_TOKEN;
    const { claimLicenseFromSessionToken } = await loadLicenseModule();

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                key: 'CHATPARSER-DELAYED',
                benefit_id: BENEFIT_ID,
                status: 'granted',
                expires_at: '2026-11-01T12:00:00.000Z',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 'granted',
            benefit_id: BENEFIT_ID,
            expires_at: '2026-11-01T12:00:00.000Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    const claimPromise = claimLicenseFromSessionToken(token);
    await vi.advanceTimersByTimeAsync(1100);
    await expect(claimPromise).resolves.toEqual({
      status: 'activated',
      key: 'CHATPARSER-DELAYED',
      expiresAt: Date.parse('2026-11-01T12:00:00.000Z'),
    });

    fetchMock.mockReset();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
    await expect(claimLicenseFromSessionToken(token)).resolves.toEqual({
      status: 'invalid_token',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
