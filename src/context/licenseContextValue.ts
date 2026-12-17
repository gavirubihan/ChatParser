import { createContext, useContext } from 'react';

export interface LicenseCtx {
  isPro: boolean;
  expires: Date | null;
  paywallOpen: boolean;
  paywallCount: number | null;
  freeLimit: number;
  guardExport: (messageCount: number, run: () => void) => void;
  openPaywall: (messageCount?: number) => void;
  closePaywall: () => void;
  redeem: (key: string) => Promise<boolean>;
  refresh: () => Promise<boolean>;
}

export const LicenseContext = createContext<LicenseCtx | null>(null);

export const useLicense = (): LicenseCtx => {
  const ctx = useContext(LicenseContext);
  if (!ctx) {
    throw new Error('Wrap the app in <LicenseProvider>');
  }
  return ctx;
};
