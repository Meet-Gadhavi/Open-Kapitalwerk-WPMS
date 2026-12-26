import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, BankIcon, Briefcase01Icon } from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { useRightPanel } from '../context/RightPanelContext';
import { useToast } from '../context/ToastContext';
import type { PortfolioWithdrawal } from '../types/pms';
import { formatMoney } from '../utils/calculations';

interface WithdrawPortfolioWalletPanelProps {
  editingWithdrawal?: PortfolioWithdrawal;
}

export const WithdrawPortfolioWalletPanel: React.FC<WithdrawPortfolioWalletPanelProps> = ({
  editingWithdrawal,
}) => {
  const {
    activePortfolio,
    walletSummary,
    withdrawFromPortfolioWallet,
    updatePortfolioWithdrawal,
    setActiveTab,
  } = usePms();
  const { closePanel } = useRightPanel();
  const toast = useToast();

  const isEditing = Boolean(editingWithdrawal);
  const currency = activePortfolio.currency;
  const maxBalance =
    walletSummary.portfolioWalletBalance +
    (editingWithdrawal ? editingWithdrawal.amount : 0);

  const [amountStr, setAmountStr] = useState(
    editingWithdrawal
      ? String(editingWithdrawal.amount)
      : maxBalance > 0
        ? maxBalance.toFixed(2)
        : ''
  );
  const [note, setNote] = useState(
    editingWithdrawal?.note ?? 'Portfolio Profit Withdrawal'
  );

  const parsedAmount = parseFloat(amountStr);
  const isValid =
    !Number.isNaN(parsedAmount) &&
    parsedAmount > 0 &&
    parsedAmount <= maxBalance + 0.001;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    if (isEditing && editingWithdrawal) {
      updatePortfolioWithdrawal(editingWithdrawal.id, {
        amount: parsedAmount,
        note,
      });
      toast.success({
        title: 'Withdrawal Updated',
        description: `${formatMoney(parsedAmount, currency)} withdrawal updated.`,
      });
    } else {
      withdrawFromPortfolioWallet(parsedAmount, note);
      toast.success({
        title: 'Withdrawn to Financial Wallet',
        description: `${formatMoney(parsedAmount, currency)} recorded in Financial Wallet & Assets.`,
        action: {
          label: 'View Accounts',
          icon: BankIcon,
          onClick: () => setActiveTab('accounts'),
        },
      });
    }
    closePanel();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-1 flex-col justify-between p-5 font-['Source_Sans_3']"
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between rounded-xl border border-[#E6DEFF] bg-[#F4F0FF]/70 px-3.5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-['Open_Sans'] font-semibold text-[#35168A]">
            <HugeiconsIcon icon={Briefcase01Icon} size={14} strokeWidth={2} />
            <span>Portfolio Wallet Available</span>
          </span>
          <span className="font-mono-num font-bold text-[#5628D9]">
            {formatMoney(maxBalance, currency)}
          </span>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="font-['Open_Sans'] text-xs font-semibold text-slate-700">
              Withdraw Amount ({currency})
            </label>
            {maxBalance > 0 && (
              <button
                type="button"
                onClick={() => setAmountStr(maxBalance.toFixed(2))}
                className="text-[11px] font-semibold text-[#5628D9] hover:underline"
              >
                Max
              </button>
            )}
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-slate-400">
              {currency}
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={maxBalance}
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="0.00"
              required
              autoFocus
              className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] py-2.5 pl-7 pr-3 text-base font-bold tabular-nums text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/15"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
            Income Label (in Accounts → Assets)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Portfolio Profit Withdrawal"
            className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/15"
          />
          <p className="mt-1.5 text-[11px] text-slate-500">
            Withdrawing from Portfolio Wallet records this amount as income in{' '}
            <strong>Accounts → Assets</strong> and credits it to your{' '}
            <strong>Financial Wallet</strong>.
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 border-t border-[#E6DEFF] pt-4">
        <button
          type="button"
          onClick={closePanel}
          className="rounded-lg border border-[#E6DEFF] bg-white px-3.5 py-2 font-['Open_Sans'] text-xs font-semibold text-slate-600 transition hover:bg-[#F4F0FF]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!isValid}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 font-['Open_Sans'] text-xs font-semibold text-white shadow-2xs transition hover:bg-[#461EB8] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>
            {isEditing ? 'Save Withdrawal Changes' : 'Withdraw to Financial Wallet'}
          </span>
          <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2.2} />
        </button>
      </div>
    </form>
  );
};
