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

Möchten Sie **KapitalWerk | WPMS** direkt ohne lokale Installation ausprobieren?

- **Offizielle Live-Vorschau:** **[https://kapitalwerk.appbyme.workers.dev](https://kapitalwerk.appbyme.workers.dev)**
- Erstellen Sie Ihr eigenes privates Konto oder melden Sie sich an, um **Dashboard-Analysen**, **Dual Wallets**, **4-Stufen-Trade-Skalierung** und **geplante Assets & Verbindlichkeiten** live im Browser zu testen.

---

## Live-Vorschau & 15-Sekunden-Walkthrough

<div align="center">
  <img src="./public/vids/kapitalwerk-demo.gif" alt="Open-KapitalWerk | WPMS 15-Sekunden-Vorschau" width="100%" />
</div>

<details open>
<summary><strong>UI-Screenshots — Dashboard, Dual Wallet, Portfolio, Accounts & Installer</strong></summary>
<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/dashboard.png" alt="Dashboard-Analysen" width="100%" /><br />
      <strong>Dashboard Analytics</strong> — Kapitalverteilung, G&V & Stufenauslastung
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/wallet.png" alt="Dual Wallet" width="100%" /><br />
      <strong>Dual Wallet</strong> — Financial Wallet & Portfolio Wallet Buchungsjournal
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/portfolio.png" alt="Portfolio 4-Stufen-Skalierung" width="100%" /><br />
      <strong>Portfolio 4-Stufen-Skalierung</strong> — Gewichteter Durchschnitt & exakter Break-Even
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/accounts.png" alt="Accounts & Scheduler" width="100%" /><br />
      <strong>Accounts & Scheduler</strong> — Wiederkehrende Assets/Verbindlichkeiten & Gewinn-Sync
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./public/previews/installer-splash.png" alt="Installer-Splash-Screen" width="100%" /><br />
      <strong>Installer Splash</strong> — Gebrandeter Electron-Installer & Diamond-Loader
    </td>
    <td width="50%" align="center">
      <img src="./public/previews/installer-wizard.png" alt="Setup-Assistent Infrastruktur" width="100%" /><br />
      <strong>Setup-Assistent</strong> — Lokale Einrichtung (5 Schritte) oder Cloudflare Cloud (7 Schritte)
    </td>
  </tr>
</table>

</details>

---

## Überblick

**Open-KapitalWerk | WPMS** ist ein kostenloses, quelloffenes und selbst-hostbares **Wallet & Portfolio Management System**, das persönliche Cashflow-Verwaltung, Dual-Wallet-Kapitalallokation, wiederkehrende Vermögenswerte/Verbindlichkeiten und diszipliniertes mehrstufiges Trade-Sizing in einem zentralen Arbeitsbereich vereint.

Betreiben Sie es **100 % lokal** auf Ihrem Rechner (mit automatisch eingerichtetem SQLite/D1 und Desktop-Verknüpfung) oder stellen Sie es direkt über den integrierten Setup-Assistenten auf **Ihrem eigenen Cloudflare Workers + D1 Account** bereit — **ohne hartcodierte Schlüssel** und **komplett ohne Telemetrie**.

---

## Welche Probleme die App löst

1. **Getrennte Sicht auf Cashflow und Trading-Kapital**
   Die meisten Portfolio-Tracker ignorieren die Herkunft des Kapitals, während Haushaltsbücher keine aktiven Positionsaufbauten abbilden. WPMS verbindet Ihr **Financial Wallet** (Einnahmen, Ausgaben, wiederkehrende Buchungen) direkt mit Ihrem **Portfolio Wallet** (investiertes Kapital und realisierte Gewinne).
2. **Undiszipliniertes Nachkaufen & übersehene Gebühren**
   Statt manueller Excel-Schätzungen erzwingt jeder Trade strukturierte Kaufstufen, eine `Hold`-Status-Freigabe, dynamische gewichtete Durchschnittspreise und **exakte Break-Even-Kurse** inklusive Kauf- und Verkaufsgebühren (`%` oder Fixbetrag).
3. **Verpasste Daueraufträge & intransparente Änderungen**
   Geplante Assets (Gehalt, Dividenden, Miete) und Verbindlichkeiten (Raten, Abos, Rechnungen) werden automatisch verbucht, senden **8-Stunden-Vorab-Erinnerungen** + **Ausführungsbestätigungen** (E-Mail & PWA-Push) und protokollieren jede Bearbeitung im Änderungs-Audit-Log.
4. **Vermischte Kontodaten & SaaS-Datenschutzrisiken**
   Jeder Workspace trennt Währungen, Stufengewichte, Gebühren, Wallets und Konten sauber voneinander und speichert alle Daten pro Benutzer ausschließlich **lokal** oder in **Ihrer eigenen Cloudflare D1-Datenbank**.

---

## Funktionsweise der Kernlogik

### 1. Dual-Wallet-Kapitalfluss

<div align="center">
  <img src="./public/Gemini_Generated_Image_d2d014cba474b4f7.png" alt="Dual-Wallet Capital Flow Diagram" width="100%" />
</div>

- **Financial Wallet:** Ihr primäres Bargeld- und Cashflow-Konto. Einzahlungen, geplante Asset-Gutschriften und Abbuchungen für Verbindlichkeiten aktualisieren diesen Saldo automatisch.
- **Portfolio Wallet:** Dedizierter Kapitalpool für Investments. Vor der Zuweisung an einen Trade muss Kapital zuerst vom **Financial Wallet** in das **Portfolio Wallet** transferiert werden.
- **Gewinnauszahlungen:** Auszahlungen vom **Portfolio Wallet** fließen zurück ins **Financial Wallet** und werden automatisch als realisierte Einnahme unter **Accounts -> Assets** erfasst.

### 2. Mehrstufiges Trade-Sizing & Gebühren-Engine

<div align="center">
  <img src="./public/Gemini_Generated_Image_8012166927a8de91.png" alt="Deterministic Trade Math (Per Row)" width="100%" />
</div>

Jeder Trade im Bereich **Portfolio** folgt einer deterministischen Berechnung pro Zeile:
- **Voreingestellte 4-Stufen-Skalierung (anpassbar):** Standardgewichtung `[10 %, 20 %, 30 %, 40 %]` bei Kursrückgängen von `[0 %, -7 %, -15 %, -25 %]` ausgehend vom Einstiegspreis $P_1$ — plus beliebig viele eigene Kauf- und Verkaufsstufen.
- **Status-Schutz (`Hold`):** Kaufstufen bleiben gesperrt, bis der Trade-Status bewusst auf **`Hold`** gesetzt wird.
- **Live-Durchschnitt & exakter Break-Even:** Beim Abhaken mehrerer Kaufstufen berechnet WPMS automatisch das gesamte eingesetzte Kapital, die gehaltenen Anteile, den gewichteten Durchschnittskurs sowie den exakten Brutto-Break-Even inklusive **Kauf- und Verkaufsgebühren**.
- **Sichere Kapitalfreigabe:** Beim Verkaufen, Löschen oder Zurücksetzen nicht ausgeführter Trades fließt zugewiesenes Kapital sauber zurück ins **Portfolio Wallet**.

### 3. Automatisierter Cashflow-Scheduler & Benachrichtigungen

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a.png" alt="Recurring Scheduler & Execution" width="100%" />
</div>

<div align="center">
  <img src="./public/Gemini_Generated_Image_db7acf866d425c5a%20(1).png" alt="Two-Stage Alert & Notification Flow" width="100%" />
</div>

- Läuft lokal in der Browser-Sitzung sowie global alle 15 Minuten (`*/15 * * * *`) auf Cloudflare Workers (`worker/index.ts`).
- Unterstützt **Daily** (täglich), **Weekly** (wöchentlich), **Monthly** (monatlich), **Half-Yearly (6M)** und **Yearly** (jährlich) mit exakter Datums- und Uhrzeitwahl.
- Bei aktivierten Benachrichtigungen werden **zwei Alarme** ausgelöst:
  1. **8-Stunden-Vorab-Erinnerung** vor Gutschrift oder Abbuchung.
  2. **Ausführungsbestätigung** nach Verbuchung — zugestellt per gebrandeter **Brevo / Mailjet** HTML-E-Mail und/oder **VAPID Web Push** (auch bei geschlossener PWA).

### 4. Authentifizierung & Workspace-Isolation

<div align="center">
  <img src="./public/Gemini_Generated_Image_576112afc674e92c.png" alt="Authentication & Workspace Isolation" width="100%" />
</div>

- Benutzerkonten (`0002_auth_users.sql`) mit **PBKDF2-Passwort-Hashing** und `HttpOnly`-Session-Cookies (`kw_session`).
- Jeder Nutzer kann beliebig viele vollständig isolierte **Workspaces** mit eigenen Währungen (`$`, `₹`, `€`, `£`, `¥`), Stufengewichten, Gebührenmodellen, Wallets, Konten und Trade-Tabellen verwalten.

---

## Seiten- & Funktionsübersicht

| Seite | Zweck & wichtigste Funktionen |
| :--- | :--- |
| **Setup-Assistent** *(Erststart)* | Adaptiver Installer (**Infrastrukturwahl**: 5 Schritte Lokal oder 7 Schritte Cloudflare) für Danksagung, Rechtliches (Akkordeons), E-Mail/Push sowie automatische lokale Einrichtung oder Cloudflare Workers + D1 Deployment. |
| **Auth & Onboarding** | Privater `Registrieren` / `Anmelden`-Screen mit anschließender schrittweiser Workspace-Einrichtung (Profil, Icon, Währung, optionales Startguthaben). |
| **Dashboard** | KPI-Übersichtskarten, **Kumulativer Nettogewinn** (Flächendiagramm), **Realisierter G&V je Trade** und **Kapitalauslastung der Kaufstufen** für `Hold`-Trades. |
| **Wallet** | Zwei Unterbereiche (**Financial Wallet** & **Portfolio Wallet**) mit Datenschutz-Schalter (`•` verbergen/anzeigen), Direkteinzahlung (`+`), Transfers, Auszahlungen sowie filterbarem Buchungsjournal mit Bearbeitungs- und Audit-Historie. |
| **Accounts** | Verwaltung wiederkehrender und einmaliger **Assets** und **Verbindlichkeiten**, Live-Karte für **Investment-Gewinne**, Zeitraumfilter (`All`, `Daily`, `Weekly`, `Monthly`, `6M`, `Yearly`), Alarm-Schalter und Änderungs-Log (`i`). |
| **Portfolio** | Strukturierte Trade-Tabelle mit Statusverwaltung, aufklappbaren Kauf-/Verkaufsstufen, benutzerdefinierten Stufen, Live-Durchschnittswerten, Break-Even-Rechner und Formel-Ansicht. |
| **Settings** | Anpassung von Workspace-Name, Icon, Währung, 4-Stufen-Prozentsätzen und Kauf-/Verkaufsgebühren (`%` oder Fixbetrag); Benutzerprofil (Name, E-Mail, Passwort ändern); Hold-to-Logout sowie bereichsweises Zurücksetzen oder endgültige Kontolöschung. |

---

## Schnellstart

### Voraussetzungen
- [Node.js](https://nodejs.org/) (v18+ empfohlen) und `npm`

### Interaktiven Installer starten

#### Windows (Empfohlen — Eigenständiger `.exe`-Installer)
1. Laden Sie **`Open-KapitalWerk-WPMS-Setup.exe`** direkt aus den **[GitHub Releases](../../releases/latest)** herunter.
2. Starten Sie **`Open-KapitalWerk-WPMS-Setup.exe`** per Doppelklick und durchlaufen Sie das gesamte Onboarding direkt im KapitalWerk-Installerfenster — ohne Terminalbefehle:
   - Wählen Sie Ihren **Installationsordner** sowie die Paketquelle (**integriertes Offline-Paket** in der `.exe` oder **Clone via GitHub**).
   - Wählen Sie direkt im Onboarding zwischen **Lokaler Workstation (`5 Schritte`, `localhost:8787` + Desktop-Verknüpfung)** und **Cloudflare Cloud Setup (`7 Schritte`, `*.workers.dev` + D1)**.

#### macOS / Linux (Aus dem Quellcode)
```bash
npm install
npm run dev -- --open
```

Der Setup-Assistent startet im Windows-`.exe`-Installer (bzw. unter `http://localhost:5173/` auf macOS/Linux) und führt durch folgende Schritte:
1. **Infrastruktur wählen** — **Lokale Workstation (5 Schritte)** (kein Cloud-Konto nötig) oder **Cloudflare Cloud-Infrastruktur (7 Schritte)**.
2. **Credits & Rechtliches** — Danksagung an **appByme Developers** ([Unterstützen](https://apps-by-me.netlify.app/cookie)) sowie aufklappbare Abschnitte für MIT-Lizenz, Haftungsausschluss und Zero-Telemetry-Datenschutzrichtlinie.
3. **E-Mail- & Push-Benachrichtigungen *(Optional)*** — Optionale Eingabe von Brevo / Mailjet & Web-Push-Daten oder Überspringen (falls kein E-Mail-Anbieter eingetragen wird, weist die App deutlich darauf hin, dass nur Browser-/PWA-Mitteilungen gesendet werden).
4. **Lokales Setup oder Cloudflare Deployment** —
   - **Lokaler Modus:** Baut das Frontend, führt lokale SQLite/D1-Migrationen aus, erstellt die Desktop-Verknüpfung **KapitalWerk WPMS**, registriert den Eintrag unter Windows *Installierte Apps* und startet `http://localhost:8787`.
   - **Cloudflare-Modus:** Deployed den Worker, erstellt/migriert die Remote-D1-Datenbank, lädt Secrets hoch und öffnet Ihre Live-URL (`*.workers.dev`).

---

## Tech-Stack & Projektstruktur

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, Recharts, Hugeicons
- **Backend / Edge Runtime:** Cloudflare Workers (`worker/index.ts`) + Cloudflare D1 (`migrations/0001`–`0004`)
- **PWA:** Service Worker (`public/sw.js`), Web App Manifest (`public/manifest.webmanifest`), iOS- & Android-Installationshinweise
- **Desktop-Installer & Setup-Engine:** Electron-Installer (`installer/`) + Vite-Middleware (`scripts/setup-engine.mjs`)

```text
Open-Kapitalwerk-WPMS/
├── migrations/                  # Cloudflare D1 SQL-Schemas (Portfolio, Auth, Logs, Push)
├── installer/                   # Quellcode & Build-Skript für den Windows Electron-Installer
├── public/                      # Logos, Diagramme, PWA-Icons, Manifest, Service Worker
├── scripts/setup-engine.mjs     # Automatisierte Setup-Engine für Lokal & Cloudflare Workers/D1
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
   - Öffnen Sie **Windows-Einstellungen → Apps → Installierte Apps** und wählen Sie **Open-KapitalWerk | WPMS → Deinstallieren**, **oder**
   - starten Sie **`Uninstall-KapitalWerk.bat`** im Projektordner.
   - Dadurch wird der lokale Server auf Port `8787` beendet, die Desktop-Verknüpfung (`KapitalWerk WPMS.lnk`) gelöscht, `.wrangler/`, `.setup-state.json`, `.setup-secrets.json`, `.dev.vars` sowie Startskripte entfernt und der Windows-App-Eintrag deregistriert. Danach können Sie den Ordner löschen.
2. **Kontodaten in der App löschen**
   - Über **Settings → Clear Data** (bereichsweises Zurücksetzen) oder **Settings → User Profile → Delete Account Permanently**.
3. **Cloudflare-Deployment entfernen**
   - Löschen Sie Worker und D1-Datenbank im Cloudflare-Dashboard oder per CLI mit `npx wrangler delete` und `npx wrangler d1 delete kapitalwerk-pms-db`.

---

## Sicherheit & Datenschutz

- **Keine Secrets im Repository:** `.dev.vars`, `.setup-secrets.json`, `.setup-state.json` und `start-local.bat` sind per [.gitignore](./.gitignore) ausgeschlossen.
- **Zero Telemetry:** Alle Trades, Salden, API-Tokens und Passwort-Hashes verbleiben ausschließlich lokal oder in Ihrem eigenen Cloudflare-Konto.

---

## Credits & Unterstützung

Entwickelt und als Open Source veröffentlicht von **appByme Developers**.

Wenn Ihnen Open-KapitalWerk | WPMS bei der Finanz- und Portfolio-Verwaltung hilft, freuen wir uns über Ihre Unterstützung:
- **[appByme Developers unterstützen](https://apps-by-me.netlify.app/cookie)**

---

## Shoutout & Special Thanks

<table width="100%">
  <tr>
    <td width="75%" valign="middle">
      <h3>Unterstützt von Google, Antigravity IDE &amp; Gemini (Helium &amp; Hydrogen)</h3>
      <p>
        Ein herzliches Shoutout &amp; besonderes Dankeschön an <strong>Google</strong>, <strong>Antigravity</strong> und <strong>Gemini</strong> für die nahtlose Unterstützung beim Bau von <strong>Open-KapitalWerk | WPMS</strong> — in Kombination aus <strong>klassischem Hand-Coding</strong> und <strong>Antigravity</strong> als unserer <strong>IDE und unserem Coding Agent</strong> für <strong>Brainstorming, Entwicklung und End-to-End-Testing</strong>, angetrieben von den Modellen <strong>Helium</strong> und <strong>Hydrogen</strong> auf den Stufen <strong>High–ExtraHigh</strong>.
      </p>
      <ul>
        <li><strong>Antigravity (IDE &amp; Coding Agent)</strong> — Eingesetzt für Architektur-Brainstorming, Entwicklung neben klassischem Hand-Coding, interaktives Browser-Testing, Edge-Debugging und Installer-Workflows</li>
        <li><strong>Gemini (Helium &amp; Hydrogen — High bis ExtraHigh)</strong> — KI-gestütztes Engineering, Validierung von Break-even- &amp; Stufen-Formeln, Mehrsprachigkeit und kontinuierliche Fehleranalyse</li>
        <li><strong>Google</strong> — Cloud- &amp; Web-Plattform-Ökosystem, PWA-Standards und KI-Entwicklerinfrastruktur</li>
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

## Lizenz

Veröffentlicht unter der **[MIT-Lizenz](./LICENSE)** — Copyright (c) 2026 appByme Developers.
