import React, { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Alert02Icon,
  Coins01Icon,
  Delete02Icon,
  LockPasswordIcon,
  Logout01Icon,
  PercentIcon,
  Settings01Icon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { useDialog } from '../context/DialogContext';
import { useToast } from '../context/ToastContext';
import { CustomSelect } from './CustomSelect';
import { McpConnectionsSection } from './McpConnectionsSection';
import { PortfolioIconPicker } from './PortfolioIconPicker';

const CURRENCIES = [
  { value: '$', label: 'USD ($)' },
  { value: '₹', label: 'INR (₹)' },
  { value: '€', label: 'EUR (€)' },
  { value: '£', label: 'GBP (£)' },
  { value: '¥', label: 'JPY (¥)' },
];

const STEP_PRESETS: { label: string; values: [number, number, number, number] }[] = [
  { label: 'Default (10 / 20 / 30 / 40%)', values: [10, 20, 30, 40] },
  { label: 'Equal (25 / 25 / 25 / 25%)', values: [25, 25, 25, 25] },
  { label: 'Aggressive (10 / 15 / 25 / 50%)', values: [10, 15, 25, 50] },
];

type ClearableTab = 'portfolio' | 'accounts' | 'wallet' | 'settings';

const HoldToActionButton: React.FC<{
  label: string;
  holdingLabel: string;
  disabled?: boolean;
  variant?: 'danger' | 'dark';
  onComplete: () => void;
}> = ({ label, holdingLabel, disabled = false, variant = 'danger', onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const DURATION_MS = 1400;

  const stopHold = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  };

  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
  }, []);

  const startHold = () => {
    if (disabled) return;
    setHolding(true);
    startRef.current = performance.now();

    const step = (now: number) => {
      const pct = Math.min(100, ((now - startRef.current) / DURATION_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        stopHold();
        onComplete();
      } else {
        rafRef.current = requestAnimationFrame(step);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const baseBg =
    variant === 'danger'
      ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
      : 'border-rose-300 bg-rose-600 text-white hover:bg-rose-700';

  const fillBg = variant === 'danger' ? 'bg-rose-600/20' : 'bg-rose-900/35';

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      className={`relative inline-flex w-full select-none items-center justify-center gap-2 overflow-hidden rounded-xl border px-4 py-2.5 font-['Open_Sans'] text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto ${baseBg}`}
    >
      <span
        aria-hidden="true"
        style={{ width: `${progress}%` }}
        className={`pointer-events-none absolute inset-y-0 left-0 transition-none ${fillBg}`}
      />
      <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2} className="relative z-10" />
      <span className="relative z-10">{holding ? holdingLabel : label}</span>
    </button>
  );
};

export const SettingsPage: React.FC = () => {
  const {
    portfolios,
    activePortfolio,
    updatePortfolioMeta,
    updatePortfolioParams,
    deletePortfolio,
    userProfile,
    updateUserProfile,
    logout,
    deleteAccount,
    clearTabData,
    assets,
    liabilities,
    walletEntries,
    portfolioTransfers,
    portfolioWithdrawals,
  } = usePms();
  const { confirm } = useDialog();
  const toast = useToast();

  const [profileName, setProfileName] = useState(userProfile?.name ?? '');
  const [profileEmail, setProfileEmail] = useState(userProfile?.email ?? '');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [selectedClearTabs, setSelectedClearTabs] = useState<ClearableTab[]>([]);

  useEffect(() => {
    if (userProfile) {
      setProfileName(userProfile.name);
      setProfileEmail(userProfile.email);
    }
  }, [userProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    const res = await updateUserProfile({
      name: profileName,
      email: profileEmail,
      oldPassword: oldPassword || undefined,
      newPassword: newPassword || undefined,
    });
    setSavingProfile(false);
    if (!res.ok) {
      toast.error({
        title: 'Profile Update Failed',
        description: res.error ?? 'Could not update profile.',
      });
      return;
    }
    setOldPassword('');
    setNewPassword('');
    toast.success({
      title: 'Profile Updated',
      description: newPassword
        ? 'Your name, email, and password have been updated.'
        : 'Your profile details have been saved.',
    });
  };

  const toggleClearTab = (tab: ClearableTab) => {
    setSelectedClearTabs((prev) =>
      prev.includes(tab) ? prev.filter((t) => t !== tab) : [...prev, tab]
    );
  };

  const clearTabOptions: {
    id: ClearableTab;
    label: string;
    detail: string;
    count: string;
  }[] = [
    {
      id: 'portfolio',
      label: 'Portfolio Trades',
      detail: 'Clears all trade rows and buying steps across portfolios.',
      count: `${activePortfolio.rows.length} trade${activePortfolio.rows.length === 1 ? '' : 's'}`,
    },
    {
      id: 'accounts',
      label: 'Accounts (Assets & Liabilities)',
      detail: 'Clears scheduled assets, liabilities, and recurring logs.',
      count: `${assets.length + liabilities.length} entr${assets.length + liabilities.length === 1 ? 'y' : 'ies'}`,
    },
    {
      id: 'wallet',
      label: 'Financial & Portfolio Wallets',
      detail: 'Clears deposits, withdrawals, and portfolio transfers.',
      count: `${walletEntries.length + portfolioTransfers.length + portfolioWithdrawals.length} item${walletEntries.length + portfolioTransfers.length + portfolioWithdrawals.length === 1 ? '' : 's'}`,
    },
    {
      id: 'settings',
      label: 'Portfolio Settings',
      detail: 'Resets charges, fees, and step allocation percentages.',
      count: 'Defaults',
    },
  ];

  const stepSum = activePortfolio.params.stepPercentages.reduce(
    (acc, v) => acc + (Number.isFinite(v) ? v : 0),
    0
  );

  const handleStepChange = (index: 0 | 1 | 2 | 3, rawValue: string) => {
    const parsed = parseFloat(rawValue);
    const next: [number, number, number, number] = [
      ...activePortfolio.params.stepPercentages,
    ];
    next[index] = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    updatePortfolioParams(activePortfolio.id, { stepPercentages: next });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="text-xs text-slate-500">
          Configure portfolio details, buying steps, charges, and calculation rules.
        </p>
      </div>

      {/* Section Grid — fills full available width cleanly */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Section 1: General */}
        <section className="rounded-xl border border-[#E6DEFF] bg-white p-5 shadow-2xs space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2.5 border-b border-[#F4F0FF] pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6DEFF] text-[#5628D9]">
              <HugeiconsIcon icon={Settings01Icon} size={16} strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">General</h2>
              <p className="text-[11px] text-slate-500">Display name and currency symbol.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Portfolio Name
              </label>
              <input
                type="text"
                value={activePortfolio.name}
                onChange={(e) =>
                  updatePortfolioMeta(activePortfolio.id, {
                    name: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Currency
              </label>
              <CustomSelect
                ariaLabel="Currency"
                value={activePortfolio.currency}
                options={CURRENCIES}
                onChange={(val) =>
                  updatePortfolioMeta(activePortfolio.id, { currency: val })
                }
              />
            </div>
          </div>

          {/* Portfolio Icon Picker */}
          <div className="pt-1">
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Portfolio Icon
            </label>
            <PortfolioIconPicker
              value={activePortfolio.icon ?? 'briefcase'}
              onChange={(icon) =>
                updatePortfolioMeta(activePortfolio.id, { icon })
              }
            />
          </div>

          {portfolios.length > 1 && (
            <div className="flex items-center justify-between border-t border-[#F4F0FF] pt-3">
              <span className="text-xs text-slate-500">
                Delete this workspace and all its trades, wallet, and accounts data.
              </span>
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({
                    title: `Delete "${activePortfolio.name}"?`,
                    description: 'This permanently deletes this workspace and all of its trades, wallets, and accounts. This action cannot be undone.',
                    confirmLabel: 'Delete Workspace',
                    tone: 'danger',
                  });
                  if (ok) {
                    const name = activePortfolio.name;
                    deletePortfolio(activePortfolio.id);
                    toast.info({
                      title: 'Workspace Deleted',
                      description: `"${name}" has been permanently removed.`,
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2} />
                <span>Delete Workspace</span>
              </button>
            </div>
          )}
        </section>

        {/* Section 2: Charges & Fees */}
        <section className="rounded-xl border border-[#E6DEFF] bg-white p-5 shadow-2xs space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2.5 border-b border-[#F4F0FF] pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6DEFF] text-[#5628D9]">
              <HugeiconsIcon icon={Coins01Icon} size={16} strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Charges &amp; Fees</h2>
              <p className="text-[11px] text-slate-500">
                Choose percentage (%) or exact flat amount ({activePortfolio.currency}) for Buy &amp; Sell tax/fees.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Buy Charges */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  Buy Charges (
                  {(activePortfolio.params.buyChargeMode ?? 'percent') === 'fixed'
                    ? activePortfolio.currency
                    : '%'}
                  )
                </label>
                <div className="inline-flex rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() =>
                      updatePortfolioParams(activePortfolio.id, {
                        buyChargeMode: 'percent',
                      })
                    }
                    className={`rounded-md px-2 py-0.5 transition ${
                      (activePortfolio.params.buyChargeMode ?? 'percent') === 'percent'
                        ? 'bg-[#5628D9] text-white'
                        : 'text-slate-600 hover:text-[#35168A]'
                    }`}
                  >
                    %
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updatePortfolioParams(activePortfolio.id, {
                        buyChargeMode: 'fixed',
                      })
                    }
                    className={`rounded-md px-2 py-0.5 transition ${
                      activePortfolio.params.buyChargeMode === 'fixed'
                        ? 'bg-[#5628D9] text-white'
                        : 'text-slate-600 hover:text-[#35168A]'
                    }`}
                  >
                    {activePortfolio.currency}
                  </button>
                </div>
              </div>
              <input
                type="number"
                step={(activePortfolio.params.buyChargeMode ?? 'percent') === 'fixed' ? '0.5' : '0.05'}
                min="0"
                value={activePortfolio.params.buyChargePercent}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  updatePortfolioParams(activePortfolio.id, {
                    buyChargePercent: Number.isNaN(val) ? 0 : Math.max(0, val),
                  });
                }}
                className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                {(activePortfolio.params.buyChargeMode ?? 'percent') === 'fixed'
                  ? `Exact flat ${activePortfolio.currency} tax/fee per bought trade`
                  : 'Applied as % of Bought Value'}
              </p>
            </div>

            {/* Sell Charges */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  Sell Charges (
                  {(activePortfolio.params.sellChargeMode ?? 'percent') === 'fixed'
                    ? activePortfolio.currency
                    : '%'}
                  )
                </label>
                <div className="inline-flex rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() =>
                      updatePortfolioParams(activePortfolio.id, {
                        sellChargeMode: 'percent',
                      })
                    }
                    className={`rounded-md px-2 py-0.5 transition ${
                      (activePortfolio.params.sellChargeMode ?? 'percent') === 'percent'
                        ? 'bg-[#5628D9] text-white'
                        : 'text-slate-600 hover:text-[#35168A]'
                    }`}
                  >
                    %
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updatePortfolioParams(activePortfolio.id, {
                        sellChargeMode: 'fixed',
                      })
                    }
                    className={`rounded-md px-2 py-0.5 transition ${
                      activePortfolio.params.sellChargeMode === 'fixed'
                        ? 'bg-[#5628D9] text-white'
                        : 'text-slate-600 hover:text-[#35168A]'
                    }`}
                  >
                    {activePortfolio.currency}
                  </button>
                </div>
              </div>
              <input
                type="number"
                step={(activePortfolio.params.sellChargeMode ?? 'percent') === 'fixed' ? '0.5' : '0.05'}
                min="0"
                value={activePortfolio.params.sellChargePercent}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  updatePortfolioParams(activePortfolio.id, {
                    sellChargePercent: Number.isNaN(val) ? 0 : Math.max(0, val),
                  });
                }}
                className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                {(activePortfolio.params.sellChargeMode ?? 'percent') === 'fixed'
                  ? `Exact flat ${activePortfolio.currency} tax/fee per sold trade`
                  : 'Applied as % of Sell Amount'}
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Buying Steps Allocation */}
        <section className="rounded-xl border border-[#E6DEFF] bg-white p-5 shadow-2xs space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4F0FF] pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6DEFF] text-[#5628D9]">
                <HugeiconsIcon icon={PercentIcon} size={16} strokeWidth={2} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Buying Steps Allocation</h2>
                <p className="text-[11px] text-slate-500">
                  Percentage of each row&apos;s buying value deployed per step.
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono-num text-[11px] font-semibold ${
                Math.abs(stepSum - 100) < 0.01
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              Total: {stepSum.toFixed(1).replace(/\.0$/, '')}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {([0, 1, 2, 3] as const).map((idx) => (
              <div key={idx} className="rounded-lg bg-[#F8F6FF] p-3 ring-1 ring-[#E6DEFF]">
                <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                  Step {idx + 1} (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={activePortfolio.params.stepPercentages[idx]}
                  onChange={(e) => handleStepChange(idx, e.target.value)}
                  className="font-mono-num w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {STEP_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  updatePortfolioParams(activePortfolio.id, {
                    stepPercentages: preset.values,
                  })
                }
                className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] px-3 py-2 text-center text-xs font-medium text-slate-700 transition hover:border-[#5628D9] hover:bg-[#F4F0FF] hover:text-[#35168A]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        {/* Section 5: AI & MCP Connections */}
        <McpConnectionsSection />

        {/* Section 6: User Profile & Account Security */}
        <section className="rounded-xl border border-[#E6DEFF] bg-white p-5 shadow-2xs space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2.5 border-b border-[#F4F0FF] pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4F0FF] text-[#5628D9]">
              <HugeiconsIcon icon={UserCircleIcon} size={17} strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">User Profile &amp; Security</h2>
              <p className="text-[11px] text-slate-500">
                Update your name, email, or password, or sign out / delete your account.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF]/70 p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <HugeiconsIcon icon={LockPasswordIcon} size={13} strokeWidth={2} />
                  <span>Current Password (to change password)</span>
                </label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Enter old password"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  New Password (min 6 chars)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Leave blank to keep current"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5628D9] px-4 py-2 font-['Open_Sans'] text-xs font-semibold text-white shadow-2xs transition hover:bg-[#461EB8] disabled:opacity-55 sm:w-auto"
              >
                <span>{savingProfile ? 'Saving...' : 'Save Profile & Security'}</span>
              </button>

              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Sign Out?',
                      description: 'You will be signed out of your KapitalWerk session.',
                      confirmLabel: 'Sign Out',
                      tone: 'primary',
                    });
                    if (ok) {
                      await logout();
                      toast.info({
                        title: 'Signed Out',
                        description: 'Your session has been closed.',
                      });
                    }
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3.5 py-2 font-['Open_Sans'] text-xs font-semibold text-slate-700 transition hover:bg-[#F4F0FF] hover:text-[#35168A] sm:w-auto"
                >
                  <HugeiconsIcon icon={Logout01Icon} size={14} strokeWidth={2} />
                  <span>Log Out</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Delete Account Permanently?',
                      description:
                        'This permanently deletes your user account, all portfolios, trades, wallets, and scheduled accounts from our servers. This cannot be undone.',
                      confirmLabel: 'Delete Permanently',
                      tone: 'danger',
                    });
                    if (!ok) return;
                    const res = await deleteAccount();
                    if (!res.ok) {
                      toast.error({
                        title: 'Delete Failed',
                        description: res.error ?? 'Could not delete account.',
                      });
                    } else {
                      toast.info({
                        title: 'Account Deleted',
                        description: 'Your account and all data have been permanently removed.',
                      });
                    }
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 font-['Open_Sans'] text-xs font-semibold text-rose-700 transition hover:bg-rose-100 sm:w-auto"
                >
                  <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2} />
                  <span>Delete Account</span>
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* Section 6: Clear Data (Tab-wise Multi-Select & Hold-to-Delete) */}
        <section className="rounded-xl border border-rose-200/80 bg-white p-5 shadow-2xs space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                <HugeiconsIcon icon={Alert02Icon} size={17} strokeWidth={2} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Clear Data &amp; Full Reset</h2>
                <p className="text-[11px] text-slate-500">
                  Select specific tabs to clear, or hold to wipe all workspace data.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setSelectedClearTabs((prev) =>
                  prev.length === clearTabOptions.length
                    ? []
                    : clearTabOptions.map((o) => o.id)
                )
              }
              className="rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] px-3 py-1.5 font-['Open_Sans'] text-xs font-semibold text-[#35168A] transition hover:bg-[#E6DEFF]"
            >
              {selectedClearTabs.length === clearTabOptions.length
                ? 'Clear Selection'
                : 'Select All'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {clearTabOptions.map((opt) => {
              const checked = selectedClearTabs.includes(opt.id);
              return (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 transition ${
                    checked
                      ? 'border-rose-300 bg-rose-50/50 ring-1 ring-rose-200'
                      : 'border-[#E6DEFF] bg-[#F8F6FF]/50 hover:border-[#D4C6FB]'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleClearTab(opt.id)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-[#D4C6FB] accent-rose-600"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900">
                        {opt.label}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {opt.detail}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                    {opt.count}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="flex flex-col items-stretch justify-between gap-2.5 border-t border-rose-100 pt-4 sm:flex-row sm:items-center">
            <HoldToActionButton
              label={`Hold to Delete Selected (${selectedClearTabs.length})`}
              holdingLabel="Keep holding to confirm..."
              disabled={selectedClearTabs.length === 0}
              variant="danger"
              onComplete={async () => {
                const ok = await confirm({
                  title: `Clear ${selectedClearTabs.length} Selected Section${selectedClearTabs.length === 1 ? '' : 's'}?`,
                  description:
                    'This will permanently clear the selected tab data from your workspace.',
                  confirmLabel: 'Yes, Clear Selected',
                  tone: 'danger',
                });
                if (!ok) return;
                clearTabData(selectedClearTabs);
                toast.info({
                  title: 'Selected Data Cleared',
                  description: `Cleared ${selectedClearTabs.join(', ')}.`,
                });
                setSelectedClearTabs([]);
              }}
            />

            <HoldToActionButton
              label="Hold to Full Reset All Data"
              holdingLabel="Keep holding to reset..."
              variant="dark"
              onComplete={async () => {
                const ok = await confirm({
                  title: 'Full Reset All Workspace Data?',
                  description:
                    'This clears all Portfolio Trades, Accounts, Wallets, and resets Portfolio Settings to defaults.',
                  confirmLabel: 'Yes, Reset Everything',
                  tone: 'danger',
                });
                if (!ok) return;
                clearTabData(['portfolio', 'accounts', 'wallet', 'settings']);
                setSelectedClearTabs([]);
                toast.info({
                  title: 'Workspace Fully Reset',
                  description: 'All trades, accounts, wallets, and settings were cleared.',
                });
              }}
            />
          </div>
        </section>
      </div>
    </div>
  );
};
