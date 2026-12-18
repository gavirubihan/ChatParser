import { createContext, useContext } from 'react';

export interface LicenseCtx {
  isPro: boolean;
  expires: Date | null;
  paywallOpen: boolean;
  paywallCount: number | null;
  freeLimit: number;
  canExportLastFree: boolean;
  guardExport: (messageCount: number, run: () => void, onExportLastFree?: () => void) => void;
  openPaywall: (messageCount?: number, onExportLastFree?: () => void) => void;
  closePaywall: () => void;
  redeem: (key: string) => Promise<boolean>;
  triggerExportLastFree: () => void;
  refresh: (options?: { force?: boolean }) => Promise<boolean>;
}

export const LicenseContext = createContext<LicenseCtx | null>(null);

export const useLicense = (): LicenseCtx => {
  const ctx = useContext(LicenseContext);
  if (!ctx) {
    throw new Error('Wrap the app in <LicenseProvider>');
  }
  return ctx;
};
