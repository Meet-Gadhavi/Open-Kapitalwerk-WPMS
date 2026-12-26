import React, { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, Tick02Icon } from '@hugeicons/core-free-icons';

export interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  compact?: boolean;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  options,
  onChange,
  ariaLabel,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white font-medium text-slate-900 transition outline-none ${
          compact ? 'px-2.5 py-2 text-xs' : 'px-3 py-2 text-sm'
        } ${
          open
            ? 'border-[#5628D9] ring-2 ring-[#5628D9]/20'
            : 'border-slate-200 hover:border-[#D4C6FB]'
        }`}
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={15}
          strokeWidth={2}
          className={`shrink-0 text-slate-500 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#5628D9]' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="kw-pop-in absolute left-0 right-0 z-50 mt-1.5 max-h-60 space-y-1 overflow-y-auto rounded-xl border border-[#D4C6FB] bg-white p-1.5 shadow-lg shadow-[#5628D9]/10"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#E6DEFF] text-[#35168A]'
                      : 'text-slate-700 hover:bg-[#F4F0FF] hover:text-[#5628D9]'
                  }`}
                >
                  <span>{opt.label}</span>
                  {active && (
                    <HugeiconsIcon
                      icon={Tick02Icon}
                      size={14}
                      strokeWidth={2.2}
                      className="text-[#5628D9]"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
