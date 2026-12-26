import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  MoneyReceive01Icon,
  MoneySend01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { useRightPanel } from '../context/RightPanelContext';
import { useToast } from '../context/ToastContext';
import type { WalletEntry } from '../types/pms';
import { formatMoney } from '../utils/calculations';

const QUICK_NOTES = ['Bank Transfer', 'Cash Deposit', 'Savings', 'Salary Reserve'];

interface AddWalletMoneyPanelProps {
  editingEntry?: WalletEntry;
}

export const AddWalletMoneyPanel: React.FC<AddWalletMoneyPanelProps> = ({
  editingEntry,
}) => {
  const { activePortfolio, addWalletEntry, updateWalletEntry } = usePms();
  const { closePanel } = useRightPanel();
  const toast = useToast();

  const isEditing = Boolean(editingEntry);
  const currency = activePortfolio.currency;
  const [type, setType] = useState<'deposit' | 'withdraw'>(
    editingEntry?.type ?? 'deposit'
  );
  const [amountStr, setAmountStr] = useState(
    editingEntry ? String(editingEntry.amount) : ''
  );
  const [note, setNote] = useState(editingEntry?.note ?? '');

  const parsedAmount = parseFloat(amountStr);
  const isValid = !Number.isNaN(parsedAmount) && parsedAmount > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    if (isEditing && editingEntry) {
      updateWalletEntry(editingEntry.id, {
        type,
        amount: parsedAmount,
        note,
      });
      toast.success({
        title: 'Wallet Entry Updated',
        description: `${formatMoney(parsedAmount, currency)} entry updated.`,
      });
    } else {
      addWalletEntry({
        type,
        amount: parsedAmount,
        note,
      });
      toast.success({
        title: type === 'deposit' ? 'Money Added to Wallet' : 'Wallet Withdrawal Recorded',
        description: `${formatMoney(parsedAmount, currency)} ${type === 'deposit' ? 'credited to' : 'debited from'} your Financial Wallet.`,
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
        {/* Transfer Type Toggle */}
        <div>
          <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
            Transfer Type
          </label>
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-1">
            <button
              type="button"
              onClick={() => setType('deposit')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-['Open_Sans'] text-xs font-semibold transition ${
                type === 'deposit'
                  ? 'bg-[#5628D9] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-[#35168A]'
              }`}
            >
              <HugeiconsIcon icon={MoneyReceive01Icon} size={14} strokeWidth={2} />
              <span>Add Money</span>
            </button>
            <button
              type="button"
              onClick={() => setType('withdraw')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-['Open_Sans'] text-xs font-semibold transition ${
                type === 'withdraw'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-rose-600'
              }`}
            >
              <HugeiconsIcon icon={MoneySend01Icon} size={14} strokeWidth={2} />
              <span>Withdraw</span>
            </button>
          </div>
        </div>

        {/* Amount */}
        <div>
          <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
            Amount ({currency})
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
              autoFocus
              className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] py-2.5 pl-7 pr-3 text-base font-bold tabular-nums text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/15"
            />
          </div>
        </div>

        {/* Source / Note */}
        <div>
          <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
            Source / Note
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              type === 'deposit'
                ? 'e.g. Bank Transfer, Cash Deposit'
                : 'e.g. Cash Withdrawal, Transfer Out'
            }
            className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/15"
          />
          {type === 'deposit' && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_NOTES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNote(preset)}
                  className="rounded-md border border-[#E6DEFF] bg-[#F8F6FF] px-2 py-1 text-[11px] font-medium text-[#35168A] transition hover:border-[#5628D9] hover:bg-[#F4F0FF]"
                >
                  {preset}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Submit */}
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
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-['Open_Sans'] text-xs font-semibold text-white shadow-2xs transition disabled:cursor-not-allowed disabled:opacity-50 ${
            type === 'deposit'
              ? 'bg-[#5628D9] hover:bg-[#461EB8]'
              : 'bg-rose-600 hover:bg-rose-700'
          }`}
        >
          <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.2} />
          <span>
            {isEditing
              ? 'Save Wallet Changes'
              : type === 'deposit'
                ? 'Add to Wallet'
                : 'Withdraw from Wallet'}
          </span>
        </button>
      </div>
    </form>
  );
};
