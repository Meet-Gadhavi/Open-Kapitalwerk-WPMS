import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  ArrowDownRight01Icon,
  ArrowUpRight01Icon,
  Briefcase01Icon,
  ChartDecreaseIcon,
  ChartIncreaseIcon,
  Delete02Icon,
  Edit02Icon,
  InformationCircleIcon,
  Invoice01Icon,
  MoneyBag02Icon,
  Notification01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { useRightPanel } from '../context/RightPanelContext';
import { useDialog } from '../context/DialogContext';
import { useToast } from '../context/ToastContext';
import { getAccountIcon } from '../utils/accountIcons';
import {
  TIMEFRAME_OPTIONS,
  convertTimeframeAmount,
  formatMoney,
} from '../utils/calculations';
import { formatScheduleSummary } from '../utils/scheduler';
import {
  getPhoneNotificationPermission,
  requestPhoneNotificationPermission,
  showPhoneNotification,
} from '../utils/phoneNotifications';
import type { AccountEntry } from '../types/pms';
import { AddAccountEntryPanel } from './AddAccountEntryPanel';
import { AccountEntryInfoPanel } from './AccountEntryInfoPanel';

type AccountsSubTab = 'assets' | 'liabilities';

export const AccountsPage: React.FC = () => {
  const {
    activePortfolio,
    totals,
    accountsTimeframe,
    setAccountsTimeframe,
    assets,
    liabilities,
    deleteAsset,
    deleteLiability,
  } = usePms();
  const { togglePanel } = useRightPanel();
  const { confirm } = useDialog();
  const toast = useToast();

  const [subTab, setSubTab] = useState<AccountsSubTab>('assets');
  const [phonePermission, setPhonePermission] = useState(() =>
    getPhoneNotificationPermission()
  );
  const currency = activePortfolio.currency;
  const timeframeScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollCue = useCallback(() => {
    const el = timeframeScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    updateScrollCue();
    window.addEventListener('resize', updateScrollCue);
    return () => window.removeEventListener('resize', updateScrollCue);
  }, [updateScrollCue]);

  const activeTimeframeMeta =
    TIMEFRAME_OPTIONS.find((t) => t.id === accountsTimeframe) ??
    TIMEFRAME_OPTIONS[3];

  const portfolioProfit = totals.totalNetProfit > 0 ? totals.totalNetProfit : 0;
  const portfolioLoss = totals.totalNetProfit < 0 ? Math.abs(totals.totalNetProfit) : 0;

  const totalNonPortfolioAssets = useMemo(
    () =>
      assets.reduce(
        (sum, item) =>
          sum +
          convertTimeframeAmount(item.amount, item.frequency, accountsTimeframe),
        0
      ),
    [assets, accountsTimeframe]
  );

  const totalAssets = portfolioProfit + totalNonPortfolioAssets;

  const totalNonPortfolioLiabilities = useMemo(
    () =>
      liabilities.reduce(
        (sum, item) =>
          sum +
          convertTimeframeAmount(item.amount, item.frequency, accountsTimeframe),
        0
      ),
    [liabilities, accountsTimeframe]
  );

  const totalLiabilities = portfolioLoss + totalNonPortfolioLiabilities;

  const netCashFlow = totalAssets - totalLiabilities;

  const handleOpenAddPanel = () => {
    const isAsset = subTab === 'assets';
    togglePanel({
      id: isAsset ? 'add-asset' : 'add-liability',
      title: isAsset ? 'Add Asset / Income' : 'Add Liability / Expense',
      content: <AddAccountEntryPanel mode={isAsset ? 'asset' : 'liability'} />,
    });
  };

  const handleOpenEditPanel = (mode: 'asset' | 'liability', entry: AccountEntry) => {
    togglePanel({
      id: `edit-${mode}-${entry.id}`,
      title: mode === 'asset' ? `Edit Asset: ${entry.name}` : `Edit Liability: ${entry.name}`,
      content: <AddAccountEntryPanel mode={mode} editingEntry={entry} />,
    });
  };

  const handleOpenInfoPanel = (mode: 'asset' | 'liability', entry: AccountEntry) => {
    togglePanel({
      id: `info-${mode}-${entry.id}`,
      title: `${entry.name} · Details & Edits`,
      content: <AccountEntryInfoPanel mode={mode} entry={entry} />,
    });
  };

  return (
    <div className="space-y-5 font-['Source_Sans_3']">
      {/* Page Title & Unified Timeframe Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-['IBM_Plex_Sans'] text-xl font-bold tracking-tight text-slate-900">
            Accounts
          </h1>
          <p className="text-xs text-slate-500">
            Manage income sources (Assets) and recurring obligations (Liabilities) on a unified schedule.
          </p>
          {phonePermission === 'default' && (
            <button
              type="button"
              onClick={async () => {
                const next = await requestPhoneNotificationPermission();
                setPhonePermission(next);
                if (next === 'granted') {
                  toast.success({
                    title: 'Phone Alerts Enabled',
                    description:
                      'You will receive phone notifications for scheduled credits and debits.',
                  });
                  void showPhoneNotification({
                    title: 'KapitalWerk Phone Alerts Ready',
                    body: 'Scheduled Asset credits and Liability debits will notify you here.',
                    tag: 'kw-alerts-enabled',
                    url: '/accounts',
                  });
                }
              }}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#D4C6FB] bg-[#F4F0FF] px-2.5 py-1 font-['Open_Sans'] text-[11px] font-semibold text-[#35168A] transition hover:bg-[#E6DEFF]"
            >
              <HugeiconsIcon icon={Notification01Icon} size={13} strokeWidth={2} />
              <span>Enable Phone Alerts</span>
            </button>
          )}
        </div>

        {/* Unified Timeframe Control (All / Daily / Weekly / Monthly / Half-Yearly / Yearly) */}
        <div className="relative w-full overflow-hidden rounded-xl border border-[#E6DEFF] bg-white shadow-2xs sm:w-auto">
          <div
            ref={timeframeScrollRef}
            onScroll={updateScrollCue}
            style={{
              maskImage:
                canScrollLeft && canScrollRight
                  ? 'linear-gradient(to right, transparent 0px, black 32px, black calc(100% - 32px), transparent 100%)'
                  : canScrollRight
                  ? 'linear-gradient(to right, black 0px, black calc(100% - 36px), transparent 100%)'
                  : canScrollLeft
                  ? 'linear-gradient(to right, transparent 0px, black 36px, black 100%)'
                  : undefined,
              WebkitMaskImage:
                canScrollLeft && canScrollRight
                  ? 'linear-gradient(to right, transparent 0px, black 32px, black calc(100% - 32px), transparent 100%)'
                  : canScrollRight
                  ? 'linear-gradient(to right, black 0px, black calc(100% - 36px), transparent 100%)'
                  : canScrollLeft
                  ? 'linear-gradient(to right, transparent 0px, black 36px, black 100%)'
                  : undefined,
            }}
            className="kw-no-scrollbar flex w-full flex-nowrap items-center gap-1 overflow-x-auto p-1 touch-pan-x sm:w-auto sm:gap-1.5"
          >
            {TIMEFRAME_OPTIONS.map((tf) => {
              const isSelected = accountsTimeframe === tf.id;
              return (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setAccountsTimeframe(tf.id)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 font-['Open_Sans'] text-xs font-semibold transition whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#5628D9] text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-[#F4F0FF] hover:text-[#5628D9]'
                  }`}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Unified Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                Total Assets ({activeTimeframeMeta.shortLabel})
              </p>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-900">
                {formatMoney(totalAssets, currency)}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F4F0FF] text-[#5628D9]">
              <HugeiconsIcon icon={ChartIncreaseIcon} size={19} strokeWidth={2} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500">
            Includes {formatMoney(portfolioProfit, currency)} from{' '}
            <span className="font-semibold text-[#35168A]">{activePortfolio.name}</span>
          </p>
        </div>

        <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                Total Liabilities ({activeTimeframeMeta.shortLabel})
              </p>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-900">
                {formatMoney(totalLiabilities, currency)}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <HugeiconsIcon icon={ChartDecreaseIcon} size={19} strokeWidth={2} />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500">
            Includes {formatMoney(portfolioLoss, currency)} from{' '}
            <span className="font-semibold text-[#35168A]">{activePortfolio.name}</span>
          </p>
        </div>

        <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                Net Balance ({activeTimeframeMeta.shortLabel})
              </p>
              <p
                className={`mt-1.5 text-xl font-bold tabular-nums ${
                  netCashFlow >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {formatMoney(netCashFlow, currency)}
              </p>
            </div>
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                netCashFlow >= 0
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              <HugeiconsIcon
                icon={netCashFlow >= 0 ? ArrowUpRight01Icon : ArrowDownRight01Icon}
                size={19}
                strokeWidth={2}
              />
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500">
            Assets minus Liabilities for {activeTimeframeMeta.label}
          </p>
        </div>
      </div>

      {/* Sub-Tabs Bar: Assets | Liabilities */}
      <div className="overflow-hidden rounded-xl border border-[#E6DEFF] bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DEFF] bg-[#F8F6FF] px-4 py-2.5">
          <div
            role="tablist"
            aria-label="Accounts sections"
            className="relative grid w-full grid-cols-2 rounded-xl border border-[#E6DEFF] bg-[#EFEAFF] p-1 sm:w-auto"
          >
            {/* Sliding active pill */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-[#5628D9] shadow-2xs transition-transform duration-250 ease-out ${
                subTab === 'liabilities' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'assets'}
              onClick={() => setSubTab('assets')}
              className={`relative z-10 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-1.5 font-['Open_Sans'] text-xs font-semibold transition-colors duration-200 ${
                subTab === 'assets'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-[#35168A]'
              }`}
            >
              <HugeiconsIcon icon={MoneyBag02Icon} size={15} strokeWidth={2} />
              <span>Assets</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums transition-colors duration-200 ${
                  subTab === 'assets'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#E6DEFF] text-[#35168A]'
                }`}
              >
                {assets.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'liabilities'}
              onClick={() => setSubTab('liabilities')}
              className={`relative z-10 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-1.5 font-['Open_Sans'] text-xs font-semibold transition-colors duration-200 ${
                subTab === 'liabilities'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-[#35168A]'
              }`}
            >
              <HugeiconsIcon icon={Invoice01Icon} size={15} strokeWidth={2} />
              <span>Liabilities</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums transition-colors duration-200 ${
                  subTab === 'liabilities'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#E6DEFF] text-[#35168A]'
                }`}
              >
                {liabilities.length}
              </span>
            </button>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={handleOpenAddPanel}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#5628D9] px-3 py-2 font-['Open_Sans'] text-xs font-semibold text-white shadow-2xs transition hover:bg-[#461EB8] sm:w-auto sm:py-1.5"
            >
              <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.1} />
              <span>{subTab === 'assets' ? 'Add Asset' : 'Add Liability'}</span>
            </button>
          </div>
        </div>

        {/* Sub-Tab Content: ASSETS */}
        {subTab === 'assets' && (
          <div className="divide-y divide-[#E6DEFF]/70">
            {/* Directly Connected Portfolio Profit Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-[#F4F0FF]/55 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5628D9] text-white shadow-2xs">
                  <HugeiconsIcon icon={Briefcase01Icon} size={19} strokeWidth={2} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-['IBM_Plex_Sans'] text-sm font-bold text-slate-900">
                      Investment Profits ({activePortfolio.name})
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Live Net Profit synced directly from {totals.activeTradesCount} active trade
                    {totals.activeTradesCount === 1 ? '' : 's'} (ROI:{' '}
                    {totals.roiPercent >= 0 ? '+' : ''}
                    {totals.roiPercent.toFixed(2)}%)
                  </p>
                </div>
              </div>

              <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E6DEFF] bg-white/90 px-3.5 py-2.5 sm:w-auto sm:min-w-[230px]">
                <span className="text-xs font-medium text-slate-600">
                  Live portfolio return :
                </span>
                <span className="text-sm font-bold tabular-nums text-emerald-700 sm:text-base">
                  {formatMoney(portfolioProfit, currency)}
                </span>
              </div>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="divide-y divide-slate-100 md:hidden">
              {assets.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">
                  No income sources added yet. Click &ldquo;Add Asset&rdquo; to schedule one.
                </div>
              ) : (
                assets.map((item) => {
                  const iconObj = getAccountIcon(item.icon);
                  const converted = convertTimeframeAmount(
                    item.amount,
                    item.frequency,
                    accountsTimeframe
                  );
                  const totalCredited = item.amount * item.occurrencesCount;
                  return (
                    <div key={item.id} className="flex items-start justify-between gap-3 px-4 py-3.5">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F4F0FF] text-[#5628D9]">
                          <HugeiconsIcon icon={iconObj} size={15} strokeWidth={2} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900">
                            {item.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {formatScheduleSummary(item.frequency, item.schedule)} · Base {formatMoney(item.amount, currency)}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                            Credited {item.occurrencesCount}× ({formatMoney(totalCredited, currency)})
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <div className="text-right">
                          <div className="text-xs font-bold tabular-nums text-emerald-700">
                            {formatMoney(converted, currency)}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            /{activeTimeframeMeta.shortLabel}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => handleOpenInfoPanel('asset', item)}
                            title="View edit history & details"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                          >
                            <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.9} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditPanel('asset', item)}
                            title="Edit asset"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                          >
                            <HugeiconsIcon icon={Edit02Icon} size={14} strokeWidth={1.8} />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirm({
                                title: `Remove "${item.name}"?`,
                                description: 'This removes the income source from Assets.',
                                confirmLabel: 'Remove',
                                tone: 'danger',
                              });
                              if (ok) {
                                deleteAsset(item.id);
                                toast.info({ title: `"${item.name}" Removed`, description: 'Income source removed from Assets.' });
                              }
                            }}
                            title="Remove income source"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.8} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Income Sources Table (md+) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F6FF] font-['Open_Sans'] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr className="border-b border-[#E6DEFF]">
                    <th className="px-5 py-2.5">Income Source</th>
                    <th className="px-4 py-2.5">Schedule</th>
                    <th className="px-4 py-2.5 text-right">Credited</th>
                    <th className="px-4 py-2.5 text-right">Base Amount</th>
                    <th className="px-4 py-2.5 text-right">
                      {activeTimeframeMeta.label} Equivalent
                    </th>
                    <th className="w-28 px-4 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-xs text-slate-400">
                        No income sources added yet. Click &ldquo;Add Asset&rdquo; to schedule one.
                      </td>
                    </tr>
                  ) : (
                    assets.map((item) => {
                      const iconObj = getAccountIcon(item.icon);
                      const converted = convertTimeframeAmount(
                        item.amount,
                        item.frequency,
                        accountsTimeframe
                      );
                      const totalCredited = item.amount * item.occurrencesCount;

                      return (
                        <tr key={item.id} className="transition hover:bg-[#F8F6FF]/60">
                          <td className="px-5 py-3 font-semibold text-slate-900">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F4F0FF] text-[#5628D9]">
                                <HugeiconsIcon icon={iconObj} size={15} strokeWidth={2} />
                              </div>
                              <span>{item.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {formatScheduleSummary(item.frequency, item.schedule)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                            {item.occurrencesCount}× ({formatMoney(totalCredited, currency)})
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-800">
                            {formatMoney(item.amount, currency)}
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums text-emerald-700">
                            {formatMoney(converted, currency)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="inline-flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenInfoPanel('asset', item)}
                                title="View edit history & details"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                              >
                                <HugeiconsIcon icon={InformationCircleIcon} size={15} strokeWidth={1.9} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditPanel('asset', item)}
                                title="Edit asset"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                              >
                                <HugeiconsIcon icon={Edit02Icon} size={15} strokeWidth={1.8} />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: `Remove "${item.name}"?`,
                                    description: 'This removes the income source from Assets.',
                                    confirmLabel: 'Remove',
                                    tone: 'danger',
                                  });
                                  if (ok) {
                                    deleteAsset(item.id);
                                    toast.info({ title: `"${item.name}" Removed`, description: 'Income source removed from Assets.' });
                                  }
                                }}
                                title="Remove income source"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.8} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Sub-Tab Content: LIABILITIES */}
        {subTab === 'liabilities' && (
          <div className="divide-y divide-[#E6DEFF]/70">
            {/* Directly Connected Portfolio Losses Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-rose-50/45 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-2xs">
                  <HugeiconsIcon icon={Briefcase01Icon} size={19} strokeWidth={2} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-['IBM_Plex_Sans'] text-sm font-bold text-slate-900">
                      Investment Losses ({activePortfolio.name})
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Live Net Loss synced directly from {totals.activeTradesCount} active trade
                    {totals.activeTradesCount === 1 ? '' : 's'} (ROI:{' '}
                    {totals.roiPercent >= 0 ? '+' : ''}
                    {totals.roiPercent.toFixed(2)}%)
                  </p>
                </div>
              </div>

              <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-rose-200/80 bg-white/90 px-3.5 py-2.5 sm:w-auto sm:min-w-[230px]">
                <span className="text-xs font-medium text-slate-600">
                  Live portfolio loss :
                </span>
                <span className="text-sm font-bold tabular-nums text-rose-600 sm:text-base">
                  {formatMoney(portfolioLoss, currency)}
                </span>
              </div>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="divide-y divide-slate-100 md:hidden">
              {liabilities.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">
                  No expenses or liabilities added yet. Click &ldquo;Add Liability&rdquo; to schedule one.
                </div>
              ) : (
                liabilities.map((item) => {
                  const iconObj = getAccountIcon(item.icon);
                  const converted = convertTimeframeAmount(
                    item.amount,
                    item.frequency,
                    accountsTimeframe
                  );
                  const totalDebited = item.amount * item.occurrencesCount;
                  return (
                    <div key={item.id} className="flex items-start justify-between gap-3 px-4 py-3.5">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                          <HugeiconsIcon icon={iconObj} size={15} strokeWidth={2} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900">
                            {item.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {formatScheduleSummary(item.frequency, item.schedule)} · Base {formatMoney(item.amount, currency)}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                            Debited {item.occurrencesCount}× ({formatMoney(totalDebited, currency)})
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <div className="text-right">
                          <div className="text-xs font-bold tabular-nums text-rose-600">
                            {formatMoney(converted, currency)}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            /{activeTimeframeMeta.shortLabel}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => handleOpenInfoPanel('liability', item)}
                            title="View edit history & details"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                          >
                            <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.9} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditPanel('liability', item)}
                            title="Edit liability"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                          >
                            <HugeiconsIcon icon={Edit02Icon} size={14} strokeWidth={1.8} />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirm({
                                title: `Remove "${item.name}"?`,
                                description: 'This removes the expense from Liabilities.',
                                confirmLabel: 'Remove',
                                tone: 'danger',
                              });
                              if (ok) {
                                deleteLiability(item.id);
                                toast.info({ title: `"${item.name}" Removed`, description: 'Expense removed from Liabilities.' });
                              }
                            }}
                            title="Remove liability"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.8} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F6FF] font-['Open_Sans'] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr className="border-b border-[#E6DEFF]">
                    <th className="px-5 py-2.5">Expense / Liability</th>
                    <th className="px-4 py-2.5">Schedule</th>
                    <th className="px-4 py-2.5 text-right">Debited</th>
                    <th className="px-4 py-2.5 text-right">Base Amount</th>
                    <th className="px-4 py-2.5 text-right">
                      {activeTimeframeMeta.label} Equivalent
                    </th>
                    <th className="w-28 px-4 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {liabilities.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-xs text-slate-400">
                        No expenses or liabilities added yet. Click &ldquo;Add Liability&rdquo; to schedule one.
                      </td>
                    </tr>
                  ) : (
                    liabilities.map((item) => {
                      const iconObj = getAccountIcon(item.icon);
                      const converted = convertTimeframeAmount(
                        item.amount,
                        item.frequency,
                        accountsTimeframe
                      );
                      const totalDebited = item.amount * item.occurrencesCount;

                      return (
                        <tr key={item.id} className="transition hover:bg-[#F8F6FF]/60">
                          <td className="px-5 py-3 font-semibold text-slate-900">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                                <HugeiconsIcon icon={iconObj} size={15} strokeWidth={2} />
                              </div>
                              <span>{item.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {formatScheduleSummary(item.frequency, item.schedule)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                            {item.occurrencesCount}× ({formatMoney(totalDebited, currency)})
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-800">
                            {formatMoney(item.amount, currency)}
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums text-rose-600">
                            {formatMoney(converted, currency)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="inline-flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenInfoPanel('liability', item)}
                                title="View edit history & details"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                              >
                                <HugeiconsIcon icon={InformationCircleIcon} size={15} strokeWidth={1.9} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditPanel('liability', item)}
                                title="Edit liability"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                              >
                                <HugeiconsIcon icon={Edit02Icon} size={15} strokeWidth={1.8} />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: `Remove "${item.name}"?`,
                                    description: 'This removes the expense from Liabilities.',
                                    confirmLabel: 'Remove',
                                    tone: 'danger',
                                  });
                                  if (ok) {
                                    deleteLiability(item.id);
                                    toast.info({ title: `"${item.name}" Removed`, description: 'Expense removed from Liabilities.' });
                                  }
                                }}
                                title="Remove liability"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.8} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
