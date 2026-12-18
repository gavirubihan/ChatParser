# Threat Model — ChatParser (`chatparser.online`)

> **Draft for owner review.** Captures the trust boundaries, security invariants, and audit scope for ChatParser.

## 1. System Summary

ChatParser is a client-side Progressive Web App (React + TypeScript + Vite) hosted statically on Vercel. It parses user-supplied WhatsApp exports (`.txt` and `.zip`), stores parsed sessions in browser IndexedDB, and generates multi-page A4 PDFs locally on the device. There is no ChatParser backend or database.

External third-party integrations:
- **Polar.sh (`api.polar.sh` / `sandbox-api.polar.sh`)**: merchant-of-record checkout (hosted externally) and browser license-key validation / checkout session claiming (`/thanks`).
- **Google Analytics (GA4) & Microsoft Clarity**: usage analytics (consent-gated; Clarity disabled on private chat and token routes).
- **A-Ads (`acceptable.a-ads.com`)**: cookie-free sandboxed ad iframe shown to non-Pro visitors (removed for Pro users).
- **Web3Forms (`api.web3forms.com`)**: optional user feedback submission.

## 2. Principals & Trust Levels

| Principal | Trust Level | Capabilities |
|---|---|---|
| Browser visitor / user | Trusted for own device, untrusted for Pro entitlement | Uploads local exports, enters license keys, manages local IndexedDB & cookie consent |
| Third-party chat export / sender | Untrusted input | Supplies arbitrary message text, attachment filenames, `.zip` archives, `.vcf` contacts, and external URLs |
| Third-party analytics / ad script | Partially trusted / Third-party origin | Runs in page/iframe subject to CSP, `sandbox`, `Referrer-Policy`, and `data-clarity-mask` |
| Polar customer portal API | Trusted authority for license grants | Issues keys and returns validation state (`granted`, `expires_at`, `benefit_id`) |

## 3. Assets

1. **Private WhatsApp chat history & media** (messages, sender/group names, attachments, personal notes, bookmarks) in browser RAM and IndexedDB.
2. **Polar `customer_session_token` (`polar_cst_...`)** appended to `/thanks` query string after checkout.
3. **Pro license key & cached unlock state** in `localStorage` (`cp_license_*`).

## 4. Core Security Invariants

1. **Zero chat exfiltration**: Message text, chat names, media blobs, bookmarks, and notes must never be transmitted in `fetch` requests, `document.title`, referrer headers, URL paths/queries, or unmasked analytics recordings.
2. **Consent & sensitive-route isolation**: Google Analytics (analytics storage) and Microsoft Clarity must not run when cookie consent is `declined`; Clarity must never initialize on `/chat*` or `/thanks`.
3. **One-time checkout token isolation**: `customer_session_token` on `/thanks` must be stripped synchronously by `public/token-guard.js` before analytics scripts load, retained only in closure memory (`__cpConsumeCheckoutToken`), never logged/cached by the Service Worker, and exchanged under `Referrer-Policy: no-referrer`.
4. **Fail-closed benefit allowlist**: License checks must reject keys whose `benefit_id` is outside configured Pro benefits or whose `VITE_POLAR_BENEFIT_ID_*` allowlist is empty, and must clear cached keys on `400`/`403`/`404`, expired `expires_at`, or non-`granted` status.
5. **Untrusted archive & parser safety**: Uploaded `.txt`/`.zip`/`.vcf` files must never inject HTML/script sinks, mint unsafe `blob:` MIME types (`.svg`/`.html` → `application/octet-stream`), inject arbitrary `tel:`/`mailto:` parameters, or exhaust memory/stack via unbounded ZIP entries or `Math.min(...arr)` spreads.

## 5. Audit Priorities

### Wanted
- Any path leaking chat content, chat/session names, or `polar_cst_*` tokens to third-party scripts, analytics, Service Worker caches, or `Referer` headers.
- DOM XSS, unsafe URI scheme handling, prototype pollution, or ZIP/parser resource-exhaustion bugs reachable from `.txt`, `.zip`, `.vcf`, or URL inputs.
- License state flaws where expired, revoked, rotated, or wrong-benefit keys remain valid when online.

### Not Wanted
- **Client-side paywall bypass**: Modifying browser JavaScript, `localStorage`, or cloning the open-source repo to unlock >1,000-message PDF exports on one's own device is an accepted client-side limitation until/unless server-side verification is introduced.
- **Public Vite config identifiers**: `VITE_POLAR_ORG_ID`, `VITE_POLAR_BENEFIT_ID_*`, `VITE_POLAR_CHECKOUT_URL_*`, and `VITE_WEB3FORMS_KEY` are intentionally public client values (Polar OAT secrets must never appear).
- **Build/dev-only advisories** (`sharp`, `puppeteer-core`, `workbox-build`) that are never shipped in the client bundle, unless triggered on untrusted input during build.

## 6. Verification

Run locally after security changes:
- `pnpm exec tsc -b`
- `pnpm test`
- `pnpm exec vite build` (do not run `pnpm build` unless testing prerender + IndexNow)
