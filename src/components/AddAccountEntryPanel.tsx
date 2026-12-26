import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  Alert02Icon,
  Calendar03Icon,
  Mail01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { useRightPanel } from '../context/RightPanelContext';
import { useToast } from '../context/ToastContext';
import type { AccountEntry, EntryFrequency, EntrySchedule } from '../types/pms';
import { ACCOUNT_ICON_OPTIONS } from '../utils/accountIcons';
import {
  SHORT_MONTH_NAMES,
  formatScheduleSummary,
} from '../utils/scheduler';
import { requestPhoneNotificationPermission } from '../utils/phoneNotifications';
import {
  CustomDayOfMonthPicker,
  CustomMonthPicker,
  CustomTimePicker,
  CustomWeekdayPicker,
} from './CustomSchedulePickers';

interface AddAccountEntryPanelProps {
  mode: 'asset' | 'liability';
  editingEntry?: AccountEntry;
}

const FREQUENCY_OPTIONS: { id: EntryFrequency; label: string }[] = [
  { id: 'once', label: 'Once' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'half-yearly', label: 'Half-Yearly' },
  { id: 'yearly', label: 'Yearly' },
];

export const AddAccountEntryPanel: React.FC<AddAccountEntryPanelProps> = ({
  mode,
  editingEntry,
}) => {
  const {
    activePortfolio,
    addAsset,
    updateAsset,
    addLiability,
    updateLiability,
    emailAlertsConfigured,
  } = usePms();
  const { closePanel } = useRightPanel();
  const toast = useToast();

  const isAsset = mode === 'asset';
  const isEditing = Boolean(editingEntry);
  const currency = activePortfolio.currency;

  const [name, setName] = useState(editingEntry?.name ?? '');
  const [icon, setIcon] = useState(editingEntry?.icon ?? (isAsset ? 'bank' : 'home'));
  const [amountStr, setAmountStr] = useState(
    editingEntry ? String(editingEntry.amount) : ''
  );
  const [frequency, setFrequency] = useState<EntryFrequency>(
    editingEntry?.frequency ?? 'monthly'
  );
  const [time, setTime] = useState(editingEntry?.schedule.time ?? '09:00');
  const [dayOfWeek, setDayOfWeek] = useState<number>(
    editingEntry?.schedule.dayOfWeek ?? 1
  );
  const [dayOfMonth, setDayOfMonth] = useState<number>(
    editingEntry?.schedule.dayOfMonth ?? 1
  );
  const [monthOfYear, setMonthOfYear] = useState<number>(
    editingEntry?.schedule.monthOfYear ?? 1
  );
  const [emailNotifications, setEmailNotifications] = useState<boolean>(
    Boolean(editingEntry?.emailNotifications)
  );

  const tzOffset = new Date().getTimezoneOffset();
  const schedule: EntrySchedule =
    frequency === 'once'
      ? { timezoneOffsetMinutes: tzOffset }
      : frequency === 'daily'
        ? { time, timezoneOffsetMinutes: tzOffset }
        : frequency === 'weekly'
          ? { dayOfWeek, time, timezoneOffsetMinutes: tzOffset }
          : frequency === 'monthly'
            ? { dayOfMonth, time, timezoneOffsetMinutes: tzOffset }
            : { monthOfYear, dayOfMonth, time, timezoneOffsetMinutes: tzOffset };

  const parsedAmount = parseFloat(amountStr);
  const isValid =
    name.trim().length > 0 &&
    !Number.isNaN(parsedAmount) &&
    parsedAmount > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    const payload = {
      name: name.trim(),
      icon,
      amount: parsedAmount,
      frequency,
      schedule,
      emailNotifications,
    };

    if (isEditing && editingEntry) {
      if (isAsset) {
        updateAsset(editingEntry.id, payload);
      } else {
        updateLiability(editingEntry.id, payload);
      }
      toast.success({
        title: isAsset ? 'Asset Updated' : 'Liability Updated',
        description: `"${payload.name}" (${currency}${parsedAmount.toFixed(2)}) changes saved.`,
      });
    } else {
      if (isAsset) {
        addAsset(payload);
      } else {
        addLiability(payload);
      }
      toast.success({
        title: isAsset ? 'Income Source Added' : 'Liability Added',
        description: `"${payload.name}" (${currency}${parsedAmount.toFixed(2)}) saved.`,
      });
    }
    closePanel();
  };

  const pairedMonthIndex = ((monthOfYear - 1 + 6) % 12);

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-1 flex-col justify-between p-5 font-['Source_Sans_3']"
    >
      <div className="space-y-5">
        {/* Name */}
        <div>
          <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
            {isAsset ? 'Asset / Income Name' : 'Liability / Expense Name'}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              isAsset
                ? 'e.g. Salary, Pocket Money, Freelance'
                : 'e.g. House Rent, Car Loan, Wi-Fi'
            }
            required
            className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/15"
          />
        </div>

        {/* Icon Picker (Hugeicons only) */}
        <div>
          <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
            Select Icon
          </label>
          <div className="grid grid-cols-6 gap-1.5 rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-2">
            {ACCOUNT_ICON_OPTIONS.map((opt) => {
              const selected = icon === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  onClick={() => setIcon(opt.id)}
                  className={`flex h-9 items-center justify-center rounded-lg border transition ${
                    selected
                      ? 'border-[#5628D9] bg-[#5628D9] text-white shadow-2xs'
                      : 'border-transparent bg-white text-slate-600 hover:border-[#D4C6FB] hover:text-[#5628D9]'
                  }`}
                >
                  <HugeiconsIcon icon={opt.icon} size={17} strokeWidth={1.9} />
                </button>
              );
            })}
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
              className="w-full rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] py-2 pl-7 pr-3 text-sm font-semibold tabular-nums text-slate-900 outline-none transition focus:border-[#5628D9] focus:bg-white focus:ring-2 focus:ring-[#5628D9]/15"
            />
          </div>
        </div>

        {/* Frequency */}
        <div>
          <label className="mb-1.5 block font-['Open_Sans'] text-xs font-semibold text-slate-700">
            Frequency
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {FREQUENCY_OPTIONS.map((opt) => {
              const active = frequency === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFrequency(opt.id)}
                  className={`rounded-lg border px-2.5 py-2 font-['Open_Sans'] text-xs font-semibold transition ${
                    active
                      ? 'border-[#5628D9] bg-[#5628D9] text-white shadow-2xs'
                      : 'border-[#E6DEFF] bg-white text-slate-600 hover:bg-[#F4F0FF] hover:text-[#5628D9]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Conditional Schedule Controls */}
        <div className="rounded-xl border border-[#E6DEFF] bg-[#F8F6FF] p-3.5 space-y-3">
          <div className="flex items-center gap-1.5 font-['Open_Sans'] text-xs font-bold text-[#35168A]">
            <HugeiconsIcon icon={Calendar03Icon} size={14} strokeWidth={2} />
            <span>
              {isAsset ? 'Credit Schedule' : 'Debit Schedule'}
            </span>
          </div>

          {frequency === 'once' && (
            <p className="text-xs leading-relaxed text-slate-600">
              {isAsset
                ? 'This amount will be credited once immediately when added.'
                : 'This amount will be debited once immediately when added.'}
            </p>
          )}

          {frequency === 'weekly' && (
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Day of Week
              </label>
              <CustomWeekdayPicker
                value={dayOfWeek}
                onChange={setDayOfWeek}
              />
            </div>
          )}

          {(frequency === 'half-yearly' || frequency === 'yearly') && (
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                {frequency === 'half-yearly'
                  ? `Start Month (repeats ${SHORT_MONTH_NAMES[monthOfYear - 1]} & ${SHORT_MONTH_NAMES[pairedMonthIndex]})`
                  : 'Month'}
              </label>
              <CustomMonthPicker
                value={monthOfYear}
                onChange={setMonthOfYear}
              />
            </div>
          )}

          {(frequency === 'monthly' ||
            frequency === 'half-yearly' ||
            frequency === 'yearly') && (
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Date of Month (1–31)
              </label>
              <CustomDayOfMonthPicker
                value={dayOfMonth}
                onChange={setDayOfMonth}
              />
            </div>
          )}

          {frequency !== 'once' && (
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Time ({isAsset ? 'Credit' : 'Debit'} at)
              </label>
              <CustomTimePicker value={time} onChange={setTime} />
            </div>
          )}

          <div className="rounded-lg border border-[#D4C6FB] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#35168A]">
            Rule: {formatScheduleSummary(frequency, schedule)}
          </div>

          {/* Email & Phone Notification Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E6DEFF] bg-white px-3 py-2.5">
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F4F0FF] text-[#5628D9]">
                <HugeiconsIcon icon={Mail01Icon} size={15} strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900">
                  Email &amp; Phone Alerts
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                  {frequency === 'once'
                    ? `Send email & phone alert after ${isAsset ? 'crediting' : 'debiting'}.`
                    : `Send email & phone alert 8h before & after each ${isAsset ? 'credit' : 'debit'}.`}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={emailNotifications}
              aria-label="Toggle email and phone notifications"
              onClick={() => {
                setEmailNotifications((prev) => {
                  const next = !prev;
                  if (next) {
                    void requestPhoneNotificationPermission();
                  }
                  return next;
                });
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                emailNotifications ? 'bg-[#5628D9]' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                  emailNotifications ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {!emailAlertsConfigured && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] leading-snug text-amber-800">
              <HugeiconsIcon
                icon={Alert02Icon}
                size={14}
                strokeWidth={2}
                className="mt-0.5 shrink-0 text-amber-600"
              />
              <span>
                <strong>No email provider configured:</strong> you will not receive email alerts
                (browser &amp; PWA phone alerts still work when permission is allowed). Add Brevo or
                Mailjet credentials during setup or in Worker secrets to enable emails.
              </span>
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
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#5628D9] px-4 py-2 font-['Open_Sans'] text-xs font-semibold text-white shadow-2xs transition hover:bg-[#461EB8] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.2} />
          <span>
            {isEditing
              ? isAsset
                ? 'Save Asset Changes'
                : 'Save Liability Changes'
              : isAsset
                ? frequency === 'once'
                  ? 'Credit Asset Once'
                  : 'Schedule Asset Credit'
                : frequency === 'once'
                  ? 'Debit Liability Once'
                  : 'Schedule Liability Debit'}
          </span>
        </button>
      </div>
    </form>
  );
};
