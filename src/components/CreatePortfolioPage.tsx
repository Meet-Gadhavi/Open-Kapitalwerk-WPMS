import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  Coins01Icon,
  PercentIcon,
  Settings01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { DEFAULT_PORTFOLIO_PARAMS } from '../utils/calculations';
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

const WIZARD_STEPS = [
  { step: 1, title: 'Basics', subtitle: 'Name, currency & icon', icon: Settings01Icon },
  { step: 2, title: 'Buying Steps', subtitle: 'Allocation percentages', icon: PercentIcon },
  { step: 3, title: 'Fees & Review', subtitle: 'Charges & confirm', icon: Coins01Icon },
] as const;

export const CreatePortfolioPage: React.FC = () => {
  const { createPortfolio, setActiveTab } = usePms();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('$');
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

  const stepSum = stepPercentages.reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0);
  const progressPct = ((step - 1) / (WIZARD_STEPS.length - 1)) * 100;

  const handleStepChange = (index: 0 | 1 | 2 | 3, raw: string) => {
    const parsed = parseFloat(raw);
    const next: [number, number, number, number] = [...stepPercentages];
    next[index] = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    setStepPercentages(next);
  };

  const handleFinish = () => {
    if (!name.trim()) {
      setStep(1);
      return;
    }
    createPortfolio(name.trim(), currency, icon, {
      stepPercentages,
      buyChargePercent,
      sellChargePercent,
    });
    setActiveTab('portfolio');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Create New Workspace
        </h1>
        <p className="text-xs text-slate-500">
          Set up your workspace step by step. Each workspace keeps its own trades, wallets, accounts, settings, and dashboard.
        </p>
      </div>

      {/* Progress Bar & Steps */}
      <div className="rounded-xl border border-[#E6DEFF] bg-white p-5 shadow-2xs space-y-4">
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#F4F0FF]">
          <div
            className="h-full rounded-full bg-[#5628D9] transition-all duration-300 ease-out"
            style={{ width: `${Math.max(12, progressPct)}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          {WIZARD_STEPS.map((item) => {
            const done = step > item.step;
            const current = step === item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => {
                  if (item.step < step || (item.step === 2 && name.trim()) || (item.step === 3 && name.trim())) {
                    setStep(item.step as 1 | 2 | 3);
                  }
                }}
                className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition ${
                  current
                    ? 'border-[#5628D9] bg-[#F4F0FF]'
                    : done
                      ? 'border-[#D4C6FB] bg-white'
                      : 'border-slate-100 bg-slate-50/70 opacity-70'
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
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-slate-900">{item.title}</div>
                  <div className="hidden sm:block truncate text-[10.5px] text-slate-500">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content Card */}
      <div key={step} className="kw-page-enter rounded-xl border border-[#E6DEFF] bg-white p-6 shadow-2xs space-y-5">
        {step === 1 && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Growth Equity, Swing Trades, India Core"
                  autoFocus
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Currency
                </label>
                <CustomSelect
                  ariaLabel="Currency"
                  value={currency}
                  options={CURRENCIES}
                  onChange={setCurrency}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Choose Workspace Icon
              </label>
              <PortfolioIconPicker
                value={icon}
                onChange={setIcon}
                buttonSizeClass="h-10 w-10"
              />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Buying Steps Allocation</h2>
                <p className="text-[11px] text-slate-500">
                  Set how much of each row&apos;s buying value is deployed at each step.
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
                    value={stepPercentages[idx]}
                    onChange={(e) => handleStepChange(idx, e.target.value)}
                    className="font-mono-num w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {STEP_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setStepPercentages([...preset.values])}
                  className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] px-3 py-2 text-center text-xs font-medium text-slate-700 transition hover:border-[#5628D9] hover:bg-[#F4F0FF] hover:text-[#35168A]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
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
                  className="font-mono-num w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-[#5628D9] focus:ring-2 focus:ring-[#5628D9]/20"
                />
              </div>
            </div>

            {/* Summary Preview */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4C6FB] bg-[#F4F0FF] p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#5628D9] text-white">
                  <PortfolioAvatar icon={icon} size={20} />
                </span>
                <div>
                  <div className="text-sm font-bold text-[#35168A]">
                    {name.trim() || 'Untitled Workspace'} ({currency})
                  </div>
                  <div className="font-mono-num text-[11px] text-slate-600">
                    Steps: {stepPercentages.join(' / ')}% · Fees: {buyChargePercent}% / {sellChargePercent}%
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Footer Navigation Buttons */}
        <div className="flex items-center justify-between border-t border-[#F4F0FF] pt-4">
          <button
            type="button"
            onClick={() => (step === 1 ? setActiveTab('dashboard') : setStep((step - 1) as 1 | 2))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DEFF] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-[#F4F0FF]"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} />
            <span>{step === 1 ? 'Cancel' : 'Back'}</span>
          </button>

          {step < 3 ? (
            <button
              type="button"
              disabled={step === 1 && !name.trim()}
              onClick={() => setStep((step + 1) as 2 | 3)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#461EB8] disabled:opacity-45"
            >
              <span>Next</span>
              <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#461EB8]"
            >
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} strokeWidth={2} />
              <span>Create Workspace</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
