import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  activateKey,
  expiryDate,
  hasActiveCachedLicense,
  isUnlocked,
  FREE_MESSAGE_LIMIT,
} from '../lib/license';
import { LicenseContext } from './licenseContextValue';

export const LicenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isPro, setIsPro] = useState<boolean>(() => hasActiveCachedLicense());
  const [expires, setExpires] = useState<Date | null>(() =>
    hasActiveCachedLicense() ? expiryDate() : null
  );
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallCount, setPaywallCount] = useState<number | null>(null);
  const [canExportLastFree, setCanExportLastFree] = useState(false);
  const pending = useRef<null | (() => void)>(null);
  const lastFreeAction = useRef<null | (() => void)>(null);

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
    (messageCount: number, run: () => void, onExportLastFree?: () => void) => {
      if (messageCount <= FREE_MESSAGE_LIMIT || isPro) {
        run();
        return;
      }
      pending.current = run;
      lastFreeAction.current = onExportLastFree ?? null;
      setCanExportLastFree(Boolean(onExportLastFree));
      setPaywallCount(messageCount);
      setPaywallOpen(true);
    },
    [isPro]
  );

  const openPaywall = useCallback((messageCount?: number, onExportLastFree?: () => void) => {
    lastFreeAction.current = onExportLastFree ?? null;
    setCanExportLastFree(Boolean(onExportLastFree));
    setPaywallCount(messageCount ?? null);
    setPaywallOpen(true);
  }, []);

  const closePaywall = useCallback(() => {
    pending.current = null;
    lastFreeAction.current = null;
    setCanExportLastFree(false);
    setPaywallOpen(false);
    setPaywallCount(null);
  }, []);

  const triggerExportLastFree = useCallback(() => {
    pending.current = null;
    const action = lastFreeAction.current;
    lastFreeAction.current = null;
    setCanExportLastFree(false);
    setPaywallOpen(false);
    setPaywallCount(null);
    action?.();
  }, []);

  const redeem = useCallback(
    async (key: string) => {
      const ok = await activateKey(key);
      if (!ok) return false;
      await refresh();
      lastFreeAction.current = null;
      setCanExportLastFree(false);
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
        canExportLastFree,
        guardExport,
        openPaywall,
        closePaywall,
        redeem,
        triggerExportLastFree,
        refresh,
      }}
    >
      {children}
    </LicenseContext.Provider>
  );
};
