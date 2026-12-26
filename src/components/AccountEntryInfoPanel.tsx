import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Calendar03Icon,
  Clock01Icon,
  Edit02Icon,
  Mail01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { useRightPanel } from '../context/RightPanelContext';
import type { AccountEntry } from '../types/pms';
import { getAccountIcon } from '../utils/accountIcons';
import { formatMoney } from '../utils/calculations';
import { formatScheduleSummary } from '../utils/scheduler';
import { AddAccountEntryPanel } from './AddAccountEntryPanel';

interface AccountEntryInfoPanelProps {
  mode: 'asset' | 'liability';
  entry: AccountEntry;
}

export const AccountEntryInfoPanel: React.FC<AccountEntryInfoPanelProps> = ({
  mode,
  entry,
}) => {
  const { activePortfolio } = usePms();
  const { togglePanel } = useRightPanel();
  const isAsset = mode === 'asset';
  const currency = activePortfolio.currency;
  const iconObj = getAccountIcon(entry.icon);
  const history = entry.editHistory ?? [];

  const handleEdit = () => {
    togglePanel({
      id: `edit-${mode}-${entry.id}`,
      title: isAsset ? `Edit Asset: ${entry.name}` : `Edit Liability: ${entry.name}`,
      content: <AddAccountEntryPanel mode={mode} editingEntry={entry} />,
    });
  };

  return (
    <div className="flex flex-1 flex-col justify-between p-5 font-['Source_Sans_3']">
      <div className="space-y-5">
        {/* Entry Header Summary */}
        <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  isAsset
                    ? 'bg-[#E6DEFF] text-[#5628D9]'
                    : 'bg-rose-50 text-rose-600'
                }`}
              >
                <HugeiconsIcon icon={iconObj} size={20} strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <h3 className="truncate font-['IBM_Plex_Sans'] text-sm font-bold text-slate-900">
                  {entry.name}
                </h3>
                <span
                  className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isAsset
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {isAsset ? 'Asset / Income' : 'Liability / Expense'}
                </span>
              </div>
            </div>
            <div
              className={`shrink-0 text-base font-bold tabular-nums ${
                isAsset ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {formatMoney(entry.amount, currency)}
            </div>
          </div>

          <div className="mt-3.5 space-y-1.5 border-t border-[#E6DEFF] pt-3 text-xs text-slate-600">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <HugeiconsIcon icon={Calendar03Icon} size={13} strokeWidth={2} />
                <span>Schedule</span>
              </span>
              <span className="font-semibold text-slate-800">
                {formatScheduleSummary(entry.frequency, entry.schedule)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <HugeiconsIcon icon={Mail01Icon} size={13} strokeWidth={2} />
                <span>Email &amp; Phone Alerts</span>
              </span>
              <span
                className={`font-semibold ${
                  entry.emailNotifications ? 'text-[#5628D9]' : 'text-slate-400'
                }`}
              >
                {entry.emailNotifications ? 'Enabled' : 'Off'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <HugeiconsIcon icon={Clock01Icon} size={13} strokeWidth={2} />
                <span>Created</span>
              </span>
              <span className="tabular-nums text-slate-700">
                {new Date(entry.createdAt).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Edit History List */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <h4 className="font-['IBM_Plex_Sans'] text-xs font-bold uppercase tracking-wider text-slate-500">
              Edit History
            </h4>
            <span className="rounded-full bg-[#F4F0FF] px-2 py-0.5 text-[10px] font-semibold text-[#5628D9] tabular-nums">
              {history.length} edit{history.length === 1 ? '' : 's'}
            </span>
          </div>

          {history.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4C6FB] bg-[#F8F6FF]/60 px-4 py-6 text-center text-xs text-slate-500">
              No edits have been made to this {isAsset ? 'asset' : 'liability'} yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {history.map((log) => (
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

      {/* Footer Edit Action */}
      <div className="mt-6 border-t border-[#E6DEFF] pt-4">
        <button
          type="button"
          onClick={handleEdit}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 font-['Open_Sans'] text-xs font-semibold text-white shadow-2xs transition hover:bg-[#461EB8]"
        >
          <HugeiconsIcon icon={Edit02Icon} size={14} strokeWidth={2} />
          <span>Edit {isAsset ? 'Asset' : 'Liability'}</span>
        </button>
      </div>
    </div>
  );
};
