<div align="center">

<img src="public/readme-banner.svg" width="100%" alt="ChatParser: your chats, readable again" />

<br /><br />

[![Launch app](https://img.shields.io/badge/Launch_ChatParser-00a884?style=for-the-badge&logo=rocket&logoColor=white)](https://chatparser.online)
[![How it works](https://img.shields.io/badge/Quick_Start-0b3b2e?style=for-the-badge)](#quick-start)
[![Run locally](https://img.shields.io/badge/Run_Locally-1f2937?style=for-the-badge&logo=github)](#development)

![React 19](https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA_Ready-5A0FC8?style=flat-square&logo=pwa&logoColor=white)

### `0 bytes of chat uploaded` · `500k+ messages` · `1-file A4 PDF`

<img src="public/chatparser_preview.webp" width="100%" alt="ChatParser landing page" />

</div>

---

## Overview

WhatsApp lets you export a chat, but what you get is a raw text file or a ZIP that is hard to read. ChatParser turns it into a fast, searchable interface that feels familiar, with your media in place.

<div align="center">
<img src="public/chatparser_chat_preview.webp" width="100%" alt="ChatParser chat viewer" />
</div>

## Features

<table>
<tr>
<td width="25%" align="center" valign="top">
<h3>🔒</h3>
<b>Private by design</b><br /><sub>Parsed and stored on your device. No uploads.</sub>
</td>
<td width="25%" align="center" valign="top">
<h3>⚡</h3>
<b>Built for big chats</b><br /><sub>Virtualized rendering for 500k+ messages.</sub>
</td>
<td width="25%" align="center" valign="top">
<h3>🖼️</h3>
<b>Full media</b><br /><sub>Images, video, audio and documents in place.</sub>
</td>
<td width="25%" align="center" valign="top">
<h3>🔍</h3>
<b>Smart search</b><br /><sub>Instant text search with date and type filters.</sub>
</td>
</tr>
<tr>
<td width="25%" align="center" valign="top">
<h3>🔖</h3>
<b>Bookmarks & notes</b><br /><sub>Private notes, grouped into collections.</sub>
</td>
<td width="25%" align="center" valign="top">
<h3>✅</h3>
<b>Bulk actions</b><br /><sub>Multi-select to bookmark, note or hide, with undo.</sub>
</td>
<td width="25%" align="center" valign="top">
<h3>🌓</h3>
<b>Themes</b><br /><sub>Light and dark, following your system.</sub>
</td>
<td width="25%" align="center" valign="top">
<h3>📱</h3>
<b>Installable PWA</b><br /><sub>Works offline and accepts shared files.</sub>
</td>
</tr>
</table>

## Quick start

1. **Export** a chat in WhatsApp: **Menu → More → Export chat**.
2. Choose **Include media** to get a `.zip` file (recommended).
3. **Drop** the `.zip` or `.txt` file into [ChatParser](https://chatparser.online).
4. **Browse**, search and, if you like, export to PDF.

## PDF export

A browser-based WhatsApp to PDF converter. Open **Export PDF** from the header (or the mobile `⋮` menu / selection bar), choose your options and check the live page 1 preview.

| Option | Choices |
| :--- | :--- |
| **Range** | All, last 1,000, last 7 or 30 days, custom dates, one participant, selected messages |
| **Theme** | Classic, Dark, Eco print (ink-saving) |
| **Quality** | Compact (1.5x), Standard (2x), High (2.75x) |
| **Include** | Photos and stickers, chat header, system messages, personal notes, wallpaper |

Pages are rendered one at a time to keep memory use low. Desktop Chromium streams the file straight to disk; mobile, Safari and Firefox use a Blob fallback.

### Free and Pro

| | Free | Pro |
| :--- | :---: | :---: |
| View and search chats of any size | ✓ | ✓ |
| PDF export up to 1,000 messages | ✓ | ✓ |
| PDF export above 1,000 messages | | ✓ |

Pro is a one-time pass, with no auto-renewal: **$1.49 for 1 month** or **$14.99 for 1 year**.

## Privacy

```mermaid
flowchart LR
    A[WhatsApp export] --> B[Parser]
    subgraph Device[Your device]
        B --> C[(IndexedDB)]
        C --> D[Viewer]
        D --> E[PDF engine]
    end
    K[Pro license key] -. validation only .-> P[Polar API]
```

Your chat content never leaves your device. Pro license keys are validated against Polar's public API, and no chat data is sent with them. See [THREAT-MODEL.md](THREAT-MODEL.md) for more.

## Tech stack

| Layer | Technology |
| :--- | :--- |
| UI | [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/) |
| Build | [Vite 8](https://vitejs.dev/) |
| Storage and parsing | [idb](https://github.com/jakearchibald/idb), [JSZip](https://stuk.github.io/jszip/) |
| Virtualization | [Virtua](https://github.com/inokawa/virtua) |
| PDF | Custom zero-dependency PDF 1.4 writer and Canvas renderer (`src/lib/pdf/`) |
| PWA | [Vite PWA](https://vite-pwa-org.netlify.app/), Share Target API |
| Hosting | [Vercel](https://vercel.com/) |

## Development

```bash
git clone https://github.com/gavirubihan/ChatParser.git
cd ChatParser
pnpm install
pnpm dev      # start the dev server
pnpm build    # production build
```

<details>
<summary><strong>Environment variables</strong></summary>

<br />

Set these public values in `.env.local` (see `.env.example`):

| Variable | Description |
| :--- | :--- |
| `VITE_POLAR_API_BASE` | `https://sandbox-api.polar.sh/v1` (dev/preview) or `https://api.polar.sh/v1` (production) |
| `VITE_POLAR_ORG_ID` | Public Polar organization UUID |
| `VITE_POLAR_BENEFIT_ID_MONTH` | License Keys benefit UUID for the 1-month pass (comma-separated IDs accepted) |
| `VITE_POLAR_BENEFIT_ID_YEARLY` | Optional separate benefit UUID for the 1-year pass |
| `VITE_POLAR_CHECKOUT_URL_MONTH` | Checkout link for the 1-month pass |
| `VITE_POLAR_CHECKOUT_URL_YEARLY` | Checkout link for the 1-year pass |

> [!CAUTION]
> Never put a Polar access token (`polar_oat_...`) in a `VITE_*` variable or commit it to the repository.

</details>

<details>
<summary><strong>Switching from sandbox to live</strong></summary>

<br />

1. **Preview and development** use the sandbox API, with IDs and checkout links from `https://sandbox.polar.sh`.
2. **Production** uses the live API, with the recreated organization ID, benefit IDs and checkout links from `https://polar.sh`.
3. Set the checkout success URL to `https://chatparser.online/thanks`.

</details>

<details>
<summary><strong>Known limitations</strong></summary>

<br />

- **Client-side paywall:** the check can be bypassed by modifying the JavaScript or forking the repo. A serverless validation step would be needed to prevent this.
- **Revocation delay:** page-load checks cache valid keys for up to 1 hour, with up to 30 days of offline grace (unless `expires_at` is reached). Every Pro export re-checks with Polar when reachable.
- **Payments:** Polar supports cards, Apple Pay, Google Pay and Stripe-supported local methods, but not PayPal.

</details>

---

<div align="center">

**Built for privacy and memories.**

[Live site](https://chatparser.online) · [neovise.me](https://neovise.me)

<sub>© 2026 ChatParser · Owned by neovise.me · Last updated December 2026<br />
Not affiliated with or endorsed by WhatsApp or Meta.</sub>

</div>