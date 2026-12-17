import React, { useCallback, useEffect, useRef, useState } from 'react';
import { activateKey, expiryDate, isUnlocked, FREE_MESSAGE_LIMIT } from '../lib/license';
import { LicenseContext } from './licenseContextValue';

export const LicenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isPro, setIsPro] = useState(false);
  const [expires, setExpires] = useState<Date | null>(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallCount, setPaywallCount] = useState<number | null>(null);
  const pending = useRef<null | (() => void)>(null);

  const refresh = useCallback(async () => {
    const unlocked = await isUnlocked();
    setIsPro(unlocked);
    setExpires(unlocked ? expiryDate() : null);
    return unlocked;
  }, []);

  useEffect(() => {
    let cancelled = false;
    isUnlocked().then((unlocked) => {
      if (cancelled) return;
      setIsPro(unlocked);
      setExpires(unlocked ? expiryDate() : null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const guardExport = useCallback(
    (messageCount: number, run: () => void) => {
      if (messageCount <= FREE_MESSAGE_LIMIT || isPro) {
        run();
        return;
      }
      pending.current = run;
      setPaywallCount(messageCount);
      setPaywallOpen(true);
    },
    [isPro]
  );

  const openPaywall = useCallback((messageCount?: number) => {
    setPaywallCount(messageCount ?? null);
    setPaywallOpen(true);
  }, []);

  const closePaywall = useCallback(() => {
    pending.current = null;
    setPaywallOpen(false);
    setPaywallCount(null);
  }, []);

  const redeem = useCallback(
    async (key: string) => {
      const ok = await activateKey(key);
      if (!ok) return false;
      await refresh();
      setPaywallOpen(false);
      setPaywallCount(null);
      const run = pending.current;
      pending.current = null;
      run?.();
      return true;
    },
    [refresh]
  );

  return (
    <LicenseContext.Provider
      value={{
        isPro,
        expires,
        paywallOpen,
        paywallCount,
        freeLimit: FREE_MESSAGE_LIMIT,
        guardExport,
        openPaywall,
        closePaywall,
        redeem,
        refresh,
      }}
    >
      {children}
    </LicenseContext.Provider>
  );
};
