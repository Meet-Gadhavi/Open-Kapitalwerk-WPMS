import React, { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowDown01Icon,
  Calendar03Icon,
  Clock01Icon,
} from '@hugeicons/core-free-icons';
import { DAY_NAMES, MONTH_NAMES, SHORT_MONTH_NAMES } from '../utils/scheduler';

function usePopoverDismiss(open: boolean, onClose: () => void) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return rootRef;
}

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CustomWeekdayPicker: React.FC<{
  value: number;
  onChange: (day: number) => void;
}> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = usePopoverDismiss(open, () => setOpen(false));

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-2.5 py-2 text-xs font-medium text-slate-900 transition outline-none ${
          open
            ? 'border-[#5628D9] ring-2 ring-[#5628D9]/20'
            : 'border-[#E6DEFF] hover:border-[#D4C6FB]'
        }`}
      >
        <span className="inline-flex items-center gap-2 truncate">
          <HugeiconsIcon
            icon={Calendar03Icon}
            size={14}
            strokeWidth={2}
            className="shrink-0 text-[#5628D9]"
          />
          <span>{DAY_NAMES[value] ?? 'Monday'}</span>
        </span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={14}
          strokeWidth={2}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#5628D9]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="kw-pop-in mt-1.5 rounded-xl border border-[#D4C6FB] bg-white p-2.5 shadow-sm shadow-[#5628D9]/10">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Select Weekday
          </div>
          <div className="grid grid-cols-7 gap-1">
            {SHORT_DAYS.map((shortLabel, idx) => {
              const active = idx === value;
              return (
                <button
                  key={shortLabel}
                  type="button"
                  onClick={() => {
                    onChange(idx);
                    setOpen(false);
                  }}
                  className={`rounded-lg py-2 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[#5628D9] text-white shadow-2xs'
                      : 'bg-[#F8F6FF] text-slate-700 hover:bg-[#E6DEFF] hover:text-[#35168A]'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const CustomMonthPicker: React.FC<{
  value: number; // 1-12
  onChange: (month: number) => void;
}> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = usePopoverDismiss(open, () => setOpen(false));

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-2.5 py-2 text-xs font-medium text-slate-900 transition outline-none ${
          open
            ? 'border-[#5628D9] ring-2 ring-[#5628D9]/20'
            : 'border-[#E6DEFF] hover:border-[#D4C6FB]'
        }`}
      >
        <span className="inline-flex items-center gap-2 truncate">
          <HugeiconsIcon
            icon={Calendar03Icon}
            size={14}
            strokeWidth={2}
            className="shrink-0 text-[#5628D9]"
          />
          <span>{MONTH_NAMES[value - 1] ?? 'January'}</span>
        </span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={14}
          strokeWidth={2}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#5628D9]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="kw-pop-in mt-1.5 rounded-xl border border-[#D4C6FB] bg-white p-2.5 shadow-sm shadow-[#5628D9]/10">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Select Month
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {SHORT_MONTH_NAMES.map((m, idx) => {
              const monthNum = idx + 1;
              const active = monthNum === value;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    onChange(monthNum);
                    setOpen(false);
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#5628D9] text-white shadow-2xs'
                      : 'bg-[#F8F6FF] text-slate-700 hover:bg-[#E6DEFF] hover:text-[#35168A]'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const CustomDayOfMonthPicker: React.FC<{
  value: number; // 1-31
  onChange: (day: number) => void;
}> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = usePopoverDismiss(open, () => setOpen(false));

  const ordinal = (d: number) => {
    if (d >= 11 && d <= 13) return `${d}th`;
    switch (d % 10) {
      case 1:
        return `${d}st`;
      case 2:
        return `${d}nd`;
      case 3:
        return `${d}rd`;
      default:
        return `${d}th`;
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-2.5 py-2 text-xs font-medium tabular-nums text-slate-900 transition outline-none ${
          open
            ? 'border-[#5628D9] ring-2 ring-[#5628D9]/20'
            : 'border-[#E6DEFF] hover:border-[#D4C6FB]'
        }`}
      >
        <span className="inline-flex items-center gap-2 truncate">
          <HugeiconsIcon
            icon={Calendar03Icon}
            size={14}
            strokeWidth={2}
            className="shrink-0 text-[#5628D9]"
          />
          <span>{ordinal(value)} of month</span>
        </span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={14}
          strokeWidth={2}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#5628D9]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="kw-pop-in mt-1.5 rounded-xl border border-[#D4C6FB] bg-white p-2.5 shadow-sm shadow-[#5628D9]/10">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Date of Month
            </span>
            <span className="text-[10px] font-semibold text-[#5628D9]">
              {ordinal(value)}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
              const active = d === value;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    onChange(d);
                    setOpen(false);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-semibold tabular-nums transition ${
                    active
                      ? 'bg-[#5628D9] text-white shadow-2xs'
                      : 'bg-[#F8F6FF] text-slate-700 hover:bg-[#E6DEFF] hover:text-[#35168A]'
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const QUICK_TIMES = [
  { label: '09:00 AM', value: '09:00' },
  { label: '12:00 PM', value: '12:00' },
  { label: '06:00 PM', value: '18:00' },
  { label: '09:00 PM', value: '21:00' },
];

export const CustomTimePicker: React.FC<{
  value: string; // "HH:mm"
  onChange: (time: string) => void;
}> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = usePopoverDismiss(open, () => setOpen(false));

  const [rawH, rawM] = value.split(':').map((n) => Number(n));
  const hour24 = Number.isFinite(rawH) ? Math.min(23, Math.max(0, rawH)) : 9;
  const minute = Number.isFinite(rawM) ? Math.min(59, Math.max(0, rawM)) : 0;

  const isPm = hour24 >= 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const formatted12h = `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${
    isPm ? 'PM' : 'AM'
  }`;

  const commit = (nextH12: number, nextMin: number, nextPm: boolean) => {
    let h24 = nextH12 % 12;
    if (nextPm) h24 += 12;
    onChange(`${String(h24).padStart(2, '0')}:${String(nextMin).padStart(2, '0')}`);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-2.5 py-2 text-xs font-semibold tabular-nums text-slate-900 transition outline-none ${
          open
            ? 'border-[#5628D9] ring-2 ring-[#5628D9]/20'
            : 'border-[#E6DEFF] hover:border-[#D4C6FB]'
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <HugeiconsIcon
            icon={Clock01Icon}
            size={14}
            strokeWidth={2}
            className="shrink-0 text-[#5628D9]"
          />
          <span>{formatted12h}</span>
        </span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={14}
          strokeWidth={2}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#5628D9]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="kw-pop-in mt-1.5 rounded-xl border border-[#D4C6FB] bg-white p-3 shadow-sm shadow-[#5628D9]/10">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Select Time
            </span>
            <div className="inline-flex rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] p-0.5">
              {(['AM', 'PM'] as const).map((period) => {
                const active = (period === 'PM') === isPm;
                return (
                  <button
                    key={period}
                    type="button"
                    onClick={() => commit(hour12, minute, period === 'PM')}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-[#5628D9] text-white'
                        : 'text-slate-600 hover:text-[#35168A]'
                    }`}
                  >
                    {period}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="mb-1 text-[10px] font-semibold text-slate-500">Hour</div>
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => {
                  const active = h === hour12;
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => commit(h, minute, isPm)}
                      className={`rounded-md py-1 text-[11px] font-semibold tabular-nums transition ${
                        active
                          ? 'bg-[#5628D9] text-white'
                          : 'bg-[#F8F6FF] text-slate-700 hover:bg-[#E6DEFF] hover:text-[#35168A]'
                      }`}
                    >
                      {String(h).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[10px] font-semibold text-slate-500">Minute</div>
              <div className="grid grid-cols-3 gap-1">
                {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => {
                  const active = m === minute;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => commit(hour12, m, isPm)}
                      className={`rounded-md py-1 text-[11px] font-semibold tabular-nums transition ${
                        active
                          ? 'bg-[#5628D9] text-white'
                          : 'bg-[#F8F6FF] text-slate-700 hover:bg-[#E6DEFF] hover:text-[#35168A]'
                      }`}
                    >
                      {String(m).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-[#F4F0FF] pt-2">
            {QUICK_TIMES.map((qt) => (
              <button
                key={qt.value}
                type="button"
                onClick={() => {
                  onChange(qt.value);
                  setOpen(false);
                }}
                className={`rounded-md px-2 py-1 text-[10px] font-semibold tabular-nums transition ${
                  value === qt.value
                    ? 'bg-[#E6DEFF] text-[#35168A]'
                    : 'bg-[#F8F6FF] text-slate-600 hover:bg-[#E6DEFF]/70 hover:text-[#35168A]'
                }`}
              >
                {qt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
