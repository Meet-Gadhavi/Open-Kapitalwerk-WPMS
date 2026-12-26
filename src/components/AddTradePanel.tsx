import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, Briefcase01Icon } from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { useRightPanel } from '../context/RightPanelContext';
import { useToast } from '../context/ToastContext';
import { formatMoney } from '../utils/calculations';
import { CompanyBadge } from './CompanyBadge';

interface AddTradePanelProps {
  onCreated?: (rowId: string) => void;
}

export const AddTradePanel: React.FC<AddTradePanelProps> = ({ onCreated }) => {
  const { activePortfolio, addTrade, walletSummary, setActiveTab } = usePms();
  const { closePanel } = useRightPanel();
  const toast = useToast();

  const [ticker, setTicker] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [entryPriceStr, setEntryPriceStr] = useState('');

  const currency = activePortfolio.currency;
  const availableWallet = walletSummary.portfolioWalletBalance;
  const cleanTicker = ticker.trim().toUpperCase();
  const parsedAmount = parseFloat(amountStr);
  const parsedEntryPrice = parseFloat(entryPriceStr);
  const hasAmount = !Number.isNaN(parsedAmount) && parsedAmount > 0;
  const insufficientFunds = hasAmount && parsedAmount > availableWallet + 0.0001;
  const isValid =
    cleanTicker.length > 0 &&
    hasAmount &&
    !insufficientFunds;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    const newId = addTrade({
      ticker: cleanTicker,
      amount: parsedAmount,
      entryPrice:
        !Number.isNaN(parsedEntryPrice) && parsedEntryPrice > 0
          ? parsedEntryPrice
          : undefined,
    });
    toast.success({
      title: `${cleanTicker} Trade Added`,
      description: `${formatMoney(parsedAmount, currency)} assigned from your Portfolio Wallet.`,
    });
    onCreated?.(newId);
    closePanel();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-1 flex-col justify-between p-5 font-['Source_Sans_3']"
    >
      <div className="space-y-5">
        {/* Live Company Preview */}
        <div className="flex items-center gap-3 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-3.5">
          <CompanyBadge ticker={cleanTicker} />
          <div className="min-w-0">
            <div className="font-['IBM_Plex_Sans'] text-sm font-bold text-slate-900">
              {cleanTicker || 'New Company Trade'}
            </div>
            <div className="text-xs text-slate-500">
              Initial status: <span className="font-semibold text-[#5628D9]">Bought</span>
            </div>
          </div>
        </div>

        {/* Company Ticker */}
        <div>
          <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
            Company Ticker
          </label>
          <input
            type="text"
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            placeholder="e.g. AAPL, NVDA, ANT"
            required
            autoFocus
            className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] px-3 py-2 text-sm font-semibold uppercase tracking-wide text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/15"
          />
        </div>

        {/* Portfolio Wallet Balance Info */}
        <div className="flex items-center justify-between rounded-xl border border-[#E6DEFF] bg-[#F4F0FF]/70 px-3.5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-['Open_Sans'] font-semibold text-[#35168A]">
            <HugeiconsIcon icon={Briefcase01Icon} size={14} strokeWidth={2} />
            <span>Portfolio Wallet Available</span>
          </span>
          <span className="font-mono-num font-bold text-[#5628D9]">
            {formatMoney(availableWallet, currency)}
          </span>
        </div>

        {/* Buying Value / Amount */}
        <div>
          <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
            Total Budget / Amount ({currency})
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-slate-400">
              {currency}
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="0.00"
              required
              className={`w-full rounded-lg border py-2 pl-7 pr-3 text-sm font-semibold tabular-nums text-slate-900 outline-none transition ${
                insufficientFunds
                  ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15'
                  : 'border-[#E6DEFF] bg-[#F8F6FF] focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/15'
              }`}
            />
          </div>
          {insufficientFunds && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
              <span>
                Insufficient Portfolio Wallet balance ({formatMoney(availableWallet, currency)} available). Transfer from Financial Wallet first.
              </span>
              <button
                type="button"
                onClick={() => {
                  closePanel();
                  setActiveTab('wallet');
                }}
                className="shrink-0 font-semibold underline hover:text-rose-900"
              >
                Go to Wallet
              </button>
            </div>
          )}
        </div>

        {/* Buying Price (P1 Entry Price) */}
        <div>
          <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
            Buying Price ({activePortfolio.currency}) — Step 1 Entry (P₁)
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-slate-400">
              {activePortfolio.currency}
            </span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={entryPriceStr}
              onChange={(e) => setEntryPriceStr(e.target.value)}
              placeholder="e.g. 100.00"
              className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] py-2 pl-7 pr-3 text-sm font-semibold tabular-nums text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/15"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            Auto-calculates 4-step price triggers (0%, -7%, -15%, -25%), share counts, blended avg, and break-even exit.
          </p>
        </div>
      </div>

      {/* Footer Continue Button */}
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
          <span>Continue</span>
          <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2.2} />
        </button>
      </div>
    </form>
  );
};
