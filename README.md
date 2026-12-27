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

Want to try **KapitalWerk | WPMS** before downloading or setting it up on your own machine?

- **Hosted Live App:** **[https://kapitalwerk.appbyme.workers.dev](https://kapitalwerk.appbyme.workers.dev)**
- Sign up with your own account and test the **Dashboard**, **Dual Wallets**, **4-Step Trade Scaling**, and **Scheduled Assets & Liabilities** right in the browser.

---

## Live Preview & Walkthrough

<div align="center">
  <img src="./public/vids/kapitalwerk-demo.gif" alt="Open-KapitalWerk | WPMS 15-Second Walkthrough" width="100%" />
</div>

<details open>
<summary><strong>UI Screenshots: Dashboard, Dual Wallet, Portfolio, Accounts & Installer</strong></summary>
<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/3.dashboard.png" alt="Dashboard Analytics" width="100%" /><br />
      <strong>Dashboard Analytics</strong>: Capital allocation, P&L & step utilization
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/4.wallet.png" alt="Dual Wallet" width="100%" /><br />
      <strong>Dual Wallet</strong>: Financial Wallet & Portfolio Wallet ledger
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/6.portfolio.png" alt="Portfolio 4-Step Scaling" width="100%" /><br />
      <strong>Portfolio 4-Step Scaling</strong>: Weighted averages & exact break-even
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/5.accounts.png" alt="Accounts & Scheduler" width="100%" /><br />
      <strong>Accounts & Scheduler</strong>: Recurring Assets/Liabilities & live profit sync
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/1.installer-splash.png" alt="Electron Installer Splash" width="100%" /><br />
      <strong>Installer Splash</strong>: KapitalWerk desktop launcher & diamond loader
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/2.installer-wizard.png" alt="Setup Wizard Infrastructure" width="100%" /><br />
      <strong>Setup Wizard</strong>: Local (5-Step) or Cloudflare Cloud (7-Step) setup
    </td>
  </tr>
</table>

</details>

---

## Overview

**Open-KapitalWerk | WPMS** is a free, open-source **Wallet & Portfolio Management System** you can run yourself. It brings daily cashflow tracking, dual-wallet transfers, recurring income/bills, and step-by-step stock buying rules together in one place.

You can run it **100% locally** on your PC with a local SQLite/D1 database and a double-click Desktop shortcut, or host it for free on **your own Cloudflare Workers + D1 account** using the built-in Setup Wizard. No hardcoded API keys and zero telemetry.

---

## Problems This App Solves

1. **Cash and Portfolio Tracking Live in Separate Apps**
   Most stock trackers have no idea where your buying cash comes from, and most expense trackers ignore active trades. WPMS links your **Financial Wallet** (income, expenses, recurring bills) directly to your **Portfolio Wallet** (trading funds and realized profits).
2. **Guessing Position Sizes and Forgetting Fees**
   Instead of doing manual math in spreadsheets, each trade tracks fixed buying steps, locks buying steps behind the `Hold` status, calculates live weighted averages, and shows the **exact break-even price** after both buy and sell charges (`%` or flat amount).
3. **Forgotten Bills and Unclear Balance Changes**
   Scheduled assets (salary, dividends, rent) and liabilities (EMIs, subscriptions, bills) run on time automatically, send **8-hour reminders** plus **execution confirmations** (Email and PWA Push), and save a full edit log for every item.
4. **Mixed Workspace Data and Cloud Lock-In**
   Every Workspace keeps its own currency, step weights, charges, wallets, accounts, and trades separated per user on **your** computer or **your** Cloudflare D1 database.

---

## How the Core Logic Works

### 1. Dual-Wallet Capital Flow

<div align="center">
  <img src="./public/Gemini_Generated_Image_d2d014cba474b4f7.png" alt="Dual-Wallet Capital Flow Diagram" width="100%" />
</div>

- **Financial Wallet:** Your main cash balance. Deposits, scheduled Asset credits, and Liability debits update this balance automatically.
- **Portfolio Wallet:** Your dedicated trading cash pool. To fund a stock trade, you first move cash from the **Financial Wallet** into the **Portfolio Wallet**.
- **Withdrawing Profits:** When you withdraw cash back from the **Portfolio Wallet**, it lands in your **Financial Wallet** and adds a matching profit entry under **Accounts -> Assets**.

### 2. Multi-Step Trade Sizing & Fee Engine

<div align="center">
  <img src="./public/Gemini_Generated_Image_8012166927a8de91.png" alt="Trade Math Per Row" width="100%" />
</div>

Every trade row in **Portfolio** calculates its numbers automatically:
- **Preset 4-Step Scaling (Editable):** Default allocations `[10%, 20%, 30%, 40%]` at price drops `[0%, -7%, -15%, -25%]` from Entry Price $P_1$, plus as many custom buy and sell steps as you want.
- **Status Gate:** Buying steps stay locked until you switch the trade status to **`Hold`**, so you never commit funds by accident.
- **Live Averages & Exact Break-Even:** Ticking buying steps updates total capital spent, total shares held, weighted average price, and the true break-even price after **both** Buy Charges and Sell Charges (`%` or flat fee per workspace).
- **Safe Unassignment:** Selling, deleting, or resetting unexecuted trades moves unused capital right back into the **Portfolio Wallet**.

### 3. Automated Cashflow Scheduler & Notifications

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a.png" alt="Recurring Scheduler & Execution" width="100%" />
</div>

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a%20(1).png" alt="Two-Stage Alert & Notification Flow" width="100%" />
</div>

- Runs inside the browser while open and every 15 minutes (`*/15 * * * *`) on Cloudflare Workers (`worker/index.ts`).
- Supports **Daily**, **Weekly**, **Monthly**, **Half-Yearly (6M)**, and **Yearly** schedules with exact date and time pickers.
- When alerts are turned on for an Asset or Liability, it sends **two notifications**:
  1. **8-Hour Pre-Alert** before the credit or debit runs.
  2. **Execution Confirmation** once credited or deducted, via **Brevo / Mailjet** HTML emails and **VAPID Web Push** on mobile/desktop (even when the PWA is closed).

### 4. Authentication & Workspace Isolation

<div align="center">
  <img src="./public/Gemini_Generated_Image_576112afc674e92c.png" alt="Authentication & Workspace Isolation" width="100%" />
</div>

- Separate user accounts (`0002_auth_users.sql`) using **PBKDF2 password hashing** and `HttpOnly` session cookies (`kw_session`).
- Each user can run multiple isolated **Workspaces** with their own currency (`$`, `₹`, `€`, `£`, `¥`), step percentages, fee rules, wallets, accounts, and trades.

---

## Pages & Feature Guide

| Page | What It Does |
| :--- | :--- |
| **Setup Wizard** *(First Run)* | Walks you through **Infrastructure Choice** (Local 5-step or Cloudflare 7-step), **Credits & Terms**, **Email/Push Keys**, and automated **Local Setup** or **Cloudflare Workers + D1 Deploy** (creates a Desktop shortcut + Windows Installed Apps entry, or publishes to `*.workers.dev`). |
| **Auth & Onboarding** | Private `Create Account` and `Sign In` screen, followed by creating your first Workspace (name, icon, currency, and optional starting balance). |
| **Dashboard** | Shows KPI summary cards, **Cumulative Net Profit** area chart, **Realized P&L by Trade** bar chart, and **Buying Steps Utilization** for active `Hold` trades. |
| **Wallet** | Splits **Financial Wallet** and **Portfolio Wallet**, includes a balance privacy mask toggle (`•`), quick deposit (`+`), wallet transfers, profit withdrawals, and a filterable ledger with edit and history drawers. |
| **Accounts** | Manages recurring and one-time **Assets** and **Liabilities**, syncs live **Investment Profits** from Portfolio, filters by **All**, **Daily**, **Weekly**, **Monthly**, **6M**, and **Yearly**, handles alerts, and keeps an edit history (`i`) per entry. |
| **Portfolio** | Full trade table with statuses (`Hold`, `Target`, `Sold`, etc.), expandable buying and selling steps, custom steps, live averages, break-even targets, and formula view toggle. |
| **Settings** | Edit Workspace name, icon, currency, 4-step percentages, and Buy/Sell charges; update User Profile (name, email, password); hold-to-logout; clear tab data or permanently delete your account. |

---

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended) and `npm`

### Run the Interactive Installer

#### Windows (Recommended: Standalone `.exe` Installer)
1. Download **`Open-KapitalWerk-WPMS-Setup.exe`** from **[GitHub Releases](../../releases/latest)**.
2. Double-click **`Open-KapitalWerk-WPMS-Setup.exe`** and finish the whole setup inside the KapitalWerk installer window (no terminal commands needed):
   - Pick your **Installation Folder** and copy method (**Bundled Offline Package** packed inside the `.exe`, or **Clone from GitHub**).
   - Pick your setup mode right inside onboarding: **Local Workstation (`5 Steps`, `localhost:8787` + Desktop shortcut)** or **Cloudflare Cloud Setup (`7 Steps`, `*.workers.dev` + D1)**.

#### macOS / Linux (From Source)
```bash
npm install
npm run dev -- --open
```

The Setup Wizard opens inside the Windows `.exe` installer (or at `http://localhost:5173/` on macOS/Linux) and handles:
1. **Choose Infrastructure:** Pick **Local Workstation (5 Steps)** (`http://localhost:8787`, no cloud account needed) or **Cloudflare Cloud Infrastructure (7 Steps)** (`*.workers.dev` + Cloudflare D1).
2. **Credits & Terms:** Attribution to **appByme Developers** ([Support Us](https://apps-by-me.netlify.app/cookie)) plus expandable MIT License, Financial Disclaimer, and Zero-Telemetry Privacy Policy sections.
3. **Email & Push Notifications *(Optional)*:** Add Brevo / Mailjet and Web Push keys, or skip (the app lets you know when no email provider is configured so only browser/PWA notifications run).
4. **Local Setup or Cloudflare Deploy:**
   - **Local mode:** Builds the app, runs local SQLite/D1 migrations, adds a double-click Desktop **KapitalWerk WPMS** shortcut, registers Windows Installed Apps, and starts `http://localhost:8787`.
   - **Cloudflare mode:** Deploys your Worker, sets up and migrates your Cloudflare D1 database, uploads secrets, and opens your live `*.workers.dev` site.

---

## Tech Stack & Project Structure

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Recharts, Hugeicons
- **Backend / Edge Runtime:** Cloudflare Workers (`worker/index.ts`) + Cloudflare D1 (`migrations/0001` to `0004`)
- **PWA:** Service worker (`public/sw.js`), Web App Manifest (`public/manifest.webmanifest`), iOS & Android Add-to-Home-Screen prompts
- **Installer Engine:** Electron desktop installer (`installer/`) + Vite middleware (`scripts/setup-engine.mjs`)

```text
Open-Kapitalwerk-WPMS/
├── migrations/                  # Cloudflare D1 SQL schemas (portfolio, auth, email logs, push)
├── installer/                   # Standalone Windows Electron installer source & Build-Installer.bat
├── public/                      # Logos, PWA icons, manifest, service worker
├── scripts/setup-engine.mjs     # Local & Cloudflare Workers/D1 setup script
├── src/
│   ├── components/              # Dashboard, Wallet, Accounts, Portfolio, Settings, Wizards
│   ├── context/                 # PmsContext, RightPanelContext, DialogContext, ToastContext
│   └── utils/                   # Trade calculations, scheduler math, notifications
├── worker/index.ts              # Auth, D1 state sync, Web Push & cron email/push scheduler
├── Setup-KapitalWerk.bat        # Windows launcher for the Setup Wizard
├── Uninstall-KapitalWerk.bat    # Windows local uninstaller & setup reset script
└── LICENSE                      # MIT License
```

---

## Uninstalling, Resetting & Deleting Data

1. **Remove Local Windows Installation & Desktop Shortcut**
   - Open **Windows Settings -> Apps -> Installed apps** and click **Open-KapitalWerk | WPMS -> Uninstall**, or
   - Double-click **`Uninstall-KapitalWerk.bat`** in the project folder.
   - This stops the local port `8787` server, removes the Desktop shortcut (`KapitalWerk WPMS.lnk`), deletes `.wrangler/`, `.setup-state.json`, `.setup-secrets.json`, `.dev.vars`, and launcher scripts, and removes the Windows Installed Apps entry. Then you can delete the folder.
2. **Delete Account or Tab Data Inside the App**
   - Go to **Settings -> Clear Data** (reset individual tabs or a full workspace) or **Settings -> User Profile -> Delete Account Permanently**.
3. **Remove Cloudflare Deployment**
   - Delete the Worker (`npx wrangler delete`) and D1 database (`npx wrangler d1 delete kapitalwerk-pms-db`) from your Cloudflare Dashboard or CLI.

---

## Security & Privacy Notes

- **Never commit secrets:** `.dev.vars`, `.setup-secrets.json`, `.setup-state.json`, and `start-local.bat` are excluded via [.gitignore](./.gitignore).
- **Zero telemetry:** Your trades, balances, keys, and emails stay inside your local machine or your own Cloudflare account.

---

## Credits & Support

Built and open-sourced by **appByme Developers**.

If Open-KapitalWerk | WPMS helps you manage your cashflows and trades, you can support ongoing development here:
- **[Support appByme Developers](https://apps-by-me.netlify.app/cookie)**

---

## Shoutout & Special Thanks

<table width="100%">
  <tr>
    <td width="75%" valign="middle">
      <h3>Built with Google, Antigravity IDE, Gemini (Helium &amp; Hydrogen) &amp; Cloudflare</h3>
      <p>
        Shoutout and special thanks to <strong>Google</strong>, <strong>Antigravity</strong>, <strong>Gemini</strong>, and <strong>Cloudflare</strong> for making <strong>Open-KapitalWerk | WPMS</strong> possible. We built this project with <strong>raw hand-coding</strong> alongside <strong>Antigravity</strong> as our <strong>IDE and coding agent</strong> for <strong>brainstorming, development, and testing</strong>, using the <strong>Helium</strong> and <strong>Hydrogen</strong> models at <strong>High to ExtraHigh</strong>. And a huge thank you to <strong>Cloudflare (Free Tier)</strong> for providing <strong>free hosting and a free database</strong> on Workers and D1 so anyone can self-host this app at zero cost.
      </p>
      <ul>
        <li><strong>Antigravity (IDE &amp; Coding Agent):</strong> Used with raw hand-coding for brainstorming, building features, browser testing, debugging, and packaging the Electron installer.</li>
        <li><strong>Gemini (Helium &amp; Hydrogen at High / ExtraHigh):</strong> Helped verify trade math, fix edge bugs, write translations, and speed up development tasks.</li>
        <li><strong>Cloudflare (Free Tier Hosting &amp; Database):</strong> Powers the live app with free-tier serverless hosting on Cloudflare Workers and free-tier SQL storage on Cloudflare D1.</li>
        <li><strong>Google:</strong> Provides the web platform, PWA capabilities, and AI developer stack behind the tools.</li>
      </ul>
    </td>
    <td width="25%" align="center" valign="middle">
      <p align="center">
        <img src="./public/shoutouts/google-circle.png" alt="Google" width="68" />
        &nbsp;
        <img src="./public/shoutouts/antigravity-circle.png" alt="Antigravity" width="68" />
        <br /><br />
        <img src="./public/shoutouts/gemini-circle.png" alt="Gemini" width="68" />
        &nbsp;
        <img src="./public/shoutouts/cloudflare-circle.png" alt="Cloudflare" width="68" />
      </p>
      <sub><b>Google &bull; Antigravity &bull; Gemini &bull; Cloudflare</b></sub>
    </td>
  </tr>
</table>

---

## License

Released under the **[MIT License](./LICENSE)** (Copyright 2026 appByme Developers).
