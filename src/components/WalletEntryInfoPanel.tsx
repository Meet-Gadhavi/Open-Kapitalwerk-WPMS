import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Clock01Icon,
  Edit02Icon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { formatMoney } from '../utils/calculations';
import type { EntryEditLog } from '../types/pms';

interface WalletEntryInfoPanelProps {
  title: string;
  subtitle: string;
  kind: 'credit' | 'debit';
  amount: number;
  timestamp: string;
  icon: typeof Wallet01Icon;
  editHistory?: EntryEditLog[];
  onEdit?: () => void;
}

export const WalletEntryInfoPanel: React.FC<WalletEntryInfoPanelProps> = ({
  title,
  subtitle,
  kind,
  amount,
  timestamp,
  icon,
  editHistory = [],
  onEdit,
}) => {
  const { activePortfolio } = usePms();
  const currency = activePortfolio.currency;

  return (
    <div className="flex flex-1 flex-col justify-between p-5 font-['Source_Sans_3']">
      <div className="space-y-5">
        <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  kind === 'credit'
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'bg-rose-50 text-rose-600'
                }`}
              >
                <HugeiconsIcon icon={icon} size={20} strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <h3 className="truncate font-['IBM_Plex_Sans'] text-sm font-bold text-slate-900">
                  {title}
                </h3>
                <span className="mt-0.5 inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#35168A] ring-1 ring-[#E6DEFF]">
                  {subtitle}
                </span>
              </div>
            </div>
            <div
              className={`shrink-0 text-base font-bold tabular-nums ${
                kind === 'credit' ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {kind === 'credit' ? '+' : '-'}
              {formatMoney(amount, currency)}
            </div>
          </div>

          <div className="mt-3.5 space-y-1.5 border-t border-[#E6DEFF] pt-3 text-xs text-slate-600">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <HugeiconsIcon icon={Clock01Icon} size={13} strokeWidth={2} />
                <span>Recorded</span>
              </span>
              <span className="tabular-nums text-slate-700">
                {new Date(timestamp).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <h4 className="font-['IBM_Plex_Sans'] text-xs font-bold uppercase tracking-wider text-slate-500">
              Edit History
            </h4>
            <span className="rounded-full bg-[#F4F0FF] px-2 py-0.5 text-[10px] font-semibold text-[#5628D9] tabular-nums">
              {editHistory.length} edit{editHistory.length === 1 ? '' : 's'}
            </span>
          </div>

          {editHistory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4C6FB] bg-[#F8F6FF]/60 px-4 py-6 text-center text-xs text-slate-500">
              No edits have been made to this wallet entry yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {editHistory.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-[#E6DEFF] bg-white p-3 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#35168A]">
                    <span>Edited</span>
                    <span className="tabular-nums text-slate-400">
                      {new Date(log.editedAt).toLocaleString()}
                    </span>
                  </div>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                    {log.changes.map((line, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5628D9]" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {onEdit && (
        <div className="mt-6 border-t border-[#E6DEFF] pt-4">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 font-['Open_Sans'] text-xs font-semibold text-white shadow-2xs transition hover:bg-[#461EB8]"
          >
            <HugeiconsIcon icon={Edit02Icon} size={14} strokeWidth={2} />
            <span>Edit Entry</span>
          </button>
        </div>
      )}
    </div>
  );
};
