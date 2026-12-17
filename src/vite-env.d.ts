/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_POLAR_API_BASE: string;
  readonly VITE_POLAR_ORG_ID: string;
  readonly VITE_POLAR_BENEFIT_ID: string;
  readonly VITE_POLAR_CHECKOUT_URL: string;
  readonly VITE_AADS_UNIT_ID?: string;
  readonly VITE_GA_ID?: string;
  readonly VITE_FORMSPREE_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
