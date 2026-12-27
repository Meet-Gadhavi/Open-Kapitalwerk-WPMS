import React, { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Alert02Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  CloudServerIcon,
  Coins01Icon,
  ComputerIcon,
  Database01Icon,
  Folder01Icon,
  InformationCircleIcon,
  Link01Icon,
  LockPasswordIcon,
  SecurityLockIcon,
  SparklesIcon,
} from '@hugeicons/core-free-icons';
import { Diamond } from './diamond';

type SetupStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;
type InfraMode = 'local' | 'cloudflare';
type RepoSourceMode = 'bundled' | 'github';

interface KwInstallerBridge {
  getDefaults: () => Promise<{ defaultInstallDir: string; hasBundledRepo: boolean }>;
  pickFolder: (currentPath?: string) => Promise<string | null>;
  openExternal: (url: string) => Promise<void>;
  closeWindow: () => Promise<void>;
}

interface StreamEvent {
  type: 'status' | 'done' | 'error';
  message?: string;
  mode?: 'local' | 'cloudflare';
  liveUrl?: string;
  localUrl?: string;
  shortcutPath?: string;
  databaseId?: string;
  databaseName?: string;
}

const LOCAL_STEPS = [
  { step: 1, title: 'Infrastructure' },
  { step: 2, title: 'Credits' },
  { step: 3, title: 'Terms' },
  { step: 4, title: 'Email & Push' },
  { step: 5, title: 'Local Setup' },
] as const;

const CLOUDFLARE_STEPS = [
  { step: 1, title: 'Infrastructure' },
  { step: 2, title: 'Credits' },
  { step: 3, title: 'Terms' },
  { step: 4, title: 'Email & Push' },
  { step: 5, title: 'CF Hosting' },
  { step: 6, title: 'CF Database' },
  { step: 7, title: 'Launch' },
] as const;

interface LegalClause {
  heading: string;
  body: string;
}

interface LegalSection {
  id: 'mit' | 'terms' | 'privacy';
  title: string;
  summary: string;
  clauses: LegalClause[];
}

const LEGAL_SECTIONS: readonly LegalSection[] = [
  {
    id: 'mit',
    title: '1. Open-Source Terms of Usage (MIT License)',
    summary: 'Permissive MIT License • Free to run, modify, and self-host',
    clauses: [
      {
        heading: 'Permission Grant',
        body: 'Permission is hereby granted, free of charge, to any person obtaining a copy of Open-KapitalWerk | WPMS and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, subject to preserving the copyright notice (appByme Developers) and license terms in all copies or substantial portions.',
      },
      {
        heading: 'Self-Hosting & Security Responsibility',
        body: 'You may run Open-KapitalWerk | WPMS locally on your workstation or deploy it to your own Cloudflare Workers & D1 infrastructure for personal or organizational use. You are solely responsible for securing your instance URL, Cloudflare API tokens, email/VAPID secrets, and user account passwords.',
      },
      {
        heading: 'Disclaimer of Warranty & Liability',
        body: 'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NONINFRINGEMENT. IN NO EVENT SHALL appByme Developers, CONTRIBUTORS, OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES, DATA LOSS, OR TRADING LOSS ARISING FROM USING OR SELF-HOSTING THE SOFTWARE.',
      },
    ],
  },
  {
    id: 'terms',
    title: '2. Terms & Conditions (Not Financial Advice)',
    summary: 'Informational tracker & math tools only • Verify broker orders independently',
    clauses: [
      {
        heading: 'Informational & Record-Keeping Purpose Only',
        body: 'Open-KapitalWerk | WPMS provides portfolio tracking, 4-step buying and selling calculations, break-even targets, wallet ledgers, and scheduled cashflow logs strictly for personal organization and educational use. Nothing generated or displayed by this software constitutes investment, tax, legal, or brokerage advice.',
      },
      {
        heading: 'Independent Order & Tax Verification',
        body: 'All ROI percentages, brokerage deductions, tax figures, share quantities, and cashflow schedules depend entirely on the inputs and settings you enter. Always double-check live market prices, broker commissions, margin constraints, and local tax obligations before executing any financial transaction.',
      },
      {
        heading: 'Optional Third-Party Services',
        body: 'If you connect optional third-party providers such as Cloudflare Workers/D1, Brevo transactional email, or Web Push endpoints, their uptime, rate limits, and service terms are governed independently by those providers.',
      },
    ],
  },
  {
    id: 'privacy',
    title: '3. Privacy Policy (Zero Telemetry)',
    summary: 'Zero developer tracking • Data stays strictly on your device or Cloudflare D1',
    clauses: [
      {
        heading: 'Zero Developer Telemetry or Data Collection',
        body: 'appByme Developers operates no central analytics, tracking pixels, or collection servers for Open-KapitalWerk | WPMS. We never collect, inspect, transmit, or sell your credentials, API tokens, wallet balances, portfolio workspaces, or email addresses.',
      },
      {
        heading: 'User-Owned Local & Cloud Storage',
        body: 'Every credential, trade record, asset, and liability stays exclusively inside your local SQLite/D1 runtime (for local installs) or your own Cloudflare account (D1 database and encrypted Worker secrets). Browser caches used for faster loads remain strictly on your device.',
      },
      {
        heading: 'Full Ownership, Rotation & Deletion Control',
        body: 'You retain 100% control over your data at all times. You may change passwords, rotate API keys, clear individual workspace sections, or permanently delete your account from Settings, or remove local `.setup-secrets.json` / Cloudflare D1 records directly.',
      },
    ],
  },
];

export const OpenSetupWizard: React.FC = () => {
  const [step, setStep] = useState<SetupStep>(1);
  const [infraMode, setInfraMode] = useState<InfraMode>('local');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [openLegalSections, setOpenLegalSections] = useState<Record<LegalSection['id'], boolean>>({
    mit: false,
    terms: false,
    privacy: false,
  });

  const toggleLegalSection = (id: LegalSection['id']) => {
    setOpenLegalSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Step 4: General Credentials (Optional)
  const [brevoApiKey, setBrevoApiKey] = useState('');
  const [emailFrom, setEmailFrom] = useState('');
  const [vapidSubject, setVapidSubject] = useState('');
  const [vapidPublicKey, setVapidPublicKey] = useState('');
  const installerBridge =
    typeof window !== 'undefined'
      ? (window as Window & { kwInstaller?: KwInstallerBridge }).kwInstaller
      : undefined;
  const isElectronInstaller = Boolean(installerBridge);

  const [installDir, setInstallDir] = useState('');
  const [hasBundledRepo, setHasBundledRepo] = useState(true);
  const [repoSourceMode, setRepoSourceMode] = useState<RepoSourceMode>('bundled');
  const [gitHubUrl, setGitHubUrl] = useState(
    'https://github.com/appsbyme/Open-Kapitalwerk-WPMS.git'
  );
  const [generalSkipped, setGeneralSkipped] = useState(true);
  const [repoPrepared, setRepoPrepared] = useState(false);

  useEffect(() => {
    if (!installerBridge) return;
    installerBridge
      .getDefaults()
      .then((defaults) => {
        if (defaults.defaultInstallDir) setInstallDir(defaults.defaultInstallDir);
        setHasBundledRepo(Boolean(defaults.hasBundledRepo));
        if (!defaults.hasBundledRepo) setRepoSourceMode('github');
      })
      .catch(() => {
        // ignore fallback
      });
  }, [installerBridge]);

  const [vapidPrivateKey, setVapidPrivateKey] = useState('');
  const [emailConfigured, setEmailConfigured] = useState(false);

  // Step 5: Cloudflare Hosting (Optional)
  const [cfAccountId, setCfAccountId] = useState('');
  const [cfApiToken, setCfApiToken] = useState('');
  const [workerName, setWorkerName] = useState('kapitalwerk-wpms');

  // Step 6: Cloudflare D1 Database (Optional)
  const [dbName, setDbName] = useState('kapitalwerk-pms-db');
  const [dbId, setDbId] = useState('');

  // Inline Live Setup Progress State
  const [processingTitle, setProcessingTitle] = useState<string | null>(null);
  const [processingDone, setProcessingDone] = useState(false);
  const [statusLogs, setStatusLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const logsEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [statusLogs.length, processingDone]);

  // Completion Data
  const [setupMode, setSetupMode] = useState<'local' | 'cloudflare' | null>(null);
  const [localReady, setLocalReady] = useState(false);
  const [liveUrl, setLiveUrl] = useState('');
  const [localUrl, setLocalUrl] = useState('http://localhost:8787');
  const [shortcutPath, setShortcutPath] = useState('');

  const wizardSteps = infraMode === 'local' ? LOCAL_STEPS : CLOUDFLARE_STEPS;
  const progressPct = ((step - 1) / (wizardSteps.length - 1)) * 100;

  const consumeNdjsonStream = async (
    endpoint: string,
    payload: Record<string, unknown>
  ): Promise<StreamEvent | null> => {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.body) {
      throw new Error('No response stream from setup engine.');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalEvent: StreamEvent | null = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.trim()) continue;
        const evt = JSON.parse(line) as StreamEvent;
        if (evt.type === 'status' && evt.message) {
          setStatusLogs((prev) => [...prev, evt.message!]);
        } else if (evt.type === 'error') {
          throw new Error(evt.message ?? 'Setup error occurred.');
        } else if (evt.type === 'done') {
          finalEvent = evt;
        }
      }
    }

    return finalEvent;
  };

  const streamAction = async (
    endpoint: string,
    payload: Record<string, unknown>,
    title: string
  ): Promise<StreamEvent | null> => {
    setErrorMsg(null);
    setProcessingDone(false);
    setProcessingTitle(title);
    setStatusLogs(['Starting setup task...']);

    try {
      const finalEvent = await consumeNdjsonStream(endpoint, payload);
      if (finalEvent) {
        setProcessingDone(true);
        await new Promise((resolve) => window.setTimeout(resolve, 450));
      }
      setProcessingTitle(null);
      setProcessingDone(false);
      return finalEvent;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Setup request failed.');
      setProcessingTitle(null);
      setProcessingDone(false);
      return null;
    }
  };

  const saveGeneralSecretsToEngine = async (skip: boolean) => {
    const res = await fetch('/api/setup/general', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        skipped: skip,
        brevoApiKey: skip ? '' : brevoApiKey,
        emailFrom: skip ? '' : emailFrom,
        vapidSubject: skip ? '' : vapidSubject,
        vapidPublicKey: skip ? '' : vapidPublicKey,
        vapidPrivateKey: skip ? '' : vapidPrivateKey,
      }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      throw new Error(data.error ?? 'Failed to save general config');
    }
  };

  const handleSaveGeneral = async (skip: boolean) => {
    const hasEmailCreds = !skip && Boolean(brevoApiKey.trim()) && Boolean(emailFrom.trim());
    setEmailConfigured(hasEmailCreds);
    setGeneralSkipped(skip);
    setErrorMsg(null);

    // In Electron mode before folder extraction, hold secrets in memory until Step 5 installs the folder
    if (isElectronInstaller && !repoPrepared) {
      setStep(5);
      return;
    }

    setProcessingDone(false);
    setProcessingTitle('Configuring Notification & Push Credentials...');
    setStatusLogs([
      skip || !hasEmailCreds
        ? 'Generating local Web Push VAPID keys (email alerts disabled)...'
        : 'Saving email provider & Web Push credentials...',
    ]);
    try {
      await saveGeneralSecretsToEngine(skip);
      setStatusLogs((prev) => [...prev, 'Notification configuration saved.']);
      setProcessingDone(true);
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      setProcessingTitle(null);
      setProcessingDone(false);
      setStep(5);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save general config');
      setProcessingTitle(null);
      setProcessingDone(false);
    }
  };

  const ensureElectronRepoAndSecrets = async () => {
    if (!isElectronInstaller) return;
    if (!repoPrepared) {
      setStatusLogs((prev) => [...prev, `Preparing destination folder ${installDir}...`]);
      const prepRes = await consumeNdjsonStream('/api/setup/prepare-repo', {
        installDir,
        sourceMode: repoSourceMode,
        gitHubUrl,
      });
      if (!prepRes) throw new Error('Repository setup did not finish.');
      setRepoPrepared(true);
    }
    setStatusLogs((prev) => [...prev, 'Saving notification & Web Push secrets...']);
    await saveGeneralSecretsToEngine(generalSkipped);
  };

  const handleLocalFullSetup = async () => {
    setErrorMsg(null);
    setProcessingDone(false);
    setProcessingTitle('Setting up Local Open-KapitalWerk | WPMS...');
    setStatusLogs([
      isElectronInstaller
        ? 'Starting local repository & environment installation...'
        : 'Preparing local environment & launcher scripts...',
    ]);

    try {
      await ensureElectronRepoAndSecrets();

      const hostRes = await consumeNdjsonStream('/api/setup/hosting', { skip: true });
      if (!hostRes) throw new Error('Local hosting setup did not finish.');

      const dbRes = await consumeNdjsonStream('/api/setup/database', { skip: true });
      if (!dbRes) throw new Error('Local database initialization did not finish.');

      setSetupMode('local');
      if (dbRes.localUrl) setLocalUrl(dbRes.localUrl);
      if (dbRes.shortcutPath) setShortcutPath(dbRes.shortcutPath);

      setProcessingDone(true);
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      setProcessingTitle(null);
      setProcessingDone(false);
      setLocalReady(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Local setup failed.');
      setProcessingTitle(null);
      setProcessingDone(false);
    }
  };

  const handleHosting = async (skip: boolean) => {
    if (!isElectronInstaller) {
      const result = await streamAction(
        '/api/setup/hosting',
        skip
          ? { skip: true }
          : {
              skip: false,
              accountId: cfAccountId,
              apiToken: cfApiToken,
              workerName,
            },
        skip
          ? 'Setting up Local Startup Environment...'
          : 'Deploying Hosting on Cloudflare Workers...'
      );
      if (!result) return;
      if (result.mode) setSetupMode(result.mode);
      if (result.liveUrl) setLiveUrl(result.liveUrl);
      if (result.localUrl) setLocalUrl(result.localUrl);
      setStep(6);
      return;
    }

    setErrorMsg(null);
    setProcessingDone(false);
    setProcessingTitle(
      skip
        ? 'Setting up Local Startup Environment...'
        : 'Extracting Repo & Deploying Hosting on Cloudflare Workers...'
    );
    setStatusLogs(['Preparing repository & Cloudflare Workers deploy...']);

    try {
      await ensureElectronRepoAndSecrets();
      const result = await consumeNdjsonStream(
        '/api/setup/hosting',
        skip
          ? { skip: true }
          : {
              skip: false,
              accountId: cfAccountId,
              apiToken: cfApiToken,
              workerName,
            }
      );
      if (!result) throw new Error('Hosting deployment did not complete.');
      if (result.mode) setSetupMode(result.mode);
      if (result.liveUrl) setLiveUrl(result.liveUrl);
      if (result.localUrl) setLocalUrl(result.localUrl);

      setProcessingDone(true);
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      setProcessingTitle(null);
      setProcessingDone(false);
      setStep(6);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Hosting deployment failed.');
      setProcessingTitle(null);
      setProcessingDone(false);
    }
  };

  const handleDatabase = async (skip: boolean) => {
    const result = await streamAction(
      '/api/setup/database',
      skip
        ? { skip: true }
        : {
            skip: false,
            accountId: cfAccountId,
            apiToken: cfApiToken,
            databaseName: dbName,
            databaseId: dbId,
          },
      skip
        ? 'Setting up Local Database & Desktop Shortcut...'
        : 'Setting up Cloudflare D1 Database & Updating Live Worker...'
    );
    if (!result) return;
    if (result.mode) setSetupMode(result.mode);
    if (result.liveUrl) setLiveUrl(result.liveUrl);
    if (result.localUrl) setLocalUrl(result.localUrl);
    if (result.shortcutPath) setShortcutPath(result.shortcutPath);
    setStep(7);
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#F8F6FF] px-4 py-8 text-slate-900">
      <div className="w-full max-w-3xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/Feednexa%20hahaha.png"
              alt="KapitalWerk"
              className="h-10 w-10 shrink-0 object-contain"
            />
            <div>
              <h1 className="font-['IBM_Plex_Sans'] text-xl font-bold tracking-tight text-slate-900">
                Open-KapitalWerk | WPMS Setup
              </h1>
              <p className="text-xs text-slate-500">
                Open-Source Wallet &amp; Portfolio Management System Installer
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[#D4C6FB] bg-[#F4F0FF] px-3 py-1 font-['Open_Sans'] text-[11px] font-semibold text-[#35168A]">
            Step {step} of {wizardSteps.length}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs space-y-3">
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#F4F0FF]">
            <div
              className="h-full rounded-full bg-[#5628D9] transition-all duration-300 ease-out"
              style={{ width: `${Math.max(10, progressPct)}%` }}
            />
          </div>
          <div
            className={
              infraMode === 'local'
                ? 'grid grid-cols-5 gap-1.5 text-center'
                : 'grid grid-cols-7 gap-1.5 text-center'
            }
          >
            {wizardSteps.map((item) => {
              const done = step > item.step || (infraMode === 'local' && step === 5 && localReady);
              const current = step === item.step && !(infraMode === 'local' && step === 5 && localReady);
              return (
                <div
                  key={item.step}
                  className={`rounded-lg px-1 py-1.5 text-[10.5px] font-semibold transition ${
                    current
                      ? 'bg-[#5628D9] text-white'
                      : done
                        ? 'bg-[#E6DEFF] text-[#35168A]'
                        : 'bg-slate-50 text-slate-400'
                  }`}
                >
                  {item.title}
                </div>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        {/* Step Card */}
        <div
          key={`${step}-${processingTitle ? 'progress' : 'form'}`}
          className="kw-page-enter rounded-2xl border border-[#E6DEFF] bg-white p-6 shadow-2xs space-y-5"
        >
          {processingTitle ? (
            <div className="py-2 space-y-5">
              <div className="flex flex-col items-center text-center">
                <img
                  src="/Feednexa%20hahaha.png"
                  alt="KapitalWerk"
                  className="h-14 w-14 object-contain"
                />
                <div className="mt-3 flex items-center justify-center gap-2">
                  {processingDone ? (
                    <HugeiconsIcon
                      icon={CheckmarkCircle02Icon}
                      size={18}
                      strokeWidth={2.2}
                      className="shrink-0 text-emerald-600"
                    />
                  ) : (
                    <Diamond className="h-4 w-4 shrink-0 text-[#5628D9]" />
                  )}
                  <h2 className="font-['IBM_Plex_Sans'] text-base font-bold text-[#35168A]">
                    {processingTitle}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {processingDone
                    ? 'Step completed cleanly.'
                    : 'Running tasks one by one inside this onboarding window...'}
                </p>
              </div>

              <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-4">
                {statusLogs.map((msg, i) => {
                  const isActive = !processingDone && i === statusLogs.length - 1;
                  return (
                    <div
                      key={`${i}-${msg}`}
                      className={`kw-page-enter flex items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-xs ${
                        isActive
                          ? 'bg-white font-semibold text-[#35168A] ring-1 ring-[#D4C6FB]'
                          : 'text-slate-700'
                      }`}
                    >
                      {isActive ? (
                        <Diamond className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5628D9]" />
                      ) : (
                        <HugeiconsIcon
                          icon={CheckmarkCircle02Icon}
                          size={15}
                          strokeWidth={2.2}
                          className="mt-0.5 shrink-0 text-emerald-600"
                        />
                      )}
                      <span className="leading-relaxed">{msg}</span>
                    </div>
                  );
                })}
                <div ref={logsEndRef} />
              </div>
            </div>
          ) : (
            <>
          {/* STEP 1: WELCOME */}
          {step === 1 && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F0FF] text-[#5628D9]">
                  <HugeiconsIcon icon={SparklesIcon} size={22} strokeWidth={2} />
                </div>
                <div>
                  <h2 className="font-['IBM_Plex_Sans'] text-lg font-bold text-slate-900">
                    Welcome to Open-KapitalWerk | WPMS
                  </h2>
                  <p className="text-xs text-slate-500">
                    Free, open-source, self-hostable Wallet &amp; Portfolio Management System
                  </p>
                </div>
              </div>

              {isElectronInstaller && (
                <div className="space-y-4 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#35168A]">
                      Installation Folder
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={installDir}
                        onChange={(e) => {
                          setInstallDir(e.target.value);
                          setRepoPrepared(false);
                        }}
                        placeholder="C:\Users\You\AppData\Local\Open-KapitalWerk-WPMS"
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const picked = await installerBridge?.pickFolder(installDir);
                          if (picked) {
                            setInstallDir(picked);
                            setRepoPrepared(false);
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D4C6FB] bg-white px-3.5 py-2 text-xs font-semibold text-[#35168A] transition hover:bg-[#F4F0FF]"
                      >
                        <HugeiconsIcon icon={Folder01Icon} size={14} strokeWidth={2} />
                        <span>Browse Folder</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-xs font-bold text-[#35168A]">
                      Repository Package Source
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <button
                        type="button"
                        disabled={!hasBundledRepo}
                        onClick={() => {
                          setRepoSourceMode('bundled');
                          setRepoPrepared(false);
                        }}
                        className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                          repoSourceMode === 'bundled'
                            ? 'border-[#5628D9] bg-white ring-2 ring-[#5628D9]/20'
                            : 'border-[#E6DEFF] bg-white/70 hover:bg-white'
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#35168A]">
                            Bundled Offline Package
                          </span>
                          <span className="rounded-full bg-[#F4F0FF] px-2 py-0.5 text-[10px] font-semibold text-[#5628D9]">
                            Packed In EXE
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-600">
                          Extracts the complete repo directly from this installer (no Git needed).
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRepoSourceMode('github');
                          setRepoPrepared(false);
                        }}
                        className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                          repoSourceMode === 'github'
                            ? 'border-[#5628D9] bg-white ring-2 ring-[#5628D9]/20'
                            : 'border-[#E6DEFF] bg-white/70 hover:bg-white'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#35168A]">
                            Clone Latest from GitHub
                          </span>
                          <span className="rounded-full bg-[#F4F0FF] px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            git clone
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-600">
                          Runs <code>git clone</code> into the selected destination folder.
                        </p>
                      </button>
                    </div>

                    {repoSourceMode === 'github' && (
                      <div className="mt-2.5">
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          GitHub Repository URL
                        </label>
                        <input
                          type="text"
                          value={gitHubUrl}
                          onChange={(e) => setGitHubUrl(e.target.value)}
                          placeholder="https://github.com/<username>/Open-Kapitalwerk-WPMS.git"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="text-xs font-bold text-[#35168A]">
                  {isElectronInstaller
                    ? 'Choose Your Target Infrastructure'
                    : '1. Choose Your Target Infrastructure'}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInfraMode('local');
                      setLocalReady(false);
                    }}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                      infraMode === 'local'
                        ? 'border-[#5628D9] bg-[#F4F0FF]/80 ring-2 ring-[#5628D9]/20'
                        : 'border-[#E6DEFF] bg-white hover:bg-[#F8F6FF]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-[#35168A]">
                        <HugeiconsIcon icon={ComputerIcon} size={16} strokeWidth={2} />
                        <span>Local Workstation (100% Local)</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          infraMode === 'local'
                            ? 'bg-[#5628D9] text-white'
                            : 'bg-[#F4F0FF] text-slate-500'
                        }`}
                      >
                        5 Steps
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                      Runs offline-ready on your PC/Mac at <code className="text-[#35168A]">localhost:8787</code> with local SQLite/D1 and a Desktop shortcut. No Cloudflare account needed.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInfraMode('cloudflare');
                      setLocalReady(false);
                    }}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                      infraMode === 'cloudflare'
                        ? 'border-[#5628D9] bg-[#F4F0FF]/80 ring-2 ring-[#5628D9]/20'
                        : 'border-[#E6DEFF] bg-white hover:bg-[#F8F6FF]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-[#35168A]">
                        <HugeiconsIcon icon={CloudServerIcon} size={16} strokeWidth={2} />
                        <span>Cloudflare Cloud Infrastructure</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          infraMode === 'cloudflare'
                            ? 'bg-[#5628D9] text-white'
                            : 'bg-[#F4F0FF] text-slate-500'
                        }`}
                      >
                        7 Steps
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                      Deploys globally to your own Cloudflare Workers + D1 database URL (<code className="text-[#35168A]">*.workers.dev</code>) with 24/7 background cron reminders.
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-3.5">
                  <div className="text-xs font-bold text-[#35168A]">Zero Hardcoded Keys</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    Your data, API keys, and passwords stay exclusively in your chosen infrastructure.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-3.5">
                  <div className="text-xs font-bold text-[#35168A]">Tailored Setup Flow</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    Steps adapt automatically to your chosen infrastructure — no unnecessary cloud forms for local installs.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-3.5">
                  <div className="text-xs font-bold text-[#35168A]">Full WPMS Suite</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    Includes Dashboard analytics, Dual Wallets, Scheduled Assets/Liabilities, and 4-step scaling.
                  </p>
                </div>
              </div>

              <div className="flex justify-end border-t border-[#F4F0FF] pt-4">
                <button
                  type="button"
                  disabled={isElectronInstaller && !installDir.trim()}
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#461EB8] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>
                    Continue with {infraMode === 'local' ? 'Local Setup' : 'Cloudflare Setup'}
                  </span>
                  <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                </button>
              </div>
            </>
          )}

          {/* STEP 2: CREDITS (appByme Developers + Support Us) */}
          {step === 2 && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F0FF] text-[#5628D9]">
                  <HugeiconsIcon icon={Coins01Icon} size={22} strokeWidth={2} />
                </div>
                <div>
                  <h2 className="font-['IBM_Plex_Sans'] text-lg font-bold text-slate-900">
                    Credits &amp; Open-Source Support
                  </h2>
                  <p className="text-xs text-slate-500">
                    Built and open-sourced by <strong>appByme Developers</strong>
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#D4C6FB] bg-[#F4F0FF]/70 p-5 space-y-3">
                <div className="font-['IBM_Plex_Sans'] text-sm font-bold text-[#35168A]">
                  appByme Developers
                </div>
                <p className="text-xs leading-relaxed text-slate-700">
                  Open-KapitalWerk | WPMS is maintained as a free, community-first open-source finance tool by{' '}
                  <strong>appByme Developers</strong>. If this project helps you manage your trades, wallets, and recurring cashflows, consider buying us a cookie to support ongoing updates!
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F0FF] pt-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF]"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} />
                  <span>Back</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="rounded-lg border border-[#E6DEFF] bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-[#F4F0FF]"
                  >
                    Continue
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      window.open('https://apps-by-me.netlify.app/cookie', '_blank', 'noopener,noreferrer');
                      setStep(3);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#461EB8]"
                  >
                    <span>Continue &amp; Support Us</span>
                    <HugeiconsIcon icon={Link01Icon} size={14} strokeWidth={2} />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* STEP 3: TERMS OF USAGE, TERMS & CONDITIONS, AND PRIVACY POLICY */}
          {step === 3 && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F0FF] text-[#5628D9]">
                  <HugeiconsIcon icon={SecurityLockIcon} size={22} strokeWidth={2} />
                </div>
                <div>
                  <h2 className="font-['IBM_Plex_Sans'] text-lg font-bold text-slate-900">
                    Terms of Usage, Conditions &amp; Privacy Policy
                  </h2>
                  <p className="text-xs text-slate-500">
                    Please review our open-source license and privacy policy before continuing.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {LEGAL_SECTIONS.map((section) => {
                  const isOpen = openLegalSections[section.id];
                  return (
                    <div
                      key={section.id}
                      className="overflow-hidden rounded-xl border border-[#E6DEFF] bg-white transition-colors"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggleLegalSection(section.id)}
                        className="flex w-full items-center justify-between gap-3 bg-[#F8F6FF] px-4 py-3 text-left transition hover:bg-[#F4F0FF]"
                      >
                        <div className="min-w-0">
                          <div className="font-['Open_Sans'] text-xs font-bold text-[#35168A]">
                            {section.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {section.summary}
                          </div>
                        </div>
                        <HugeiconsIcon
                          icon={ArrowDown01Icon}
                          size={15}
                          strokeWidth={2.2}
                          className={`shrink-0 text-[#5628D9] transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : 'rotate-0'
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="kw-page-enter space-y-3 border-t border-[#E6DEFF] bg-white px-4 py-3.5 text-xs leading-relaxed text-slate-700">
                          {section.clauses.map((clause) => (
                            <div key={clause.heading}>
                              <div className="font-semibold text-slate-900">{clause.heading}</div>
                              <p className="mt-0.5 text-slate-600">{clause.body}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#D4C6FB] bg-white p-3.5 text-xs text-slate-800">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-[#D4C6FB] accent-[#5628D9]"
                />
                <span>
                  I have read and agree to the <strong>Terms of Usage</strong>,{' '}
                  <strong>Terms &amp; Conditions</strong>, and <strong>Privacy Policy</strong>.
                </span>
              </label>

              <div className="flex items-center justify-between border-t border-[#F4F0FF] pt-4">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF]"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={!acceptedTerms}
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#461EB8] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>Continue</span>
                  <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                </button>
              </div>
            </>
          )}

          {/* STEP 4: GENERAL CREDENTIALS (OPTIONAL) */}
          {step === 4 && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F0FF] text-[#5628D9]">
                  <HugeiconsIcon icon={LockPasswordIcon} size={22} strokeWidth={2} />
                </div>
                <div>
                  <h2 className="font-['IBM_Plex_Sans'] text-lg font-bold text-slate-900">
                    General Credentials (Optional)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Configure email reminders (Brevo) &amp; Web Push keys, or skip to use auto-generated local defaults.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Brevo API Key (Optional)
                  </label>
                  <input
                    type="password"
                    value={brevoApiKey}
                    onChange={(e) => setBrevoApiKey(e.target.value)}
                    placeholder="Enter your Brevo API key"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Sender Email (Optional)
                  </label>
                  <input
                    type="text"
                    value={emailFrom}
                    onChange={(e) => setEmailFrom(e.target.value)}
                    placeholder="KapitalWerk <you@example.com>"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    VAPID Contact Subject (Optional)
                  </label>
                  <input
                    type="text"
                    value={vapidSubject}
                    onChange={(e) => setVapidSubject(e.target.value)}
                    placeholder="mailto:you@example.com"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    VAPID Public Key (Auto-generated if blank)
                  </label>
                  <input
                    type="text"
                    value={vapidPublicKey}
                    onChange={(e) => setVapidPublicKey(e.target.value)}
                    placeholder="Leave blank to auto-generate"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    VAPID Private Key JWK (Auto-generated if blank)
                  </label>
                  <input
                    type="password"
                    value={vapidPrivateKey}
                    onChange={(e) => setVapidPrivateKey(e.target.value)}
                    placeholder="Leave blank to auto-generate"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                  />
                </div>
              </div>

              {(!brevoApiKey.trim() || !emailFrom.trim()) && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  <HugeiconsIcon
                    icon={Alert02Icon}
                    size={16}
                    strokeWidth={2}
                    className="mt-0.5 shrink-0 text-amber-600"
                  />
                  <div>
                    <div className="font-bold">Email Alerts Will Be Disabled Without Provider Credentials</div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800">
                      If you skip or leave <strong>Brevo API Key</strong> or <strong>Sender Email</strong> blank, WPMS will <strong>not</strong> send 8-hour reminders or credit/debit confirmation emails. Browser and installed PWA phone alerts still work normally.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F0FF] pt-4">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF]"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} />
                  <span>Back</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveGeneral(true)}
                    className="rounded-lg border border-[#E6DEFF] bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-[#F4F0FF]"
                  >
                    Skip (No Email Alerts)
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveGeneral(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#461EB8]"
                  >
                    <span>
                      {brevoApiKey.trim() && emailFrom.trim()
                        ? 'Save & Continue'
                        : 'Continue Without Email'}
                    </span>
                    <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* STEP 5 (LOCAL): ONE-CLICK LOCAL SETUP & LAUNCH */}
          {step === 5 && infraMode === 'local' && !localReady && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F0FF] text-[#5628D9]">
                  <HugeiconsIcon icon={ComputerIcon} size={22} strokeWidth={2} />
                </div>
                <div>
                  <h2 className="font-['IBM_Plex_Sans'] text-lg font-bold text-slate-900">
                    Initialize Local Open-KapitalWerk | WPMS
                  </h2>
                  <p className="text-xs text-slate-500">
                    Ready to build the app, initialize your local SQLite/D1 database, create your Desktop shortcut, and start <code className="text-[#35168A]">http://localhost:8787</code>.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-4 text-xs text-slate-700 space-y-2">
                <div className="font-semibold text-[#35168A]">What will be set up on your machine:</div>
                <ul className="list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-slate-600">
                  <li>Builds the client app and configures local <code className="text-[#35168A]">wrangler.toml</code> + SQLite/D1 migrations.</li>
                  <li>Creates <strong>KapitalWerk WPMS.lnk</strong> directly on your active Windows Desktop (or <code>.command</code> on macOS/Linux) so double-clicking launches the browser automatically.</li>
                  <li>Registers <strong>Open-KapitalWerk | WPMS</strong> in Windows Installed Apps alongside <code>Uninstall-KapitalWerk.bat</code> for clean removal anytime.</li>
                  <li>
                    <strong>Email Alerts:</strong>{' '}
                    {emailConfigured ? (
                      <span className="font-semibold text-emerald-700">Enabled (Brevo configured)</span>
                    ) : (
                      <span className="font-semibold text-amber-700">
                        Disabled — no email provider credentials entered (scheduled items will not send email alerts)
                      </span>
                    )}
                  </li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F0FF] pt-4">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF]"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleLocalFullSetup()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#461EB8]"
                >
                  <span>Initialize Local Setup &amp; Launch</span>
                  <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                </button>
              </div>
            </>
          )}

          {/* STEP 5 (CLOUDFLARE): HOSTING CREDENTIALS */}
          {step === 5 && infraMode === 'cloudflare' && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F0FF] text-[#5628D9]">
                  <HugeiconsIcon icon={CloudServerIcon} size={22} strokeWidth={2} />
                </div>
                <div>
                  <h2 className="font-['IBM_Plex_Sans'] text-lg font-bold text-slate-900">
                    Cloudflare Workers Hosting
                  </h2>
                  <p className="text-xs text-slate-500">
                    Enter your <strong>Cloudflare</strong> Account ID and API Token to deploy your Worker.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#D4C6FB] bg-[#F4F0FF]/60 px-4 py-3 text-xs text-[#35168A]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={2} />
                  <span>Only Cloudflare Workers + D1 credentials are used here.</span>
                </span>{' '}
                Make sure your API Token includes <strong>Workers Scripts: Edit</strong> and <strong>D1: Edit</strong> permissions.
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Cloudflare Account ID
                  </label>
                  <input
                    type="text"
                    value={cfAccountId}
                    onChange={(e) => setCfAccountId(e.target.value)}
                    placeholder="32-char Cloudflare Account ID"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Worker Name
                  </label>
                  <input
                    type="text"
                    value={workerName}
                    onChange={(e) => setWorkerName(e.target.value)}
                    placeholder="kapitalwerk-wpms"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Cloudflare API Token (Workers + D1 edit permissions)
                  </label>
                  <input
                    type="password"
                    value={cfApiToken}
                    onChange={(e) => setCfApiToken(e.target.value)}
                    placeholder="Enter your Cloudflare API Token"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F0FF] pt-4">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF]"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} />
                  <span>Back</span>
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInfraMode('local');
                    }}
                    className="rounded-lg border border-[#E6DEFF] bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-[#F4F0FF]"
                  >
                    Switch to Local Setup
                  </button>
                  <button
                    type="button"
                    disabled={!cfAccountId.trim() || !cfApiToken.trim()}
                    onClick={() => void handleHosting(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#461EB8] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Continue &amp; Deploy Hosting</span>
                    <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* STEP 6: DATABASE SETUP (CLOUDFLARE D1 OR LOCAL) */}
          {step === 6 && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F0FF] text-[#5628D9]">
                  <HugeiconsIcon icon={Database01Icon} size={22} strokeWidth={2} />
                </div>
                <div>
                  <h2 className="font-['IBM_Plex_Sans'] text-lg font-bold text-slate-900">
                    Database Setup (Cloudflare D1 or Local)
                  </h2>
                  <p className="text-xs text-slate-500">
                    {setupMode === 'cloudflare'
                      ? 'Hosting is deployed! Now enter your D1 Database credentials (or leave ID blank to auto-create) to bind DB & update your live Worker.'
                      : 'Skip to initialize your local SQLite/D1 database and create a Desktop launch shortcut.'}
                  </p>
                </div>
              </div>

              {setupMode === 'cloudflare' && liveUrl && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                  <div className="font-bold">Working Hosting URL Ready:</div>
                  <div className="mt-1 font-mono-num font-semibold text-emerald-700 break-all">
                    {liveUrl}
                  </div>
                  <p className="mt-1 text-[11px] text-emerald-700">
                    Next, configure your Cloudflare D1 Database below—our script will run migrations, bind D1, push secrets, and re-deploy your Worker automatically.
                  </p>
                </div>
              )}

              {setupMode === 'cloudflare' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      D1 Database Name
                    </label>
                    <input
                      type="text"
                      value={dbName}
                      onChange={(e) => setDbName(e.target.value)}
                      placeholder="kapitalwerk-pms-db"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      D1 Database ID (Leave blank to auto-create)
                    </label>
                    <input
                      type="text"
                      value={dbId}
                      onChange={(e) => setDbId(e.target.value)}
                      placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-4 text-xs text-slate-700">
                  Local hosting is prepared! Click <strong>Initialize Local Database &amp; Shortcut</strong> below to run local D1 migrations, start the local server, and place a double-click <strong>KapitalWerk WPMS</strong> shortcut on your Desktop.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F0FF] pt-4">
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF]"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} />
                  <span>Back</span>
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDatabase(true)}
                    className={
                      setupMode === 'local'
                        ? 'inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#461EB8]'
                        : 'rounded-lg border border-[#E6DEFF] bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-[#F4F0FF]'
                    }
                  >
                    {setupMode === 'local'
                      ? 'Initialize Local Database & Shortcut'
                      : 'Skip (Use Local DB)'}
                  </button>
                  {setupMode === 'cloudflare' && (
                    <button
                      type="button"
                      disabled={!dbName.trim() || !cfAccountId.trim() || !cfApiToken.trim()}
                      onClick={() => void handleDatabase(false)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#461EB8] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span>Continue &amp; Setup D1 + Update Worker</span>
                      <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {/* FINAL LAUNCH HANDOFF (Local at step 5 ready, or Cloudflare at step 7) */}
          {((step === 5 && infraMode === 'local' && localReady) || step === 7) && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={24} strokeWidth={2} />
                </div>
                <div>
                  <h2 className="font-['IBM_Plex_Sans'] text-lg font-bold text-slate-900">
                    {setupMode === 'cloudflare'
                      ? 'Your Live KapitalWerk WPMS is Ready!'
                      : 'Local KapitalWerk WPMS is Ready!'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {setupMode === 'cloudflare'
                      ? 'Complete your remaining Workspace onboarding right on your live Cloudflare website.'
                      : 'Your local database is ready and a double-click Desktop shortcut has been created.'}
                  </p>
                </div>
              </div>

              {!emailConfigured && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  <HugeiconsIcon
                    icon={Alert02Icon}
                    size={15}
                    strokeWidth={2}
                    className="mt-0.5 shrink-0 text-amber-600"
                  />
                  <span>
                    <strong>Email Alerts Disabled:</strong> No email provider credentials were added, so scheduled entries will <strong>not</strong> send email alerts (in-app and browser/PWA notifications still work).
                  </span>
                </div>
              )}

              {setupMode === 'cloudflare' ? (
                <div className="space-y-4 rounded-xl border border-[#D4C6FB] bg-[#F4F0FF]/60 p-5">
                  {isElectronInstaller && installDir && (
                    <div>
                      <div className="text-xs font-semibold text-slate-600">
                        Installed Repository Folder
                      </div>
                      <div className="mt-1 font-mono-num text-xs font-semibold text-[#35168A] break-all">
                        {installDir}
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-semibold text-slate-600">
                      Your Live Working URL
                    </div>
                    <div className="mt-1 font-mono-num text-sm font-bold text-[#35168A] break-all">
                      {liveUrl}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">
                    D1 database migrations, secrets, and Worker bindings are all published. Click below to open your live site and complete Workspace setup with ease!
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {isElectronInstaller ? (
                      <button
                        type="button"
                        onClick={() => void installerBridge?.openExternal(liveUrl)}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#5628D9] px-5 py-2.5 font-['Open_Sans'] text-xs font-semibold text-white transition hover:bg-[#461EB8]"
                      >
                        <span>Complete Onboarding at Live KapitalWerk</span>
                        <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                      </button>
                    ) : (
                      <a
                        href={liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#5628D9] px-5 py-2.5 font-['Open_Sans'] text-xs font-semibold text-white transition hover:bg-[#461EB8]"
                      >
                        <span>Complete Onboarding at Live KapitalWerk</span>
                        <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                      </a>
                    )}
                    {isElectronInstaller && (
                      <button
                        type="button"
                        onClick={() => void installerBridge?.closeWindow()}
                        className="rounded-lg border border-[#D4C6FB] bg-white px-4 py-2.5 text-xs font-semibold text-[#35168A] transition hover:bg-[#F4F0FF]"
                      >
                        Finish &amp; Close Installer
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 rounded-xl border border-[#D4C6FB] bg-[#F4F0FF]/60 p-5">
                  {isElectronInstaller && installDir && (
                    <div>
                      <div className="text-xs font-semibold text-slate-600">
                        Installed Repository Folder
                      </div>
                      <div className="mt-1 font-mono-num text-xs font-semibold text-[#35168A] break-all">
                        {installDir}
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-semibold text-slate-600">
                      Desktop Double-Click Shortcut Created
                    </div>
                    <div className="mt-1 font-mono-num text-xs font-semibold text-[#35168A] break-all">
                      {shortcutPath || 'Desktop\\KapitalWerk WPMS.lnk'}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">
                    Anytime in the future, double-click <strong>KapitalWerk WPMS</strong> on your Desktop to start the local server and open WPMS directly in your browser.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {isElectronInstaller ? (
                      <button
                        type="button"
                        onClick={() => void installerBridge?.openExternal(localUrl)}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#5628D9] px-5 py-2.5 font-['Open_Sans'] text-xs font-semibold text-white transition hover:bg-[#461EB8]"
                      >
                        <span>Launch Local KapitalWerk &amp; Continue Onboarding</span>
                        <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                      </button>
                    ) : (
                      <a
                        href={localUrl}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#5628D9] px-5 py-2.5 font-['Open_Sans'] text-xs font-semibold text-white transition hover:bg-[#461EB8]"
                      >
                        <span>Launch Local KapitalWerk &amp; Continue Onboarding</span>
                        <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                      </a>
                    )}
                    {isElectronInstaller && (
                      <button
                        type="button"
                        onClick={() => void installerBridge?.closeWindow()}
                        className="rounded-lg border border-[#D4C6FB] bg-white px-4 py-2.5 text-xs font-semibold text-[#35168A] transition hover:bg-[#F4F0FF]"
                      >
                        Finish &amp; Close Installer
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-4 text-xs text-slate-600 space-y-1.5">
                <div className="font-semibold text-[#35168A]">
                  Where to View, Reset, or Uninstall Later
                </div>
                <ul className="list-disc space-y-1 pl-4 text-[11px] leading-relaxed">
                  <li>
                    <strong>Local Install &amp; Shortcut (Windows):</strong> View under{' '}
                    <strong>Windows Settings → Apps → Installed apps → Open-KapitalWerk | WPMS</strong>, or double-click{' '}
                    <code className="rounded bg-white px-1 py-0.5 text-[10.5px] text-[#35168A]">
                      Uninstall-KapitalWerk.bat
                    </code>{' '}
                    in the project folder to wipe the local database, shortcut, and config.
                  </li>
                  <li>
                    <strong>Account &amp; Workspace Data:</strong> Open <strong>Settings</strong> inside the app to clear individual tabs or permanently delete your account.
                  </li>
                  <li>
                    <strong>Cloudflare Deployment:</strong> Remove the Worker and D1 database from your Cloudflare Dashboard or via{' '}
                    <code className="rounded bg-white px-1 py-0.5 text-[10.5px] text-[#35168A]">
                      npx wrangler delete
                    </code>
                    .
                  </li>
                </ul>
              </div>
            </>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
