<div align="center">

<img src="./public/Gemini_Generated_Image_02df2dc913f74372.png" alt="Open-KapitalWerk | WPMS Banner" width="100%" />

# Open-KapitalWerk | WPMS

**Open-Source Wallet & Portfolio Management System (WPMS)** von **appByme Developers**

[![License: MIT](https://img.shields.io/badge/License-MIT-5628D9.svg)](./LICENSE)
[![Live App](https://img.shields.io/badge/Live_App-Online_testen-5628D9?logo=cloudflare&logoColor=white)](https://kapitalwerk.appbyme.workers.dev)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0f172a)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Cloudflare Workers + D1](https://img.shields.io/badge/Cloudflare-Workers_%2B_D1-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-10B981)](#tech-stack--projektstruktur)

`license: MIT` · `zero-telemetry` · `self-hostable` · `local-first-oder-cloudflare` · `react` · `typescript` · `cloudflare-d1`

<p>
  <a href="./README.md">English</a> | <a href="./README.zh-CN.md">简体中文</a> | <strong>Deutsch</strong>
</p>

</div>

---

## Gehostete Live-App testen

Möchten Sie **KapitalWerk | WPMS** zuerst ausprobieren, bevor Sie es lokal installieren?

- **Live-Vorschau:** **[https://kapitalwerk.appbyme.workers.dev](https://kapitalwerk.appbyme.workers.dev)**
- Erstellen Sie ein eigenes Konto und testen Sie **Dashboard**, **Dual Wallets**, **4-Stufen-Trade-Skalierung** und **geplante Einnahmen & Ausgaben** direkt im Browser.

---

## Live-Vorschau & 15-Sekunden-Walkthrough

<div align="center">
  <img src="./public/vids/kapitalwerk-demo.gif" alt="Open-KapitalWerk | WPMS 15-Sekunden-Vorschau" width="100%" />
</div>

<details open>
<summary><strong>UI-Screenshots: Dashboard, Dual Wallet, Portfolio, Accounts & Installer</strong></summary>
<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/3.dashboard.png" alt="Dashboard-Analysen" width="100%" /><br />
      <strong>Dashboard Analytics</strong>: Kapitalverteilung, G&V & Stufenauslastung
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/4.wallet.png" alt="Dual Wallet" width="100%" /><br />
      <strong>Dual Wallet</strong>: Financial Wallet & Portfolio Wallet Buchungsjournal
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/6.portfolio.png" alt="Portfolio 4-Stufen-Skalierung" width="100%" /><br />
      <strong>Portfolio 4-Stufen-Skalierung</strong>: Gewichteter Durchschnitt & exakter Break-Even
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/5.accounts.png" alt="Accounts & Scheduler" width="100%" /><br />
      <strong>Accounts & Scheduler</strong>: Wiederkehrende Assets/Verbindlichkeiten & Gewinn-Sync
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/1.installer-splash.png" alt="Installer-Splash-Screen" width="100%" /><br />
      <strong>Installer Splash</strong>: KapitalWerk Desktop-Installer mit Diamond-Loader
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/2.installer-wizard.png" alt="Setup-Assistent Infrastruktur" width="100%" /><br />
      <strong>Setup-Assistent</strong>: Lokale Einrichtung (5 Schritte) oder Cloudflare Cloud (7 Schritte)
    </td>
  </tr>
</table>

</details>

---

## Überblick

**Open-KapitalWerk | WPMS** ist ein kostenloses Open-Source-Tool für **Wallet- und Portfolio-Verwaltung**, das man selbst hosten kann. Es vereint täglichen Cashflow, Transfers zwischen zwei Wallets, wiederkehrende Zahlungen und stufenweises Nachkaufen bei Trades in einer App.

Man kann es **komplett lokal** auf dem eigenen PC mit lokaler SQLite/D1-Datenbank und Desktop-Verknüpfung starten oder über den Setup-Assistenten kostenlos auf dem **eigenen Cloudflare Workers + D1 Account** betreiben. Ohne feste API-Keys im Code und komplett ohne Tracking.

---

## Welche Probleme die App löst

1. **Cashflow und Trading laufen oft getrennt**
   Normale Portfolio-Tracker wissen nicht, woher das Kapital kommt, und Haushaltsbücher zeigen keine gestaffelten Aktienkäufe. WPMS verbindet das **Financial Wallet** (Einnahmen, Ausgaben, feste Zahlungen) direkt mit dem **Portfolio Wallet** (Trading-Kapital und realisierte Gewinne).
2. **Schätzen statt Rechnen beim Nachkaufen**
   Anstatt Formeln in Excel zu pflegen, erzwingt jeder Trade klare Kaufstufen, sperrt diese bis zum Status `Hold`, berechnet automatisch den gewichteten Durchschnittskurs und zeigt den **exakten Break-Even-Preis** inklusive Kauf- und Verkaufsgebühren (`%` oder Fixbetrag).
3. **Vergessene Daueraufträge & fehlende Historie**
   Geplante Assets (Gehalt, Dividenden, Miete) und Verbindlichkeiten (Raten, Abos, Rechnungen) buchen automatisch zum Termin, schicken **8 Stunden vorher eine Erinnerung** plus eine **Bestätigung nach Ausführung** (E-Mail & PWA-Push) und speichern zu jedem Eintrag die Änderungshistorie.
4. **Vermischte Daten & Cloud-Zwang**
   Jeder Workspace hält Währungen, Stufenprozente, Gebühren, Wallets und Trades sauber pro Benutzer getrennt, entweder direkt auf **Ihrem** PC oder in **Ihrer eigenen Cloudflare D1-Datenbank**.

---

## Funktionsweise der Kernlogik

### 1. Dual-Wallet-Kapitalfluss

<div align="center">
  <img src="./public/Gemini_Generated_Image_d2d014cba474b4f7.png" alt="Dual-Wallet Capital Flow Diagram" width="100%" />
</div>

- **Financial Wallet:** Ihr Hauptkonto für Bargeld und laufenden Cashflow. Einzahlungen, geplante Gutschriften und Abbuchungen ändern diesen Stand direkt.
- **Portfolio Wallet:** Ihr separates Budget für Investments. Bevor Kapital in einen Trade geht, verschiebt man es vom **Financial Wallet** ins **Portfolio Wallet**.
- **Gewinnauszahlungen:** Auszahlungen aus dem **Portfolio Wallet** gehen zurück ins **Financial Wallet** und erscheinen automatisch als Einnahme unter **Accounts -> Assets**.

### 2. Mehrstufiges Trade-Sizing & Gebühren-Engine

<div align="center">
  <img src="./public/Gemini_Generated_Image_8012166927a8de91.png" alt="Trade Math Per Row" width="100%" />
</div>

Jede Zeile im **Portfolio** rechnet automatisch mit klaren Regeln:
- **4-Stufen-Skalierung (anpassbar):** Standardverteilung `[10 %, 20 %, 30 %, 40 %]` bei Kursrückgängen um `[0 %, -7 %, -15 %, -25 %]` ab Einstiegspreis $P_1$, plus beliebig viele eigene Kauf- und Verkaufsstufen.
- **Status-Schutz (`Hold`):** Kaufstufen bleiben gesperrt, bis der Status bewusst auf **`Hold`** gestellt wird.
- **Live-Durchschnitt & exakter Break-Even:** Sobald Stufen abgehakt werden, rechnet WPMS eingesetztes Kapital, Anteile, gewichteten Durchschnittskurs und den genauen Break-Even inklusive **Kauf- und Verkaufsgebühren** aus.
- **Saubere Kapitalfreigabe:** Beim Verkaufen, Löschen oder Zurücksetzen fließt nicht genutztes Kapital direkt ins **Portfolio Wallet** zurück.

### 3. Automatisierter Cashflow-Scheduler & Benachrichtigungen

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a.png" alt="Recurring Scheduler & Execution" width="100%" />
</div>

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a%20(1).png" alt="Two-Stage Alert & Notification Flow" width="100%" />
</div>

- Prüft Termine lokal bei geöffneter App und auf Cloudflare Workers (`worker/index.ts`) per Cronjob alle 15 Minuten (`*/15 * * * *`).
- Unterstützt **Daily** (täglich), **Weekly** (wöchentlich), **Monthly** (monatlich), **Half-Yearly (6M)** und **Yearly** (jährlich) mit genauer Datums- und Zeitwahl.
- Wenn Benachrichtigungen aktiv sind, gibt es **zwei Meldungen**:
  1. **8-Stunden-Vorab-Erinnerung** vor der Buchung.
  2. **Ausführungsbestätigung** nach der Buchung per **Brevo / Mailjet** HTML-E-Mail und/oder **VAPID Web Push** (auch wenn die PWA geschlossen ist).

### 4. Authentifizierung & Workspace-Isolation

<div align="center">
  <img src="./public/Gemini_Generated_Image_576112afc674e92c.png" alt="Authentication & Workspace Isolation" width="100%" />
</div>

- Eigene Benutzerkonten (`0002_auth_users.sql`) mit **PBKDF2-Passwort-Hashing** und `HttpOnly`-Session-Cookies (`kw_session`).
- Jeder Nutzer kann beliebig viele getrennte **Workspaces** mit eigener Währung (`$`, `₹`, `€`, `£`, `¥`), eigenen Stufengewichten, Gebühren, Wallets, Konten und Trades anlegen.

---

## Seiten- & Funktionsübersicht

| Seite | Zweck & Funktionen |
| :--- | :--- |
| **Setup-Assistent** *(Erststart)* | Führt durch die **Infrastrukturwahl** (5 Schritte Lokal oder 7 Schritte Cloudflare), Credits & Rechtliches, E-Mail/Push-Daten und übernimmt das lokale Setup oder das Deployment auf Cloudflare Workers + D1. |
| **Auth & Onboarding** | Geschützte Anmeldung und Registrierung, danach Schritt-für-Schritt-Einrichtung des ersten Workspace (Name, Icon, Währung, optionales Startguthaben). |
| **Dashboard** | KPI-Karten, **Kumulativer Nettogewinn** als Verlaufsdiagramm, **Realisierter G&V je Trade** und **Stufenauslastung** laufender `Hold`-Trades. |
| **Wallet** | Getrennte Ansicht für **Financial Wallet** & **Portfolio Wallet**, Sichtschutz-Schalter (`•`), Einzahlung (`+`), Transfers, Auszahlungen und filterbares Journal mit Bearbeitungs- und Verlaufsansicht. |
| **Accounts** | Verwaltung geplanter und einmaliger **Assets** und **Verbindlichkeiten**, Live-Abgleich der **Investment-Gewinne**, Zeitraumfilter (`All`, `Daily`, `Weekly`, `Monthly`, `6M`, `Yearly`), Alarm-Schalter und Änderungsverlauf (`i`). |
| **Portfolio** | Trade-Tabelle mit Statusverwaltung, aufklappbaren Kauf-/Verkaufsstufen, eigenen Stufen, Live-Durchschnittswerten, Break-Even-Rechner und Formelansicht. |
| **Settings** | Anpassung von Workspace-Name, Icon, Währung, 4-Stufen-Prozentsätzen und Gebühren (`%` oder Fixbetrag); Profilverwaltung (Name, E-Mail, Passwort); Hold-to-Logout; bereichsweises Zurücksetzen oder Kontolöschung. |

---

## Schnellstart

### Voraussetzungen
- [Node.js](https://nodejs.org/) (v18+ empfohlen) und `npm`

### Interaktiven Installer starten

#### Windows (Empfohlen: Eigenständiger `.exe`-Installer)
1. Laden Sie **`Open-KapitalWerk-WPMS-Setup.exe`** aus den **[GitHub Releases](../../releases/latest)** herunter.
2. Doppelklicken Sie auf **`Open-KapitalWerk-WPMS-Setup.exe`** und schließen Sie das komplette Onboarding direkt im Installer-Fenster ab (ohne Terminalbefehle):
   - Wählen Sie Ihren **Installationsordner** und die Quelle (**integriertes Offline-Paket** in der `.exe` oder **Clone via GitHub**).
   - Wählen Sie im Onboarding direkt zwischen **Lokaler Workstation (`5 Schritte`, `localhost:8787` + Desktop-Verknüpfung)** und **Cloudflare Cloud Setup (`7 Schritte`, `*.workers.dev` + D1)**.

#### macOS / Linux (Aus dem Quellcode)
```bash
npm install
npm run dev -- --open
```

Der Setup-Assistent startet im Windows-`.exe`-Installer (bzw. unter `http://localhost:5173/` auf macOS/Linux) und führt durch diese Punkte:
1. **Infrastruktur wählen:** **Lokale Workstation (5 Schritte)** (ohne Cloud-Konto) oder **Cloudflare Cloud-Infrastruktur (7 Schritte)**.
2. **Credits & Rechtliches:** Danksagung an **appByme Developers** ([Unterstützen](https://apps-by-me.netlify.app/cookie)) sowie aufklappbare Hinweise zu MIT-Lizenz, Haftungsausschluss und Zero-Telemetry-Datenschutz.
3. **E-Mail- & Push-Benachrichtigungen *(Optional)*:** Optionale Eingabe von Brevo / Mailjet & Web-Push-Daten oder Überspringen (falls kein E-Mail-Anbieter hinterlegt ist, weist die App darauf hin, dass nur Browser-/PWA-Mitteilungen gesendet werden).
4. **Lokales Setup oder Cloudflare Deployment:**
   - **Lokaler Modus:** Baut das Frontend, führt lokale SQLite/D1-Migrationen aus, erstellt die Desktop-Verknüpfung **KapitalWerk WPMS**, registriert die App unter Windows *Installierte Apps* und startet `http://localhost:8787`.
   - **Cloudflare-Modus:** Deployed den Worker, richtet die Remote-D1-Datenbank ein, lädt Secrets hoch und öffnet Ihre Live-URL (`*.workers.dev`).

---

## Tech-Stack & Projektstruktur

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Recharts, Hugeicons
- **Backend / Edge Runtime:** Cloudflare Workers (`worker/index.ts`) + Cloudflare D1 (`migrations/0001` bis `0004`)
- **PWA:** Service Worker (`public/sw.js`), Web App Manifest (`public/manifest.webmanifest`), iOS- & Android-Installationshinweise
- **Desktop-Installer & Setup-Engine:** Electron-Installer (`installer/`) + Vite-Middleware (`scripts/setup-engine.mjs`)

```text
Open-Kapitalwerk-WPMS/
├── migrations/                  # Cloudflare D1 SQL-Schemas (Portfolio, Auth, Logs, Push)
├── installer/                   # Quellcode & Build-Skript für den Windows Electron-Installer
├── public/                      # Logos, Diagramme, PWA-Icons, Manifest, Service Worker
├── scripts/setup-engine.mjs     # Setup-Engine für Lokal & Cloudflare Workers/D1
├── src/
│   ├── components/              # Dashboard, Wallet, Accounts, Portfolio, Settings, Wizards
│   ├── context/                 # PmsContext, RightPanelContext, DialogContext, ToastContext
│   └── utils/                   # Trade-Berechnungen, Zeitplan-Logik, Benachrichtigungen
├── worker/index.ts              # Auth, D1-Sync, Web Push & Cron-Benachrichtigungsdienst
├── Setup-KapitalWerk.bat        # Windows-Startskript für den Quellcode-Setup-Assistenten
├── Uninstall-KapitalWerk.bat    # Windows-Skript zum Zurücksetzen & Deinstallieren
└── LICENSE                      # MIT-Lizenz
```

---

## Deinstallieren, Zurücksetzen & Daten löschen

1. **Lokale Windows-Installation & Verknüpfung entfernen**
   - Öffnen Sie **Windows-Einstellungen -> Apps -> Installierte Apps** und wählen Sie **Open-KapitalWerk | WPMS -> Deinstallieren**, oder
   - starten Sie **`Uninstall-KapitalWerk.bat`** im Projektordner.
   - Dadurch wird der lokale Server auf Port `8787` beendet, die Desktop-Verknüpfung (`KapitalWerk WPMS.lnk`) gelöscht, `.wrangler/`, `.setup-state.json`, `.setup-secrets.json`, `.dev.vars` sowie Startskripte entfernt und der Windows-App-Eintrag deregistriert. Danach können Sie den Ordner löschen.
2. **Kontodaten in der App löschen**
   - Über **Settings -> Clear Data** (bereichsweises Zurücksetzen) oder **Settings -> User Profile -> Delete Account Permanently**.
3. **Cloudflare-Deployment entfernen**
   - Löschen Sie Worker und D1-Datenbank im Cloudflare-Dashboard oder per CLI mit `npx wrangler delete` und `npx wrangler d1 delete kapitalwerk-pms-db`.

---

## Sicherheit & Datenschutz

- **Keine Secrets im Repository:** `.dev.vars`, `.setup-secrets.json`, `.setup-state.json` und `start-local.bat` sind per [.gitignore](./.gitignore) ausgeschlossen.
- **Zero Telemetry:** Alle Trades, Salden, API-Tokens und Passwort-Hashes bleiben lokal auf Ihrem Gerät oder in Ihrem eigenen Cloudflare-Konto.

---

## Credits & Unterstützung

Entwickelt und als Open Source veröffentlicht von **appByme Developers**.

Wenn Ihnen Open-KapitalWerk | WPMS beim Verwalten Ihrer Finanzen hilft, freuen wir uns über Ihre Unterstützung:
- **[appByme Developers unterstützen](https://apps-by-me.netlify.app/cookie)**

---

## Shoutout & Special Thanks

<table width="100%">
  <tr>
    <td width="75%" valign="middle">
      <h3>Gebaut mit Google, Antigravity IDE, Gemini (Helium &amp; Hydrogen) &amp; Cloudflare</h3>
      <p>
        Ein großes Shoutout &amp; Dankeschön an <strong>Google</strong>, <strong>Antigravity</strong>, <strong>Gemini</strong> und <strong>Cloudflare</strong>. Wir haben <strong>Open-KapitalWerk | WPMS</strong> mit <strong>klassischem Hand-Coding</strong> gebaut und dabei <strong>Antigravity</strong> als unsere <strong>IDE und unseren Coding Agent</strong> für <strong>Brainstorming, Entwicklung und Testing</strong> genutzt, angetrieben von den Modellen <strong>Helium</strong> und <strong>Hydrogen</strong> auf <strong>High bis ExtraHigh</strong>. Ein riesiges Danke geht auch an <strong>Cloudflare (Free Tier)</strong> für das <strong>kostenlose Hosting und die kostenlose Datenbank</strong> mit Workers und D1.
      </p>
      <ul>
        <li><strong>Antigravity (IDE &amp; Coding Agent):</strong> Zusammen mit klassischem Hand-Coding für Brainstorming, Feature-Entwicklung, Browser-Tests, Bugfixes und den Electron-Installer genutzt.</li>
        <li><strong>Gemini (Helium &amp; Hydrogen auf High / ExtraHigh):</strong> Half bei der Prüfung der Trade-Mathematik, beim Lösen schwieriger Fehler und bei den Übersetzungen.</li>
        <li><strong>Cloudflare (Free Tier Hosting &amp; Datenbank):</strong> Stellt über den Free Tier kostenloses Serverless-Hosting mit Cloudflare Workers und kostenlosen SQL-Speicher mit Cloudflare D1 bereit.</li>
        <li><strong>Google:</strong> Liefert die Web- und PWA-Plattform sowie die KI-Entwicklerbasis hinter diesen Tools.</li>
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

## Lizenz

Veröffentlicht unter der **[MIT-Lizenz](./LICENSE)** (Copyright 2026 appByme Developers).
