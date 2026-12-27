<div align="center">

<img src="./public/Gemini_Generated_Image_02df2dc913f74372.png" alt="Open-KapitalWerk | WPMS Banner" width="100%" />

# Open-KapitalWerk | WPMS

**Open-Source Wallet & Portfolio Management System** by **appByme Developers**

[![License: MIT](https://img.shields.io/badge/License-MIT-5628D9.svg)](./LICENSE)
[![Live App](https://img.shields.io/badge/Live_App-Try_Online-5628D9?logo=cloudflare&logoColor=white)](https://kapitalwerk.appbyme.workers.dev)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0f172a)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Cloudflare Workers + D1](https://img.shields.io/badge/Cloudflare-Workers_%2B_D1-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-10B981)](#tech-stack--project-structure)

`license: MIT` · `zero-telemetry` · `self-hostable` · `local-first-or-cloudflare` · `react` · `typescript` · `cloudflare-d1`

<p>
  <strong>English</strong> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.de.md">Deutsch</a>
</p>

</div>

---

## Try the Live Hosted App

Want to test **KapitalWerk | WPMS** before downloading or self-hosting?

- **Hosted Live Preview:** **[https://kapitalwerk.appbyme.workers.dev](https://kapitalwerk.appbyme.workers.dev)**
- Create your own private account or sign in to explore **Dashboard analytics**, **Dual Wallets**, **4-Step Trade Scaling**, and **Scheduled Assets & Liabilities** directly in your browser.

---

## Live Preview & Walkthrough

<div align="center">
  <img src="./public/vids/kapitalwerk-demo.gif" alt="Open-KapitalWerk | WPMS 15-Second Walkthrough" width="100%" />
</div>

<details open>
<summary><strong>UI Screenshots — Dashboard, Dual Wallet, Portfolio, Accounts & Installer</strong></summary>
<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/dashboard.png" alt="Dashboard Analytics" width="100%" /><br />
      <strong>Dashboard Analytics</strong> — Capital allocation, P&L & step utilization
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/wallet.png" alt="Dual Wallet" width="100%" /><br />
      <strong>Dual Wallet</strong> — Financial Wallet & Portfolio Wallet ledger
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/portfolio.png" alt="Portfolio 4-Step Scaling" width="100%" /><br />
      <strong>Portfolio 4-Step Scaling</strong> — Weighted averages & exact break-even
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/accounts.png" alt="Accounts & Scheduler" width="100%" /><br />
      <strong>Accounts & Scheduler</strong> — Recurring Assets/Liabilities & live profit sync
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/installer-splash.png" alt="Electron Installer Splash" width="100%" /><br />
      <strong>Installer Splash</strong> — Branded Electron desktop launcher & Diamond loader
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/installer-wizard.png" alt="Setup Wizard Infrastructure" width="100%" /><br />
      <strong>Setup Wizard</strong> — Local (5-Step) or Cloudflare Cloud (7-Step) setup
    </td>
  </tr>
</table>

</details>

---

## Overview

**Open-KapitalWerk | WPMS** is a free, open-source, self-hostable **Wallet & Portfolio Management System** designed to unify personal cashflow tracking, dual-wallet capital allocation, recurring asset/liability scheduling, and disciplined multi-step trade sizing in one cohesive workspace.

Run it **100% locally** on your machine with an auto-generated SQLite/D1 environment and a double-click Desktop shortcut, or deploy it directly to **your own Cloudflare Workers + D1 account** through the built-in browser Setup Wizard — with **zero hardcoded keys** and **zero developer telemetry**.

---

## Problems This App Solves

1. **All-In-One Cash + Portfolio Disconnection**
   Most portfolio trackers ignore where trading capital comes from, and most expense trackers ignore active investment scaling. WPMS connects your **Financial Wallet** (income, expenses, recurring cashflows) directly to your **Portfolio Wallet** (invested capital and realized profits).
2. **Undisciplined Position Sizing & Fee Blindness**
   Instead of guessing averages in spreadsheets, every stock/trade enforces structured buying steps, `Hold`-status execution locking, dynamic weighted averages, and **Exact Break-Even** targets that account for both buy and sell fees/taxes (`%` or fixed currency).
3. **Missed Recurring Cashflows & Silent Edits**
   Scheduled assets (salary, dividends, rent) and liabilities (EMIs, subscriptions, bills) credit or deduct automatically on schedule, send **8-hour advance reminders** + **execution confirmations** (Email + PWA Push), and maintain a full per-entry edit audit log.
4. **Workspace Data Bleed & Lock-In SaaS Privacy Risks**
   Every Workspace keeps isolated currencies, step allocation percentages, fees, wallets, and accounts under per-user authenticated accounts hosted strictly on **your** machine or **your** Cloudflare D1 database.

---

## How the Core Logic Works

### 1. Dual-Wallet Capital Flow

<div align="center">
  <img src="./public/Gemini_Generated_Image_d2d014cba474b4f7.png" alt="Dual-Wallet Capital Flow Diagram" width="100%" />
</div>

- **Financial Wallet:** Your primary cash ledger. Initial deposits, scheduled Asset credits, and Liability debits update this balance automatically.
- **Portfolio Wallet:** Dedicated investment capital pool. You must first transfer funds from the **Financial Wallet** into the **Portfolio Wallet** before assigning buying capital to a trade.
- **Withdrawing Profits:** Withdrawing available cash from the **Portfolio Wallet** moves money back into your **Financial Wallet** and logs a matching realized income entry in **Accounts -> Assets**.

### 2. Multi-Step Trade Sizing & Fee Engine

<div align="center">
  <img src="./public/Gemini_Generated_Image_8012166927a8de91.png" alt="Deterministic Trade Math (Per Row)" width="100%" />
</div>

Each trade in **Portfolio** follows deterministic math computed cleanly per row:
- **Preset 4-Step Scaling (Editable):** Default weights `[10%, 20%, 30%, 40%]` triggered across pullback drops `[0%, -7%, -15%, -25%]` from Entry Price $P_1$ — plus unlimited custom buying & selling steps.
- **Status Gate:** Buying steps are locked until the trade status is set to **`Hold`** so capital is only committed deliberately.
- **Live Averages & Exact Break-Even:** Ticking multiple buying steps computes total bought capital, total shares held, weighted average entry price, and the exact gross break-even price after **both** Buy Charges and Sell Charges (configurable as `%` or fixed currency amounts per workspace).
- **Safe Unassignment:** Selling, deleting, or resetting unexecuted trades returns assigned capital back to the **Portfolio Wallet** cleanly.

### 3. Automated Cashflow Scheduler & Notifications

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a.png" alt="Recurring Scheduler & Execution" width="100%" />
</div>

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a%20(1).png" alt="Two-Stage Alert & Notification Flow" width="100%" />
</div>

- Runs locally in the browser session and globally every 15 minutes (`*/15 * * * *`) on Cloudflare Workers (`worker/index.ts`).
- Supports **Daily**, **Weekly**, **Monthly**, **Half-Yearly (6M)**, and **Yearly** schedules with exact date & time pickers.
- When notifications are enabled on an Asset or Liability, sends **two alerts**:
  1. **8-Hour Pre-Alert** before credit/debit execution.
  2. **Execution Confirmation** once credited/deducted — delivered via **Brevo / Mailjet** branded HTML emails and/or **VAPID Web Push** mobile notifications (even when the installed PWA is closed).

### 4. Authentication & Workspace Isolation

<div align="center">
  <img src="./public/Gemini_Generated_Image_576112afc674e92c.png" alt="Authentication & Workspace Isolation" width="100%" />
</div>

- Per-user accounts (`0002_auth_users.sql`) secured with **PBKDF2 password hashing** and `HttpOnly` session cookies (`kw_session`).
- Each user can maintain multiple completely isolated **Workspaces** with independent currencies (`$`, `₹`, `€`, `£`, `¥`), step percentages, fee modes, wallets, accounts, and trade tables.

---

## Pages & Feature Guide

| Page | Purpose & Key Capabilities |
| :--- | :--- |
| **Setup Wizard** *(First Run)* | Adaptive browser installer (**Infrastructure Choice**: Local 5-step or Cloudflare 7-step) covering **Credits**, **Terms/Privacy Accordions**, **Email & Push**, and inline step-by-step **Local Setup** or **Cloudflare Workers + D1 Deploy** — creates a Desktop shortcut + Installed Apps entry or publishes live to `*.workers.dev`. |
| **Auth & Onboarding** | Private `Create Account` / `Sign In` screen followed by step-by-step Workspace creation (profile, icon, currency, optional starting Financial Wallet balance). |
| **Dashboard** | High-level analytics view with KPI summary cards, **Cumulative Net Profit** area chart, **Realized P&L by Trade** bar chart, and **Buying Steps Utilization** breakdown for `Hold` trades. |
| **Wallet** | Dual sub-tabs (**Financial Wallet** & **Portfolio Wallet**) featuring a privacy toggle (`•` mask/reveal), instant deposit (`+`), Financial-to-Portfolio transfers, profit withdrawals, and a filterable ledger with edit & audit-history drawers. |
| **Accounts** | Track recurring & one-time **Assets** and **Liabilities**, view a live **Investment Profits** card synced from Portfolio, switch horizons (**All**, **Daily**, **Weekly**, **Monthly**, **6M**, **Yearly**), trigger email/push alerts, and inspect full edit history (`i`) per entry. |
| **Portfolio** | Structured trading sheet with status management (`Hold`, `Target`, `Sold`, etc.), expandable buying & selling steps, custom step insertion, live weighted average & break-even metrics, and formula visibility toggle. |
| **Settings** | Customize Workspace name, icon, currency, 4-step percentages, and Buy/Sell tax/charges (`%` or flat currency); manage **User Profile** (name, email, password reset); hold-to-logout; and hold-to-clear tab data or permanently delete your account. |

---

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended) and `npm`

### Run the Interactive Installer

#### Windows (Recommended — Standalone `.exe` Installer)
1. Download **`Open-KapitalWerk-WPMS-Setup.exe`** directly from **[GitHub Releases](../../releases/latest)**.
2. Double-click **`Open-KapitalWerk-WPMS-Setup.exe`** and complete the full onboarding right inside the custom KapitalWerk installer window — no terminal commands or manual setup needed:
   - Choose your **Installation Folder** and copy method (**Bundled Offline Package** packed inside the `.exe`, or **Clone from GitHub**).
   - Pick your built-in setup mode right inside onboarding: **Local Workstation (`5 Steps`, `localhost:8787` + Desktop shortcut)** or **Cloudflare Cloud Setup (`7 Steps`, `*.workers.dev` + D1)**.

#### macOS / Linux (From Source)
```bash
npm install
npm run dev -- --open
```

The Setup Wizard opens inside the Windows `.exe` installer (or automatically at `http://localhost:5173/` on macOS/Linux) and guides you through:
1. **Choose Infrastructure** — Pick **Local Workstation (5 Steps)** (`http://localhost:8787`, no cloud credentials needed) or **Cloudflare Cloud Infrastructure (7 Steps)** (`*.workers.dev` + Cloudflare D1).
2. **Credits & Terms** — Attribution to **appByme Developers** ([Support Us](https://apps-by-me.netlify.app/cookie)) plus expandable MIT License, Financial Disclaimer, and Zero-Telemetry Privacy Policy accordions.
3. **Email & Push Notifications *(Optional)*** — Enter optional Brevo / Mailjet & Web Push keys, or skip (the wizard and app clearly notify you when no email provider is configured so only browser/PWA phone alerts run).
4. **Local Setup or Cloudflare Deploy** —
   - **Local mode:** Builds assets, applies local SQLite/D1 migrations, creates a double-click Desktop **KapitalWerk WPMS** shortcut, registers Windows Installed Apps, and starts `http://localhost:8787`.
   - **Cloudflare mode:** Deploys your Worker, provisions/migrates your Cloudflare D1 database, uploads secrets, and opens your live `*.workers.dev` site.

---

## Tech Stack & Project Structure

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Recharts, Hugeicons
- **Backend / Edge Runtime:** Cloudflare Workers (`worker/index.ts`) + Cloudflare D1 (`migrations/0001`–`0004`)
- **PWA:** Service worker (`public/sw.js`), Web App Manifest (`public/manifest.webmanifest`), iOS & Android Add-to-Home-Screen prompts
- **Installer Engine:** Vite dev middleware (`vite.config.ts` + `scripts/setup-engine.mjs`)

```text
Open-Kapitalwerk-WPMS/
├── migrations/                  # Cloudflare D1 SQL schemas (portfolio, auth, email logs, push)
├── installer/                   # Standalone Windows Electron installer source & Build-Installer.bat
├── public/                      # Logos, PWA icons, manifest, service worker
├── scripts/setup-engine.mjs     # Local & Cloudflare Workers/D1 automated setup middleware
├── src/
│   ├── components/              # Dashboard, Wallet, Accounts, Portfolio, Settings, Wizards
│   ├── context/                 # PmsContext, RightPanelContext, DialogContext, ToastContext
│   └── utils/                   # Trade calculations, scheduler math, notifications
├── worker/index.ts              # Auth, D1 state sync, Web Push & cron email/push scheduler
├── Setup-KapitalWerk.bat        # Windows one-click launcher for the Setup Wizard
├── Uninstall-KapitalWerk.bat    # Windows local uninstaller & setup reset script
└── LICENSE                      # MIT License
```

---

## Uninstalling, Resetting & Deleting Data

Depending on how you installed or want to remove **Open-KapitalWerk | WPMS**:

1. **Remove Local Windows Installation & Desktop Shortcut**
   - Open **Windows Settings → Apps → Installed apps** and select **Open-KapitalWerk | WPMS → Uninstall**, **or**
   - Double-click **`Uninstall-KapitalWerk.bat`** in the project folder.
   - This stops the local port `8787` server, removes the Desktop shortcut (`KapitalWerk WPMS.lnk`), deletes `.wrangler/` local database storage, removes `.setup-state.json` / `.setup-secrets.json` / `.dev.vars` / launcher scripts, and unregisters the Windows Installed Apps entry. Afterward you can delete the project folder cleanly.
2. **Delete Account or Tab Data Inside the App**
   - Go to **Settings → Clear Data** (for tab-wise / full workspace reset) or **Settings → User Profile → Delete Account Permanently**.
3. **Remove Cloudflare Deployment**
   - Delete the Worker (`npx wrangler delete`) and D1 database (`npx wrangler d1 delete kapitalwerk-pms-db`) from your Cloudflare Dashboard or CLI.

---

## Security & Privacy Notes

- **Never commit secrets:** `.dev.vars`, `.setup-secrets.json`, `.setup-state.json`, and `start-local.bat` are excluded via [.gitignore](./.gitignore).
- **Zero telemetry:** All data, tokens, and credentials remain strictly inside your local environment or your own Cloudflare account.

---

## Credits & Support

Built and open-sourced by **appByme Developers**.

If Open-KapitalWerk | WPMS helps streamline your investments and cashflows, consider supporting ongoing development:
- **[Support appByme Developers](https://apps-by-me.netlify.app/cookie)**

---

## Shoutout & Special Thanks

<table width="100%">
  <tr>
    <td width="75%" valign="middle">
      <h3>Powered by Google, Antigravity IDE &amp; Gemini (Helium &amp; Hydrogen)</h3>
      <p>
        A huge shoutout &amp; special thanks to <strong>Google</strong>, <strong>Antigravity</strong>, and <strong>Gemini</strong> for seamlessly supporting the entire build of <strong>Open-KapitalWerk | WPMS</strong> — pairing <strong>raw hand-coding</strong> with <strong>Antigravity</strong> as our primary <strong>IDE and coding agent</strong> for <strong>brainstorming, development, and end-to-end testing</strong>, powered by the <strong>Helium</strong> and <strong>Hydrogen</strong> models running at <strong>High–ExtraHigh</strong> reasoning.
      </p>
      <ul>
        <li><strong>Antigravity (IDE &amp; Coding Agent)</strong> — Used for architecture brainstorming, iterative development alongside raw hand-coding, interactive browser testing, edge debugging, and Electron installer workflows</li>
        <li><strong>Gemini (Helium &amp; Hydrogen — High to ExtraHigh)</strong> — AI-assisted engineering, break-even &amp; step-scaling formula verification, multi-language localization, and continuous problem-solving</li>
        <li><strong>Google</strong> — Cloud &amp; web platform ecosystem, PWA standards, and AI developer infrastructure</li>
      </ul>
    </td>
    <td width="25%" align="center" valign="middle">
      <p align="center">
        <img src="./public/shoutouts/google-circle.png" alt="Google" width="68" />
        &nbsp;
        <img src="./public/shoutouts/antigravity-circle.png" alt="Antigravity" width="68" />
        <br /><br />
        <img src="./public/shoutouts/gemini-circle.png" alt="Gemini" width="68" />
      </p>
      <sub><b>Google &bull; Antigravity &bull; Gemini</b></sub>
    </td>
  </tr>
</table>

---

## License

Released under the **[MIT License](./LICENSE)** — Copyright (c) 2026 appByme Developers.
