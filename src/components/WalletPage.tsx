import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  ArrowLeftRightIcon,
  Briefcase01Icon,
  ChartDecreaseIcon,
  ChartIncreaseIcon,
  Delete02Icon,
  Edit02Icon,
  InformationCircleIcon,
  MoneyAdd01Icon,
  MoneyReceive01Icon,
  MoneySend01Icon,
  ViewIcon,
  ViewOffIcon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { useRightPanel } from '../context/RightPanelContext';
import { useDialog } from '../context/DialogContext';
import { useToast } from '../context/ToastContext';
import { getAccountIcon } from '../utils/accountIcons';
import { formatMoney } from '../utils/calculations';
import { computePortfolioRows } from '../utils/calculations';
import type {
  EntryEditLog,
  PortfolioTransfer,
  PortfolioWithdrawal,
  WalletEntry,
} from '../types/pms';
import { AddWalletMoneyPanel } from './AddWalletMoneyPanel';
import { TransferToPortfolioWalletPanel } from './TransferToPortfolioWalletPanel';
import { WithdrawPortfolioWalletPanel } from './WithdrawPortfolioWalletPanel';
import { WalletEntryInfoPanel } from './WalletEntryInfoPanel';

type WalletSubTab = 'financial' | 'portfolio';

interface LedgerItem {
  id: string;
  kind: 'credit' | 'debit';
  title: string;
  subtitle: string;
  amount: number;
  timestamp: string;
  icon: typeof Wallet01Icon;
  editHistory?: EntryEditLog[];
  walletEntry?: WalletEntry;
  transferEntry?: PortfolioTransfer;
  withdrawalEntry?: PortfolioWithdrawal;
}

export const WalletPage: React.FC = () => {
  const {
    activePortfolio,
    portfolios,
    walletEntries,
    portfolioTransfers,
    portfolioWithdrawals,
    walletSummary,
    deleteWalletEntry,
    deletePortfolioTransfer,
    deletePortfolioWithdrawal,
    transactions,
  } = usePms();
  const { togglePanel } = useRightPanel();
  const { confirm } = useDialog();
  const toast = useToast();

  const [subTab, setSubTab] = useState<WalletSubTab>('financial');
  const [showAmount, setShowAmount] = useState(true);
  const [bgLoaded, setBgLoaded] = useState(false);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (bgImgRef.current?.complete) {
      const id = requestAnimationFrame(() => setBgLoaded(true));
      return () => cancelAnimationFrame(id);
    }
  }, []);
  const currency = activePortfolio.currency;

  const handleOpenAddMoney = () => {
    togglePanel({
      id: 'add-wallet-money',
      title: 'Transfer to Financial Wallet',
      content: <AddWalletMoneyPanel />,
    });
  };

  const handleOpenTransferToPortfolio = () => {
    togglePanel({
      id: 'transfer-to-portfolio-wallet',
      title: 'Financial Wallet → Portfolio Wallet',
      content: <TransferToPortfolioWalletPanel />,
    });
  };

  const handleOpenWithdrawPortfolio = () => {
    togglePanel({
      id: 'withdraw-portfolio-wallet',
      title: 'Withdraw Portfolio Wallet',
      content: <WithdrawPortfolioWalletPanel />,
    });
  };

  const handleOpenEditItem = (item: LedgerItem) => {
    if (item.walletEntry) {
      togglePanel({
        id: `edit-wallet-${item.walletEntry.id}`,
        title: `Edit Wallet Entry: ${item.walletEntry.note}`,
        content: <AddWalletMoneyPanel editingEntry={item.walletEntry} />,
      });
      return;
    }
    if (item.transferEntry) {
      togglePanel({
        id: `edit-transfer-${item.transferEntry.id}`,
        title: `Edit Transfer: ${item.transferEntry.note}`,
        content: <TransferToPortfolioWalletPanel editingTransfer={item.transferEntry} />,
      });
      return;
    }
    if (item.withdrawalEntry) {
      togglePanel({
        id: `edit-withdrawal-${item.withdrawalEntry.id}`,
        title: `Edit Withdrawal: ${item.withdrawalEntry.note}`,
        content: <WithdrawPortfolioWalletPanel editingWithdrawal={item.withdrawalEntry} />,
      });
    }
  };

  const handleOpenInfoItem = (item: LedgerItem) => {
    const canEdit = Boolean(item.walletEntry || item.transferEntry || item.withdrawalEntry);
    togglePanel({
      id: `info-wallet-${item.id}`,
      title: `${item.title} · Details & Edits`,
      content: (
        <WalletEntryInfoPanel
          title={item.title}
          subtitle={item.subtitle}
          kind={item.kind}
          amount={item.amount}
          timestamp={item.timestamp}
          icon={item.icon}
          editHistory={item.editHistory}
          onEdit={canEdit ? () => handleOpenEditItem(item) : undefined}
        />
      ),
    });
  };

  const handleDeleteItem = async (item: LedgerItem) => {
    const ok = await confirm({
      title: 'Remove Wallet Entry?',
      description: `This removes "${item.title}" from your wallet ledger and recalculates your balance.`,
      confirmLabel: 'Remove Entry',
      tone: 'danger',
    });
    if (!ok) return;

    if (item.walletEntry) {
      deleteWalletEntry(item.walletEntry.id);
    } else if (item.transferEntry) {
      deletePortfolioTransfer(item.transferEntry.id);
    } else if (item.withdrawalEntry) {
      deletePortfolioWithdrawal(item.withdrawalEntry.id);
    }
    toast.info({
      title: 'Wallet Entry Removed',
      description: `"${item.title}" removed from ledger.`,
    });
  };

  const financialFeed = useMemo<LedgerItem[]>(() => {
    const items: LedgerItem[] = [
      ...walletEntries.map((w) => ({
        id: w.id,
        kind: (w.type === 'deposit' ? 'credit' : 'debit') as 'credit' | 'debit',
        title: w.note,
        subtitle: w.type === 'deposit' ? 'Wallet Deposit' : 'Wallet Withdrawal',
        amount: w.amount,
        timestamp: w.timestamp,
        icon: w.type === 'deposit' ? MoneyReceive01Icon : MoneySend01Icon,
        editHistory: w.editHistory,
        walletEntry: w,
      })),
      ...portfolioTransfers.map((pt) => ({
        id: pt.id,
        kind: 'debit' as const,
        title: pt.note,
        subtitle: 'Transferred to Portfolio Wallet',
        amount: pt.amount,
        timestamp: pt.timestamp,
        icon: ArrowLeftRightIcon,
        editHistory: pt.editHistory,
        transferEntry: pt,
      })),
      ...transactions.map((tx) => ({
        id: tx.id,
        kind: tx.kind,
        title: tx.name,
        subtitle:
          tx.kind === 'credit'
            ? 'Asset Credit (Accounts)'
            : 'Liability Debit (Accounts)',
        amount: tx.amount,
        timestamp: tx.timestamp,
        icon: getAccountIcon(tx.icon),
      })),
    ];

    return items.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [walletEntries, portfolioTransfers, transactions]);

  const portfolioFeed = useMemo<LedgerItem[]>(() => {
    const items: LedgerItem[] = [
      ...portfolioTransfers.map((pt) => ({
        id: pt.id,
        kind: 'credit' as const,
        title: pt.note,
        subtitle: 'Received from Financial Wallet',
        amount: pt.amount,
        timestamp: pt.timestamp,
        icon: MoneyReceive01Icon,
        editHistory: pt.editHistory,
        transferEntry: pt,
      })),
      ...portfolioWithdrawals.map((pw) => ({
        id: pw.id,
        kind: 'debit' as const,
        title: pw.note,
        subtitle: 'Withdrawn to Financial Wallet & Assets',
        amount: pw.amount,
        timestamp: pw.timestamp,
        icon: MoneySend01Icon,
        editHistory: pw.editHistory,
        withdrawalEntry: pw,
      })),
    ];

    for (const p of portfolios) {
      const rows = computePortfolioRows(p.rows, p.params);
      for (const r of rows) {
        if (r.assignedFromWallet && r.buyingValue > 0) {
          items.push({
            id: `trade_alloc_${p.id}_${r.id}`,
            kind: 'debit',
            title: `${r.ticker || `Trade #${r.rowNumber}`} (${p.name})`,
            subtitle:
              r.status === 'sold'
                ? 'Trade Budget Assigned'
                : 'Assigned to Open Trade',
            amount: r.buyingValue,
            timestamp: p.updatedAt,
            icon: Briefcase01Icon,
          });
        }
        if (r.status === 'sold' && r.sellAmountValue > 0) {
          const creditAmt = r.assignedFromWallet
            ? r.netProfitableAmount
            : r.netProfit;
          if (creditAmt !== 0) {
            items.push({
              id: `trade_sold_${p.id}_${r.id}`,
              kind: creditAmt >= 0 ? 'credit' : 'debit',
              title: `${r.ticker || `Trade #${r.rowNumber}`} Sold`,
              subtitle: r.assignedFromWallet
                ? 'Sold Proceeds & Profit'
                : 'Net Trade Profit',
              amount: Math.abs(creditAmt),
              timestamp: p.updatedAt,
              icon: ChartIncreaseIcon,
            });
          }
        }
      }
    }

    return items.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [portfolioTransfers, portfolioWithdrawals, portfolios]);

  const activeBalance =
    subTab === 'financial'
      ? walletSummary.availableBalance
      : walletSummary.portfolioWalletBalance;

  const maskedDots = '•'.repeat(
    Math.max(5, formatMoney(activeBalance, currency).length)
  );

  return (
    <div className="space-y-5 font-['Source_Sans_3']">
      {/* Header + Sub-Tabs Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-['IBM_Plex_Sans'] text-xl font-bold tracking-tight text-slate-900">
            Wallet
          </h1>
          <p className="text-xs text-slate-500">
            Manage your Financial Wallet cash pool and your dedicated Portfolio Wallet for trading.
          </p>
        </div>

        {/* Smooth Sliding Sub-Tab Pill: Financial Wallet | Portfolio Wallet */}
        <div
          role="tablist"
          aria-label="Wallet sections"
          className="relative grid w-full grid-cols-2 rounded-xl border border-[#E6DEFF] bg-[#EFEAFF] p-1 sm:w-auto"
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-[#5628D9] shadow-2xs transition-transform duration-250 ease-out ${
              subTab === 'portfolio' ? 'translate-x-full' : 'translate-x-0'
            }`}
          />

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'financial'}
            onClick={() => setSubTab('financial')}
            className={`relative z-10 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-1.5 font-['Open_Sans'] text-xs font-semibold transition-colors duration-200 whitespace-nowrap ${
              subTab === 'financial'
                ? 'text-white'
                : 'text-slate-600 hover:text-[#35168A]'
            }`}
          >
            <HugeiconsIcon icon={Wallet01Icon} size={15} strokeWidth={2} />
            <span>Financial Wallet</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'portfolio'}
            onClick={() => setSubTab('portfolio')}
            className={`relative z-10 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-1.5 font-['Open_Sans'] text-xs font-semibold transition-colors duration-200 whitespace-nowrap ${
              subTab === 'portfolio'
                ? 'text-white'
                : 'text-slate-600 hover:text-[#35168A]'
            }`}
          >
            <HugeiconsIcon icon={Briefcase01Icon} size={15} strokeWidth={2} />
            <span>Portfolio Wallet</span>
          </button>
        </div>
      </div>

      {/* Hero Big Money Counter Card */}
      <div className="relative overflow-hidden rounded-2xl border border-[#D4C6FB] bg-[#35168A] p-4 text-white shadow-sm sm:p-6">
        <img
          ref={bgImgRef}
          src="/download.jpeg"
          alt=""
          aria-hidden="true"
          onLoad={() => setBgLoaded(true)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-out ${
            bgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-slate-950/25"
        />
        <div className="relative z-10 flex items-center justify-between gap-3 sm:gap-4">
          {/* Left: Eye Icon Toggle Button */}
          <button
            type="button"
            onClick={() => setShowAmount((prev) => !prev)}
            aria-label={showAmount ? 'Hide wallet balance' : 'Show wallet balance'}
            title={showAmount ? 'Hide amount' : 'Show amount'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur-xs transition hover:bg-white/20 sm:h-12 sm:w-12"
          >
            <HugeiconsIcon
              icon={showAmount ? ViewIcon : ViewOffIcon}
              size={20}
              strokeWidth={2}
            />
          </button>

          {/* Center: Big Money Counter */}
          <div className="min-w-0 flex-1 text-center">
            <div className="font-['Open_Sans'] text-[10px] font-semibold uppercase tracking-widest text-white/75 sm:text-xs">
              {subTab === 'financial'
                ? 'Financial Wallet Balance'
                : 'Portfolio Wallet Balance'}
            </div>
            <div className="mt-1.5 font-['IBM_Plex_Sans'] text-2xl font-bold tracking-tight tabular-nums sm:text-4xl">
              {showAmount ? (
                formatMoney(activeBalance, currency)
              ) : (
                <span className="tracking-widest">{maskedDots}</span>
              )}
            </div>
            <div className="mt-1 text-[10.5px] text-white/70 sm:text-[11px]">
              {showAmount
                ? subTab === 'financial'
                  ? 'Synced with Deposits, Accounts Assets & Liabilities'
                  : 'Available capital for buying stocks & realized trade profits'
                : 'Amount hidden · Tap eye to reveal or + to add'}
            </div>
          </div>

          {/* Right: + Button */}
          <button
            type="button"
            onClick={
              subTab === 'financial'
                ? handleOpenAddMoney
                : handleOpenTransferToPortfolio
            }
            aria-label={
              subTab === 'financial'
                ? 'Add money to Financial Wallet'
                : 'Transfer from Financial Wallet to Portfolio Wallet'
            }
            title={
              subTab === 'financial'
                ? 'Add / Withdraw money'
                : 'Transfer from Financial Wallet'
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#5628D9] shadow-md transition hover:scale-105 hover:bg-[#F4F0FF] sm:h-12 sm:w-12"
          >
            <HugeiconsIcon icon={Add01Icon} size={20} strokeWidth={2.4} />
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: FINANCIAL WALLET */}
      {subTab === 'financial' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                    Added Funds
                  </p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-900">
                    {showAmount ? formatMoney(walletSummary.manualNet, currency) : '••••'}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F4F0FF] text-[#5628D9]">
                  <HugeiconsIcon icon={MoneyAdd01Icon} size={19} strokeWidth={2} />
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-500">
                In: {showAmount ? formatMoney(walletSummary.manualDeposits, currency) : '••••'} · Out:{' '}
                {showAmount ? formatMoney(walletSummary.manualWithdrawals, currency) : '••••'}
              </p>
            </div>

            <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                    Assets Credited
                  </p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums text-emerald-700">
                    {showAmount ? `+${formatMoney(walletSummary.assetsCredited, currency)}` : '••••'}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <HugeiconsIcon icon={ChartIncreaseIcon} size={19} strokeWidth={2} />
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-500">
                Income &amp; Portfolio profit withdrawals
              </p>
            </div>

            <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                    Liabilities Paid
                  </p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums text-rose-600">
                    {showAmount ? `-${formatMoney(walletSummary.liabilitiesDebited, currency)}` : '••••'}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <HugeiconsIcon icon={ChartDecreaseIcon} size={19} strokeWidth={2} />
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-500">
                Directly deducted from Financial Wallet
              </p>
            </div>

            <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                    Sent to Portfolio Wallet
                  </p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums text-[#35168A]">
                    {showAmount
                      ? formatMoney(walletSummary.portfolioTransfersIn, currency)
                      : '••••'}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <HugeiconsIcon icon={ArrowLeftRightIcon} size={19} strokeWidth={2} />
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-500">
                Capital funded for stock trading
              </p>
            </div>
          </div>

          {/* Financial Wallet Activity Ledger */}
          <div className="overflow-hidden rounded-xl border border-[#E6DEFF] bg-white shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#E6DEFF] bg-[#F8F6FF] px-5 py-3">
              <div className="flex items-center gap-2 font-['IBM_Plex_Sans'] text-sm font-bold text-slate-900">
                <HugeiconsIcon icon={Wallet01Icon} size={16} strokeWidth={2} className="text-[#5628D9]" />
                <span>Financial Wallet Ledger</span>
              </div>
              <span className="text-xs text-slate-500">
                {financialFeed.length} transaction{financialFeed.length === 1 ? '' : 's'}
              </span>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="divide-y divide-slate-100 md:hidden">
              {financialFeed.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">
                  No financial wallet activity yet. Click <strong>+</strong> above to add money.
                </div>
              ) : (
                financialFeed.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          item.kind === 'credit'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        <HugeiconsIcon icon={item.icon} size={16} strokeWidth={2} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900">
                          {item.title}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-500">
                          {item.subtitle} · {new Date(item.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          item.kind === 'credit' ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {showAmount
                          ? `${item.kind === 'credit' ? '+' : '-'}${formatMoney(item.amount, currency)}`
                          : '••••'}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleOpenInfoItem(item)}
                          title="View edit history & details"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                        >
                          <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.9} />
                        </button>
                        {(item.walletEntry || item.transferEntry || item.withdrawalEntry) && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenEditItem(item)}
                              title="Edit wallet entry"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                            >
                              <HugeiconsIcon icon={Edit02Icon} size={14} strokeWidth={1.8} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteItem(item)}
                              title="Remove wallet entry"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            >
                              <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.8} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F6FF] font-['Open_Sans'] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr className="border-b border-[#E6DEFF]">
                    <th className="px-5 py-2.5">Description</th>
                    <th className="px-4 py-2.5">Source</th>
                    <th className="px-4 py-2.5">Date &amp; Time</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="w-28 px-4 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {financialFeed.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-400">
                        No financial wallet activity yet. Click <strong>+</strong> above to add money.
                      </td>
                    </tr>
                  ) : (
                    financialFeed.map((item) => (
                      <tr key={item.id} className="transition hover:bg-[#F8F6FF]/60">
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                                item.kind === 'credit'
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-rose-50 text-rose-600'
                              }`}
                            >
                              <HugeiconsIcon icon={item.icon} size={15} strokeWidth={2} />
                            </div>
                            <span>{item.title}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{item.subtitle}</td>
                        <td className="px-4 py-3 tabular-nums text-slate-500">
                          {new Date(item.timestamp).toLocaleString()}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold tabular-nums ${
                            item.kind === 'credit' ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {showAmount
                            ? `${item.kind === 'credit' ? '+' : '-'}${formatMoney(item.amount, currency)}`
                            : '••••'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenInfoItem(item)}
                              title="View edit history & details"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                            >
                              <HugeiconsIcon icon={InformationCircleIcon} size={15} strokeWidth={1.9} />
                            </button>
                            {(item.walletEntry || item.transferEntry || item.withdrawalEntry) && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditItem(item)}
                                  title="Edit wallet entry"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                                >
                                  <HugeiconsIcon icon={Edit02Icon} size={15} strokeWidth={1.8} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteItem(item)}
                                  title="Remove wallet entry"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.8} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* SUB-TAB 2: PORTFOLIO WALLET */}
      {subTab === 'portfolio' && (
        <>
          {/* Quick Transfer & Withdraw Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6DEFF] bg-white px-4 py-3.5 shadow-2xs sm:px-5">
            <div className="text-xs text-slate-600">
              Financial Wallet available:{' '}
              <span className="font-mono-num font-bold text-[#35168A]">
                {showAmount ? formatMoney(walletSummary.availableBalance, currency) : '••••'}
              </span>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-2.5">
              <button
                type="button"
                disabled={walletSummary.availableBalance <= 0}
                onClick={handleOpenTransferToPortfolio}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#D4C6FB] bg-[#F4F0FF] px-3 py-2 font-['Open_Sans'] text-xs font-semibold text-[#35168A] transition hover:bg-[#E6DEFF] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:py-1.5"
              >
                <HugeiconsIcon icon={MoneyReceive01Icon} size={14} strokeWidth={2} />
                <span>Add from Financial Wallet</span>
              </button>
              <button
                type="button"
                disabled={walletSummary.portfolioWalletBalance <= 0}
                onClick={handleOpenWithdrawPortfolio}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#5628D9] px-3.5 py-2 font-['Open_Sans'] text-xs font-semibold text-white shadow-2xs transition hover:bg-[#461EB8] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:py-1.5"
              >
                <HugeiconsIcon icon={MoneySend01Icon} size={14} strokeWidth={2} />
                <span>Withdraw to Assets &amp; Financial Wallet</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                    Funded from Financial
                  </p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-900">
                    {showAmount
                      ? formatMoney(walletSummary.portfolioTransfersIn, currency)
                      : '••••'}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <HugeiconsIcon icon={MoneyReceive01Icon} size={19} strokeWidth={2} />
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-500">
                Total transferred into Portfolio Wallet
              </p>
            </div>

            <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                    Assigned in Open Trades
                  </p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-900">
                    {showAmount
                      ? formatMoney(walletSummary.assignedInOpenTrades, currency)
                      : '••••'}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  <HugeiconsIcon icon={Briefcase01Icon} size={19} strokeWidth={2} />
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-500">
                Returned unspent: {showAmount ? formatMoney(walletSummary.returnedFromSoldTrades, currency) : '••••'}
              </p>
            </div>

            <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                    Trading Profits Earned
                  </p>
                  <p
                    className={`mt-1.5 text-xl font-bold tabular-nums ${
                      walletSummary.portfolioTotalProfits >= 0
                        ? 'text-emerald-700'
                        : 'text-rose-600'
                    }`}
                  >
                    {showAmount
                      ? `${walletSummary.portfolioTotalProfits > 0 ? '+' : ''}${formatMoney(walletSummary.portfolioTotalProfits, currency)}`
                      : '••••'}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <HugeiconsIcon icon={ChartIncreaseIcon} size={19} strokeWidth={2} />
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-500">
                Net profit from all sold trades
              </p>
            </div>

            <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-['Open_Sans'] text-xs font-semibold text-slate-500">
                    Withdrawn to Assets
                  </p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums text-[#35168A]">
                    {showAmount
                      ? formatMoney(walletSummary.portfolioTotalWithdrawn, currency)
                      : '••••'}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F4F0FF] text-[#5628D9]">
                  <HugeiconsIcon icon={MoneySend01Icon} size={19} strokeWidth={2} />
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-slate-500">
                Credited to Accounts Assets &amp; Financial Wallet
              </p>
            </div>
          </div>

          {/* Portfolio Wallet Activity Ledger */}
          <div className="overflow-hidden rounded-xl border border-[#E6DEFF] bg-white shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#E6DEFF] bg-[#F8F6FF] px-5 py-3">
              <div className="flex items-center gap-2 font-['IBM_Plex_Sans'] text-sm font-bold text-slate-900">
                <HugeiconsIcon icon={Briefcase01Icon} size={16} strokeWidth={2} className="text-[#5628D9]" />
                <span>Portfolio Wallet Ledger</span>
              </div>
              <span className="text-xs text-slate-500">
                {portfolioFeed.length} entr{portfolioFeed.length === 1 ? 'y' : 'ies'}
              </span>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="divide-y divide-slate-100 md:hidden">
              {portfolioFeed.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-400">
                  No Portfolio Wallet activity yet. Click <strong>+</strong> or <strong>Add from Financial Wallet</strong> to fund your trading wallet.
                </div>
              ) : (
                portfolioFeed.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          item.kind === 'credit'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        <HugeiconsIcon icon={item.icon} size={16} strokeWidth={2} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900">
                          {item.title}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-500">
                          {item.subtitle} · {new Date(item.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          item.kind === 'credit' ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {showAmount
                          ? `${item.kind === 'credit' ? '+' : '-'}${formatMoney(item.amount, currency)}`
                          : '••••'}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleOpenInfoItem(item)}
                          title="View edit history & details"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                        >
                          <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.9} />
                        </button>
                        {(item.walletEntry || item.transferEntry || item.withdrawalEntry) && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenEditItem(item)}
                              title="Edit wallet entry"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                            >
                              <HugeiconsIcon icon={Edit02Icon} size={14} strokeWidth={1.8} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteItem(item)}
                              title="Remove wallet entry"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            >
                              <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.8} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F6FF] font-['Open_Sans'] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr className="border-b border-[#E6DEFF]">
                    <th className="px-5 py-2.5">Description</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Date &amp; Time</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="w-28 px-4 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {portfolioFeed.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-xs text-slate-400">
                        No Portfolio Wallet activity yet. Click <strong>+</strong> or <strong>Add from Financial Wallet</strong> to fund your trading wallet.
                      </td>
                    </tr>
                  ) : (
                    portfolioFeed.map((item) => (
                      <tr key={item.id} className="transition hover:bg-[#F8F6FF]/60">
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                                item.kind === 'credit'
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-rose-50 text-rose-600'
                              }`}
                            >
                              <HugeiconsIcon icon={item.icon} size={15} strokeWidth={2} />
                            </div>
                            <span>{item.title}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{item.subtitle}</td>
                        <td className="px-4 py-3 tabular-nums text-slate-500">
                          {new Date(item.timestamp).toLocaleString()}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold tabular-nums ${
                            item.kind === 'credit' ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {showAmount
                            ? `${item.kind === 'credit' ? '+' : '-'}${formatMoney(item.amount, currency)}`
                            : '••••'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenInfoItem(item)}
                              title="View edit history & details"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                            >
                              <HugeiconsIcon icon={InformationCircleIcon} size={15} strokeWidth={1.9} />
                            </button>
                            {(item.walletEntry || item.transferEntry || item.withdrawalEntry) && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditItem(item)}
                                  title="Edit wallet entry"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-[#F4F0FF] hover:text-[#5628D9]"
                                >
                                  <HugeiconsIcon icon={Edit02Icon} size={15} strokeWidth={1.8} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteItem(item)}
                                  title="Remove wallet entry"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.8} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
