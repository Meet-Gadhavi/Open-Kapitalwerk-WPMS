import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Briefcase01Icon,
  CheckmarkCircle02Icon,
  Coins01Icon,
  MinusSignIcon,
  PercentIcon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { DEFAULT_PORTFOLIO_PARAMS, formatMoney } from '../utils/calculations';
import { CustomSelect } from './CustomSelect';
import { PortfolioAvatar } from './PortfolioAvatar';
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

const ONBOARDING_STEPS = [
  { step: 1, title: 'Your Profile', subtitle: 'Name & starting cash', icon: UserIcon },
  { step: 2, title: 'Portfolio', subtitle: 'Name & icon', icon: Briefcase01Icon },
  { step: 3, title: 'Buying Steps', subtitle: 'Allocation %', icon: PercentIcon },
  { step: 4, title: 'Fees & Launch', subtitle: 'Review & go', icon: Coins01Icon },
] as const;

export const OnboardingPage: React.FC = () => {
  const { completeOnboarding, userProfile, logout } = usePms();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [initialWalletStr, setInitialWalletStr] = useState('0');
  const [walletSpin, setWalletSpin] = useState<{ key: number; dir: 'up' | 'down' } | null>(null);
  const [currency, setCurrency] = useState('$');

  const [portfolioName, setPortfolioName] = useState('');
  const [icon, setIcon] = useState('briefcase');

  const [stepPercentages, setStepPercentages] = useState<[number, number, number, number]>([
    ...DEFAULT_PORTFOLIO_PARAMS.stepPercentages,
  ]);
  const [buyChargePercent, setBuyChargePercent] = useState(
    DEFAULT_PORTFOLIO_PARAMS.buyChargePercent
  );
  const [sellChargePercent, setSellChargePercent] = useState(
    DEFAULT_PORTFOLIO_PARAMS.sellChargePercent
  );

  const stepSum = stepPercentages.reduce(
    (acc, v) => acc + (Number.isFinite(v) ? v : 0),
    0
  );
  const progressPct = ((step - 1) / (ONBOARDING_STEPS.length - 1)) * 100;
  const parsedInitialDeposit = parseFloat(initialWalletStr);
  const initialDepositValue =
    !Number.isNaN(parsedInitialDeposit) && parsedInitialDeposit > 0
      ? parsedInitialDeposit
      : 0;

  const handleStepChange = (index: 0 | 1 | 2 | 3, raw: string) => {
    const parsed = parseFloat(raw);
    const next: [number, number, number, number] = [...stepPercentages];
    next[index] = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    setStepPercentages(next);
  };

  const handleFinish = () => {
    if (!portfolioName.trim()) {
      setStep(2);
      return;
    }
    completeOnboarding({
      portfolioName: portfolioName.trim(),
      currency,
      icon,
      params: {
        stepPercentages,
        buyChargePercent,
        sellChargePercent,
      },
      initialWalletDeposit: initialDepositValue,
    });
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F8F6FF] px-3.5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-slate-900 sm:px-4 sm:py-8">
      <div className="w-full max-w-3xl space-y-4 sm:space-y-6">
        {/* Brand & Welcome Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/Feednexa%20hahaha.png"
              alt="KapitalWerk"
              className="h-10 w-10 shrink-0 rounded-xl bg-white p-1.5 shadow-2xs ring-1 ring-[#E6DEFF] object-contain"
            />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-['IBM_Plex_Sans'] text-lg font-bold tracking-tight text-[#35168A] sm:text-xl">
                Welcome, {userProfile?.name ?? 'Investor'}
              </h1>
              <p className="text-xs leading-snug text-slate-500">
                Set up your starting wallet and first investment portfolio.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
            <span className="whitespace-nowrap rounded-full border border-[#D4C6FB] bg-white px-3 py-1 font-['Open_Sans'] text-[11px] font-semibold text-[#5628D9]">
              Step {step} of {ONBOARDING_STEPS.length}
            </span>
            <button
              type="button"
              onClick={() => void logout()}
              className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1 font-['Open_Sans'] text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Animated Progress Bar & Step Indicators */}
        <div className="space-y-3 rounded-xl border border-[#E6DEFF] bg-white p-3.5 shadow-2xs sm:space-y-4 sm:p-5">
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#F4F0FF]">
            <div
              className="h-full rounded-full bg-[#5628D9] transition-all duration-300 ease-out"
              style={{ width: `${Math.max(10, progressPct)}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
            {ONBOARDING_STEPS.map((item) => {
              const done = step > item.step;
              const current = step === item.step;
              const canJump =
                item.step <= step ||
                item.step === 2 ||
                (item.step >= 3 && portfolioName.trim().length > 0);
              return (
                <button
                  key={item.step}
                  type="button"
                  disabled={!canJump}
                  onClick={() => {
                    if (canJump) setStep(item.step as 1 | 2 | 3 | 4);
                  }}
                  className={`flex min-w-0 items-center gap-2 rounded-lg border p-2 text-left transition sm:gap-2.5 sm:p-2.5 ${
                    current
                      ? 'border-[#5628D9] bg-[#F4F0FF]'
                      : done
                        ? 'border-[#D4C6FB] bg-white'
                        : 'border-slate-100 bg-slate-50/70 opacity-65'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      done
                        ? 'bg-[#5628D9] text-white'
                        : current
                          ? 'bg-[#E6DEFF] text-[#35168A]'
                          : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {done ? (
                      <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} strokeWidth={2.2} />
                    ) : (
                      item.step
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-bold text-slate-900 sm:text-xs">
                      {item.title}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Content Card */}
        <div
          key={step}
          className="kw-page-enter space-y-4 rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs sm:space-y-5 sm:p-6"
        >
          {/* STEP 1: Currency & Starting Financial Wallet */}
          {step === 1 && (
            <>
              <div className="w-full sm:mx-auto sm:max-w-xs">
                <label className="mb-1.5 block text-center font-['Open_Sans'] text-xs font-semibold text-slate-700">
                  Preferred Currency
                </label>
                <CustomSelect
                  value={currency}
                  options={CURRENCIES}
                  onChange={setCurrency}
                  ariaLabel="Preferred Currency"
                />
              </div>

              <div className="flex flex-col items-center py-2">
                <label className="mb-3 block text-center font-['Open_Sans'] text-xs font-semibold text-slate-700">
                  Starting Financial Wallet Balance ({currency}) — Optional
                </label>
                <div className="inline-flex max-w-full items-center justify-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    aria-label="Decrease starting balance"
                    onClick={() => {
                      const next = Math.max(0, initialDepositValue - 100);
                      setInitialWalletStr(String(next));
                      setWalletSpin((prev) => ({ key: (prev?.key ?? 0) + 1, dir: 'down' }));
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#5628D9] shadow-2xs ring-1 ring-[#D4C6FB] transition hover:bg-[#F4F0FF] active:scale-95 sm:h-10 sm:w-10"
                  >
                    <HugeiconsIcon icon={MinusSignIcon} size={17} strokeWidth={2.3} />
                  </button>

                  <div
                    key={walletSpin?.key ?? 0}
                    className={`flex min-w-[88px] max-w-[200px] items-center justify-center gap-0.5 px-1.5 sm:min-w-[96px] sm:px-2 ${
                      walletSpin?.dir === 'up'
                        ? 'kw-num-spin-up'
                        : walletSpin?.dir === 'down'
                          ? 'kw-num-spin-down'
                          : ''
                    }`}
                  >
                    <span className="pointer-events-none shrink-0 text-xl font-bold text-[#5628D9]">
                      {currency}
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={initialWalletStr}
                      onChange={(e) => {
                        const sanitized = e.target.value.replace(/[^0-9.]/g, '');
                        setWalletSpin(null);
                        setInitialWalletStr(sanitized);
                      }}
                      placeholder="0"
                      style={{
                        width: `${Math.min(12, Math.max(1, (initialWalletStr || '0').length)) + 0.4}ch`,
                      }}
                      className="font-mono-num shrink-0 bg-transparent py-1 text-left text-xl font-bold text-slate-900 outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    aria-label="Increase starting balance"
                    onClick={() => {
                      const next = initialDepositValue + 100;
                      setInitialWalletStr(String(next));
                      setWalletSpin((prev) => ({ key: (prev?.key ?? 0) + 1, dir: 'up' }));
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5628D9] text-white shadow-2xs transition hover:bg-[#461EB8] active:scale-95 sm:h-10 sm:w-10"
                  >
                    <HugeiconsIcon icon={Add01Icon} size={17} strokeWidth={2.3} />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* STEP 2: Portfolio Name & Icon */}
          {step === 2 && (
            <>
              <div>
                <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
                  Portfolio Name
                </label>
                <input
                  type="text"
                  value={portfolioName}
                  onChange={(e) => setPortfolioName(e.target.value)}
                  placeholder="e.g. Core Equity, Tech Swing, Long-Term"
                  autoFocus
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-base text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20 sm:text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
                  Portfolio Icon
                </label>
                <PortfolioIconPicker value={icon} onChange={setIcon} />
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#E6DEFF] text-[#5628D9]">
                  <PortfolioAvatar icon={icon} size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-['IBM_Plex_Sans'] text-sm font-bold text-slate-900">
                    {portfolioName.trim() || 'Your Portfolio'}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    Owner: {userProfile?.name ?? 'Investor'} · Currency: {currency}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* STEP 3: Buying Steps Allocation */}
          {step === 3 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-['IBM_Plex_Sans'] text-sm font-bold text-slate-900">
                    Buying Steps Allocation (%)
                  </div>
                  <p className="text-xs text-slate-500">
                    Configure how each trade budget splits across 4 buying steps.
                  </p>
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

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                {([0, 1, 2, 3] as const).map((idx) => (
                  <div key={idx}>
                    <label className="mb-1 block text-[11px] font-medium text-slate-500">
                      Step {idx + 1} (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={stepPercentages[idx]}
                      onChange={(e) => handleStepChange(idx, e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-base font-semibold text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20 sm:text-sm"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {STEP_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setStepPercentages([...preset.values])}
                    className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] px-3 py-2.5 text-center text-xs font-medium text-[#35168A] transition hover:border-[#5628D9] hover:bg-[#F4F0FF] sm:py-2"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* STEP 4: Fees & Review */}
          {step === 4 && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Buy Charges (%)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={buyChargePercent}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setBuyChargePercent(Number.isNaN(val) ? 0 : Math.max(0, val));
                    }}
                    className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-base font-semibold text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20 sm:text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Sell Charges (%)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={sellChargePercent}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setSellChargePercent(Number.isNaN(val) ? 0 : Math.max(0, val));
                    }}
                    className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-base font-semibold text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20 sm:text-sm"
                  />
                </div>
              </div>

              {/* Summary Preview */}
              <div className="space-y-2.5 rounded-xl border border-[#D4C6FB] bg-[#F4F0FF]/50 p-3.5 text-xs sm:p-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#E6DEFF] text-[#5628D9]">
                    <PortfolioAvatar icon={icon} size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold text-slate-900">
                      {portfolioName.trim()} ({currency})
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      Owner: {userProfile?.name ?? 'Investor'} · Starting Wallet: {formatMoney(initialDepositValue, currency)}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono-num text-[11px] text-slate-700">
                  <span className="rounded-md bg-white/80 px-2 py-1 ring-1 ring-[#E6DEFF]">
                    Steps: {stepPercentages.join(' / ')}%
                  </span>
                  <span className="rounded-md bg-white/80 px-2 py-1 ring-1 ring-[#E6DEFF]">
                    Buy Fee: {buyChargePercent}%
                  </span>
                  <span className="rounded-md bg-white/80 px-2 py-1 ring-1 ring-[#E6DEFF]">
                    Sell Fee: {sellChargePercent}%
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => {
                if (step > 1) setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
              }}
              disabled={step === 1}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 sm:flex-initial sm:py-2"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} />
              <span>Back</span>
            </button>

            {step < 4 ? (
              <button
                type="button"
                disabled={step === 2 && !portfolioName.trim()}
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                className="inline-flex flex-[1.6] items-center justify-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#461EB8] disabled:opacity-50 sm:flex-initial sm:py-2"
              >
                <span>Continue</span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex flex-[1.6] items-center justify-center gap-1.5 rounded-lg bg-[#5628D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#461EB8] sm:flex-initial sm:py-2"
              >
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} strokeWidth={2.2} />
                <span>Go to Dashboard</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
