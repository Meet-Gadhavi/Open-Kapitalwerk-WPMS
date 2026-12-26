import React, { useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowDownRight01Icon,
  ArrowUpRight01Icon,
  Briefcase01Icon,
  Cancel01Icon,
  Coins01Icon,
  Delete02Icon,
  DragDropVerticalIcon,
  Invoice01Icon,
  MoneyBag01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { useRightPanel } from '../context/RightPanelContext';
import { useDialog } from '../context/DialogContext';
import { useToast } from '../context/ToastContext';
import type { ComputedPortfolioRow, TradeStatus } from '../types/pms';
import { formatMoney } from '../utils/calculations';
import { AddTradePanel } from './AddTradePanel';
import { CompanyBadge } from './CompanyBadge';

const STATUS_OPTIONS: {
  value: TradeStatus;
  label: string;
  pillClass: string;
}[] = [
  {
    value: 'bought',
    label: 'Bought',
    pillClass: 'bg-[#F4F0FF] text-[#5628D9] ring-1 ring-[#D4C6FB]',
  },
  {
    value: 'hold',
    label: 'Hold',
    pillClass: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  },
  {
    value: 'sold',
    label: 'Sold',
    pillClass: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  },
];

const StatusDropdown: React.FC<{
  value: TradeStatus;
  onChange: (status: TradeStatus) => void;
}> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current =
    STATUS_OPTIONS.find((opt) => opt.value === value) ?? STATUS_OPTIONS[0];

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
    <div
      ref={rootRef}
      className="relative inline-flex h-7 w-[84px] shrink-0 items-center justify-end"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        role="listbox"
        className={`absolute right-0 top-1/2 z-40 inline-flex -translate-y-1/2 items-center rounded-md transition-all duration-200 ease-out ${
          open
            ? 'border border-[#D4C6FB] bg-white p-0.5 shadow-md shadow-[#5628D9]/12'
            : `${current.pillClass} p-0`
        }`}
      >
        {STATUS_OPTIONS.map((opt) => {
          const active = opt.value === value;
          const visible = open || active;
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={active}
              tabIndex={visible ? 0 : -1}
              onClick={() => {
                if (!open) {
                  setOpen(true);
                  return;
                }
                onChange(opt.value);
                setOpen(false);
              }}
              className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[5px] text-[11px] font-semibold whitespace-nowrap transition-all duration-200 ease-out ${
                visible
                  ? open
                    ? active
                      ? `${opt.pillClass} mr-0.5 max-w-[80px] px-2 py-0.5 opacity-100`
                      : 'mr-0.5 max-w-[80px] px-2 py-0.5 text-slate-600 opacity-100 hover:bg-[#F4F0FF] hover:text-[#5628D9]'
                    : 'max-w-[80px] py-1 pl-2.5 pr-1 opacity-100'
                  : 'pointer-events-none max-w-0 px-0 py-1 opacity-0'
              }`}
            >
              <span>{opt.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label="Toggle status options"
          onClick={() => setOpen((prev) => !prev)}
          className={`inline-flex shrink-0 items-center justify-center rounded-[5px] transition-colors ${
            open
              ? 'h-6 w-5 text-[#5628D9] hover:bg-[#F4F0FF]'
              : 'py-1 pl-0.5 pr-2 text-current'
          }`}
        >
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            size={12}
            strokeWidth={2.2}
            className={`transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
          />
        </button>
      </div>
    </div>
  );
};

interface SectionAccordionProps {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

const SectionAccordion: React.FC<SectionAccordionProps> = ({
  title,
  summary,
  defaultOpen = true,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="overflow-hidden rounded-lg border border-[#E6DEFF] bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between bg-[#F8F6FF] px-3.5 py-2 text-left transition hover:bg-[#F4F0FF]"
      >
        <div className="flex items-center gap-2">
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            size={14}
            strokeWidth={2.2}
            className={`text-[#5628D9] transition-transform duration-200 ${
              open ? 'rotate-0' : '-rotate-90'
            }`}
          />
          <span className="font-['Open_Sans'] text-xs font-bold text-slate-800">
            {title}
          </span>
        </div>
        {summary && (
          <span className="font-mono-num text-[11px] font-semibold text-slate-500">
            {summary}
          </span>
        )}
      </button>
      {open && <div className="border-t border-[#E6DEFF] p-3.5">{children}</div>}
    </div>
  );
};

interface TradeAccordionProps {
  row: ComputedPortfolioRow;
  currency: string;
  stepPercentages: [number, number, number, number];
  buyChargePercent: number;
  sellChargePercent: number;
  buyChargeMode?: 'percent' | 'fixed';
  sellChargeMode?: 'percent' | 'fixed';
  defaultExpanded?: boolean;
  onUpdate: (patch: Parameters<ReturnType<typeof usePms>['updateRow']>[1]) => void;
  onToggleStep: (stepIdx: 0 | 1 | 2 | 3) => void;
  onDelete: () => void;
}

const TradeAccordion: React.FC<TradeAccordionProps> = ({
  row,
  currency,
  stepPercentages,
  buyChargePercent,
  sellChargePercent,
  buyChargeMode = 'percent',
  sellChargeMode = 'percent',
  defaultExpanded = false,
  onUpdate,
  onToggleStep,
  onDelete,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [addingStep, setAddingStep] = useState(false);
  const [customLabel, setCustomLabel] = useState('');
  const [customAmountStr, setCustomAmountStr] = useState('');
  const [customBuyingPriceStr, setCustomBuyingPriceStr] = useState('');
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  const [addingSellStep, setAddingSellStep] = useState(false);
  const [sellLabel, setSellLabel] = useState('');
  const [sellAmountStr, setSellAmountStr] = useState('');
  const [sellPriceStr, setSellPriceStr] = useState('');
  const [dragSellId, setDragSellId] = useState<string | null>(null);
  const [dragOverSellId, setDragOverSellId] = useState<string | null>(null);

  const handleAddSellStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSoldStatus) return;
    const amt = parseFloat(sellAmountStr);
    if (Number.isNaN(amt) || amt <= 0) return;
    const sp = parseFloat(sellPriceStr);
    const nextStep = {
      id: `sstep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: sellLabel.trim(),
      amount: amt,
      sellingPrice: !Number.isNaN(sp) && sp > 0 ? sp : undefined,
      checked: true,
    };
    onUpdate({ sellSteps: [...row.sellSteps, nextStep] });
    setSellLabel('');
    setSellAmountStr('');
    setSellPriceStr('');
    setAddingSellStep(false);
  };

  const handleToggleSellStep = (stepId: string) => {
    if (!isSoldStatus) return;
    onUpdate({
      sellSteps: row.sellSteps.map((ss) =>
        ss.id === stepId ? { ...ss, checked: !ss.checked } : ss
      ),
    });
  };

  const handleDeleteSellStep = (stepId: string) => {
    if (!isSoldStatus) return;
    onUpdate({
      sellSteps: row.sellSteps.filter((ss) => ss.id !== stepId),
      sellAmount: null,
    });
  };

  const handleDropSellStep = (targetId: string) => {
    if (!isSoldStatus || !dragSellId || dragSellId === targetId) {
      setDragSellId(null);
      setDragOverSellId(null);
      return;
    }
    const list = [...row.sellSteps];
    const fromIdx = list.findIndex((s) => s.id === dragSellId);
    const toIdx = list.findIndex((s) => s.id === targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDragSellId(null);
      setDragOverSellId(null);
      return;
    }
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    onUpdate({ sellSteps: list });
    setDragSellId(null);
    setDragOverSellId(null);
  };

  const handleAddCustomStep = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(customAmountStr);
    if (Number.isNaN(amt) || amt <= 0) return;
    const bp = parseFloat(customBuyingPriceStr);
    const nextStep = {
      id: `cstep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: customLabel.trim(),
      amount: amt,
      buyingPrice: !Number.isNaN(bp) && bp > 0 ? bp : undefined,
      checked: true,
    };
    const nextKey = `custom:${nextStep.id}`;
    onUpdate({
      customSteps: [...(row.customSteps ?? []), nextStep],
      stepOrder: [...row.stepOrder, nextKey],
    });
    setCustomLabel('');
    setCustomAmountStr('');
    setCustomBuyingPriceStr('');
    setAddingStep(false);
  };

  const handleToggleCustomStep = (stepId: string) => {
    if (!isHoldStatus) return;
    onUpdate({
      customSteps: (row.customSteps ?? []).map((cs) =>
        cs.id === stepId ? { ...cs, checked: !cs.checked } : cs
      ),
    });
  };

  const handleDeleteCustomStep = (stepId: string) => {
    if (!isHoldStatus) return;
    const keyToRemove = `custom:${stepId}`;
    onUpdate({
      customSteps: (row.customSteps ?? []).filter((cs) => cs.id !== stepId),
      stepOrder: row.stepOrder.filter((k) => k !== keyToRemove),
    });
  };

  const handleDeletePresetStep = (presetIdx: 0 | 1 | 2 | 3) => {
    if (!isHoldStatus) return;
    const nextSteps: [boolean, boolean, boolean, boolean] = [...row.steps];
    nextSteps[presetIdx] = false;
    const keyToRemove = `preset:${presetIdx}`;
    const existingHidden = row.stepOrder
      ? [0, 1, 2, 3].filter(
          (i) => i === presetIdx || !row.stepOrder.includes(`preset:${i}`)
        )
      : [presetIdx];
    onUpdate({
      steps: nextSteps,
      hiddenPresetSteps: existingHidden,
      stepOrder: row.stepOrder.filter((k) => k !== keyToRemove),
    });
  };

  const handleDropStep = (targetKey: string) => {
    if (!isHoldStatus || !dragKey || dragKey === targetKey) {
      setDragKey(null);
      setDragOverKey(null);
      return;
    }
    const order = [...row.stepOrder];
    const fromIdx = order.indexOf(dragKey);
    const toIdx = order.indexOf(targetKey);
    if (fromIdx === -1 || toIdx === -1) {
      setDragKey(null);
      setDragOverKey(null);
      return;
    }
    const [moved] = order.splice(fromIdx, 1);
    order.splice(toIdx, 0, moved);
    onUpdate({ stepOrder: order });
    setDragKey(null);
    setDragOverKey(null);
  };

  const isSoldStatus = row.status === 'sold';
  const isHoldStatus = row.status === 'hold';
  const hasSell = isSoldStatus && row.sellAmountValue > 0;

  return (
    <div className="overflow-hidden rounded-xl border border-[#D4C6FB] bg-white shadow-2xs transition">
      {/* Big Company Dropdown Header */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="flex cursor-pointer flex-wrap items-center justify-between gap-4 px-4 py-3 transition hover:bg-[#F8F6FF]/80"
      >
        {/* Left: Chevron + Logo + Ticker */}
        <div className="flex items-center gap-3">
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            size={16}
            strokeWidth={2.2}
            className={`shrink-0 text-[#5628D9] transition-transform duration-200 ${
              expanded ? 'rotate-0' : '-rotate-90'
            }`}
          />
          <CompanyBadge ticker={row.ticker} />
          <span className="font-['IBM_Plex_Sans'] text-sm font-bold uppercase tracking-wide text-slate-900">
            {row.ticker || `Trade #${row.rowNumber}`}
          </span>
        </div>

        {/* Middle: Merged Light Purple Rectangular Summary Bar with Dividers */}
        <div className="order-3 flex w-full items-center justify-center sm:order-none sm:w-auto sm:flex-1">
          <div className="grid w-full grid-cols-2 overflow-hidden rounded-lg border border-[#D4C6FB] bg-[#F4F0FF] sm:inline-flex sm:w-auto sm:flex-wrap">
            <div className="border-b border-r border-[#D4C6FB] px-3.5 py-2 text-center sm:border-b-0 sm:py-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5628D9]/80">
                Buying Value
              </div>
              <div className="font-mono-num text-xs font-semibold text-[#35168A]">
                {formatMoney(row.buyingValue, currency)}
              </div>
            </div>

            <div className="border-b border-[#D4C6FB] px-3.5 py-2 text-center sm:border-b-0 sm:border-r sm:py-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5628D9]/80">
                Bought
              </div>
              <div className="font-mono-num text-xs font-semibold text-[#35168A]">
                {formatMoney(row.boughtValue, currency)}
              </div>
            </div>

            <div className="border-r border-[#D4C6FB] px-3.5 py-2 text-center sm:py-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5628D9]/80">
                Sell Amount
              </div>
              <div className="font-mono-num text-xs font-semibold text-[#35168A]">
                {hasSell ? formatMoney(row.sellAmountValue, currency) : '—'}
              </div>
            </div>

            <div className="px-3.5 py-2 text-center sm:py-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5628D9]/80">
                Net Profit
              </div>
              <div
                className={`font-mono-num text-xs font-bold ${
                  !hasSell
                    ? 'text-slate-500'
                    : row.netProfit > 0
                      ? 'text-emerald-700'
                      : row.netProfit < 0
                        ? 'text-rose-600'
                        : 'text-[#35168A]'
                }`}
              >
                {hasSell
                  ? `${row.netProfit > 0 ? '+' : ''}${formatMoney(row.netProfit, currency)}`
                  : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Status Dropdown + Delete Button */}
        <div className="flex items-center gap-2">
          <StatusDropdown
            value={row.status}
            onChange={(nextStatus) => onUpdate({ status: nextStatus })}
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            title="Delete trade"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Expanded Section Dropdowns for Columns */}
      {expanded && (
        <div className="space-y-3 border-t border-[#E6DEFF] bg-[#F8F6FF]/50 p-4">
          {/* Section 1: Company & Buying Value */}
          <SectionAccordion
            title="Company & Buying Value"
            summary={
              row.entryPrice > 0
                ? `${formatMoney(row.buyingValue, currency)} · P₁ ${formatMoney(row.entryPrice, currency)}`
                : formatMoney(row.buyingValue, currency)
            }
            defaultOpen={false}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Company Ticker
                </label>
                <input
                  type="text"
                  value={row.ticker}
                  readOnly
                  disabled
                  title="Company Ticker is locked after creation"
                  className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600 outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Buying Value
                </label>
                <input
                  type="text"
                  value={formatMoney(row.buyingValue, currency)}
                  readOnly
                  disabled
                  title="Buying Value is locked after creation"
                  className="font-mono-num w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Entry Price P₁ ({currency})
                </label>
                <input
                  type="text"
                  value={row.entryPrice > 0 ? formatMoney(row.entryPrice, currency) : '—'}
                  readOnly
                  disabled
                  title="Entry Price P₁ is locked after creation"
                  className="font-mono-num w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 outline-none"
                />
              </div>
            </div>
          </SectionAccordion>

          {/* Section 2: Buying Steps */}
          <SectionAccordion
            title="Buying Steps"
            summary={
              !isHoldStatus && row.boughtValue === 0
                ? 'Select Hold to unlock'
                : row.filledStepsCount > 1 && row.avgEntryPrice > 0
                  ? `Bought: ${formatMoney(row.boughtValue, currency)} · Avg: ${formatMoney(row.avgEntryPrice, currency)}`
                  : `Bought: ${formatMoney(row.boughtValue, currency)}`
            }
            defaultOpen={false}
          >
            {!isHoldStatus && (
              <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-800">
                <span>
                  Buying Steps are locked while status is{' '}
                  <strong className="capitalize">{row.status}</strong>. Switch status to{' '}
                  <strong>Hold</strong> to check or edit buying steps.
                </span>
              </div>
            )}
            <div className={`flex flex-col gap-2.5 ${!isHoldStatus ? 'opacity-65' : ''}`}>
              {row.stepOrder.map((key, displayIdx) => {
                const isDragging = dragKey === key;
                const isDragOver = dragOverKey === key && dragKey !== key;

                if (key.startsWith('preset:')) {
                  const presetIdx = Number(key.slice(7)) as 0 | 1 | 2 | 3;
                  const active = row.steps[presetIdx];
                  return (
                    <div
                      key={key}
                      draggable={isHoldStatus}
                      onDragStart={(e) => {
                        if (!isHoldStatus) return;
                        setDragKey(key);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragOver={(e) => {
                        if (!isHoldStatus) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverKey !== key) setDragOverKey(key);
                      }}
                      onDrop={(e) => {
                        if (!isHoldStatus) return;
                        e.preventDefault();
                        handleDropStep(key);
                      }}
                      onDragEnd={() => {
                        setDragKey(null);
                        setDragOverKey(null);
                      }}
                      className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition ${
                        isDragOver
                          ? 'border-[#5628D9] bg-[#E6DEFF]/70 ring-2 ring-[#5628D9]/30'
                          : active
                            ? 'border-[#5628D9]/40 bg-[#F4F0FF]'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                      } ${isDragging ? 'opacity-50' : ''}`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          title={isHoldStatus ? 'Drag to reorder step' : 'Locked until status is Hold'}
                          className={`text-slate-400 ${
                            isHoldStatus
                              ? 'cursor-grab active:cursor-grabbing hover:text-[#5628D9]'
                              : 'cursor-not-allowed opacity-40'
                          }`}
                        >
                          <HugeiconsIcon
                            icon={DragDropVerticalIcon}
                            size={15}
                            strokeWidth={2}
                          />
                        </span>
                        <label
                          className={`flex min-w-0 items-center gap-2.5 ${
                            isHoldStatus ? 'cursor-pointer' : 'cursor-not-allowed'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!isHoldStatus}
                            checked={active}
                            onChange={() => {
                              if (isHoldStatus) onToggleStep(presetIdx);
                            }}
                            className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-[#D4C6FB] accent-[#5628D9] disabled:cursor-not-allowed"
                          />
                          <span
                            data-checked={active}
                            className={`kw-step-strike text-xs font-semibold transition-colors ${
                              active ? 'text-[#5628D9]/75' : 'text-slate-800'
                            }`}
                          >
                            Step {displayIdx + 1} ({stepPercentages[presetIdx]}%)
                          </span>
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        {row.entryPrice > 0 && (
                          <div
                            className={`flex items-center gap-3 font-mono-num text-[11px] transition-colors ${
                              active
                                ? 'text-slate-400 line-through decoration-[#5628D9]/50'
                                : 'text-slate-500'
                            }`}
                          >
                            <span>
                              Buy @ {formatMoney(row.stepPrices[presetIdx], currency)}{' '}
                              <span className="font-semibold text-[#5628D9]">
                                ({row.stepDrops[presetIdx] === 0
                                  ? 'Entry'
                                  : `-${row.stepDrops[presetIdx]}%`})
                              </span>
                            </span>
                            <span className="rounded bg-white/80 px-1.5 py-0.5 text-slate-600 ring-1 ring-[#E6DEFF]">
                              {row.stepShares[presetIdx].toFixed(3)} sh
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono-num text-xs transition-colors ${
                              active
                                ? 'font-bold text-[#35168A] line-through decoration-[#5628D9]/60'
                                : 'text-slate-400'
                            }`}
                          >
                            {formatMoney(row.stepAmounts[presetIdx], currency)}
                          </span>
                          <button
                            type="button"
                            disabled={!isHoldStatus}
                            onClick={() => handleDeletePresetStep(presetIdx)}
                            title={isHoldStatus ? 'Remove step' : 'Locked until status is Hold'}
                            className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2.2} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                const customId = key.slice(7);
                const cs = (row.customSteps ?? []).find((c) => c.id === customId);
                if (!cs) return null;

                const customStepPrice =
                  cs.buyingPrice && cs.buyingPrice > 0
                    ? cs.buyingPrice
                    : row.entryPrice;
                const customDropPct =
                  row.entryPrice > 0 && customStepPrice > 0
                    ? ((customStepPrice - row.entryPrice) / row.entryPrice) * 100
                    : 0;

                return (
                  <div
                    key={key}
                    draggable={isHoldStatus}
                    onDragStart={(e) => {
                      if (!isHoldStatus) return;
                      setDragKey(key);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={(e) => {
                      if (!isHoldStatus) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverKey !== key) setDragOverKey(key);
                    }}
                    onDrop={(e) => {
                      if (!isHoldStatus) return;
                      e.preventDefault();
                      handleDropStep(key);
                    }}
                    onDragEnd={() => {
                      setDragKey(null);
                      setDragOverKey(null);
                    }}
                    className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition ${
                      isDragOver
                        ? 'border-[#5628D9] bg-[#E6DEFF]/70 ring-2 ring-[#5628D9]/30'
                        : cs.checked
                          ? 'border-[#5628D9]/40 bg-[#F4F0FF]'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                    } ${isDragging ? 'opacity-50' : ''}`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        title={isHoldStatus ? 'Drag to reorder step' : 'Locked until status is Hold'}
                        className={`text-slate-400 ${
                          isHoldStatus
                            ? 'cursor-grab active:cursor-grabbing hover:text-[#5628D9]'
                            : 'cursor-not-allowed opacity-40'
                        }`}
                      >
                        <HugeiconsIcon
                          icon={DragDropVerticalIcon}
                          size={15}
                          strokeWidth={2}
                        />
                      </span>
                      <label
                        className={`flex min-w-0 items-center gap-2.5 ${
                          isHoldStatus ? 'cursor-pointer' : 'cursor-not-allowed'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={!isHoldStatus}
                          checked={cs.checked}
                          onChange={() => handleToggleCustomStep(cs.id)}
                          className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-[#D4C6FB] accent-[#5628D9] disabled:cursor-not-allowed"
                        />
                        <span
                          data-checked={cs.checked}
                          className={`kw-step-strike truncate text-xs font-semibold transition-colors ${
                            cs.checked ? 'text-[#5628D9]/75' : 'text-slate-800'
                          }`}
                        >
                          {cs.label
                            ? `Step ${displayIdx + 1} · ${cs.label}`
                            : `Step ${displayIdx + 1}`}
                        </span>
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      {customStepPrice > 0 && (
                        <div
                          className={`flex items-center gap-3 font-mono-num text-[11px] transition-colors ${
                            cs.checked
                              ? 'text-slate-400 line-through decoration-[#5628D9]/50'
                              : 'text-slate-500'
                          }`}
                        >
                          <span>
                            Buy @ {formatMoney(customStepPrice, currency)}{' '}
                            {row.entryPrice > 0 && (
                              <span className="font-semibold text-[#5628D9]">
                                ({customDropPct === 0
                                  ? 'Entry'
                                  : `${customDropPct > 0 ? '+' : ''}${customDropPct.toFixed(1)}%`})
                              </span>
                            )}
                          </span>
                          <span className="rounded bg-white/80 px-1.5 py-0.5 text-slate-600 ring-1 ring-[#E6DEFF]">
                            {(cs.amount / customStepPrice).toFixed(3)} sh
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono-num text-xs transition-colors ${
                            cs.checked
                              ? 'font-bold text-[#35168A] line-through decoration-[#5628D9]/60'
                              : 'text-slate-400'
                          }`}
                        >
                          {formatMoney(cs.amount, currency)}
                        </span>
                        <button
                          type="button"
                          disabled={!isHoldStatus}
                          onClick={() => handleDeleteCustomStep(cs.id)}
                          title={isHoldStatus ? 'Remove step' : 'Locked until status is Hold'}
                          className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2.2} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Full-width Dotted Add Buying Step Button / Inline Form */}
            <div className="mt-3">
              {addingStep ? (
                <form
                  onSubmit={handleAddCustomStep}
                  className="flex flex-wrap items-center gap-2 rounded-lg border-2 border-dashed border-[#D4C6FB] bg-[#F8F6FF] p-2.5"
                >
                  <input
                    type="text"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder={`Step ${5 + (row.customSteps?.length ?? 0)} (optional name)`}
                    className="min-w-[150px] flex-1 rounded-md border border-[#E6DEFF] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-[#5628D9]"
                  />
                  <div className="relative w-full sm:w-36">
                    <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs font-semibold text-slate-400">
                      {currency}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      autoFocus
                      value={customAmountStr}
                      onChange={(e) => setCustomAmountStr(e.target.value)}
                      placeholder="Amount"
                      className="font-mono-num w-full rounded-md border border-[#E6DEFF] bg-white py-1.5 pl-6 pr-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-[#5628D9]"
                    />
                  </div>
                  <div className="relative w-full sm:w-36">
                    <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs font-semibold text-slate-400">
                      {currency}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={customBuyingPriceStr}
                      onChange={(e) => setCustomBuyingPriceStr(e.target.value)}
                      placeholder="Buying Point"
                      className="font-mono-num w-full rounded-md border border-[#E6DEFF] bg-white py-1.5 pl-6 pr-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-[#5628D9]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-md bg-[#5628D9] px-3 py-1.5 font-['Open_Sans'] text-xs font-semibold text-white transition hover:bg-[#461EB8]"
                  >
                    Add Step
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingStep(false);
                      setCustomLabel('');
                      setCustomAmountStr('');
                      setCustomBuyingPriceStr('');
                    }}
                    className="rounded-md border border-[#E6DEFF] bg-white px-2.5 py-1.5 font-['Open_Sans'] text-xs font-semibold text-slate-600 transition hover:bg-[#F4F0FF]"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  disabled={!isHoldStatus}
                  onClick={() => {
                    if (isHoldStatus) setAddingStep(true);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-[#D4C6FB] bg-[#F8F6FF]/60 py-2.5 font-['Open_Sans'] text-xs font-semibold text-[#5628D9] transition hover:border-[#5628D9]/50 hover:bg-[#F4F0FF] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.2} />
                  <span>
                    {isHoldStatus
                      ? 'Add Buying Step'
                      : 'Switch status to Hold to Add Buying Step'}
                  </span>
                </button>
              )}
            </div>

            {/* Position & Exit Targets Summary (AVG shown when >1 step is ticked/added) */}
            {row.totalShares > 0 && (
              <div
                className={`mt-3 grid grid-cols-1 divide-y divide-[#D4C6FB] rounded-lg border border-[#E6DEFF] bg-[#F8F6FF] sm:divide-y-0 sm:divide-x ${
                  row.filledStepsCount > 1 ? 'sm:grid-cols-4' : 'sm:grid-cols-2'
                }`}
              >
                <div className="px-3.5 py-2.5 text-center">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Shares Held
                  </div>
                  <div className="font-mono-num mt-0.5 text-xs font-bold text-slate-900">
                    {row.totalShares.toFixed(4)}
                  </div>
                </div>
                {row.filledStepsCount > 1 && (
                  <>
                    <div className="px-3.5 py-2.5 text-center">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Blended Avg (AVG)
                      </div>
                      <div className="font-mono-num mt-0.5 text-xs font-bold text-[#35168A]">
                        {formatMoney(row.avgEntryPrice, currency)}
                      </div>
                    </div>
                    <div className="px-3.5 py-2.5 text-center">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Break-Even Bounce
                      </div>
                      <div className="font-mono-num mt-0.5 text-xs font-bold text-amber-700">
                        +{row.breakEvenBouncePct.toFixed(2)}%
                      </div>
                    </div>
                  </>
                )}
                <div className="px-3.5 py-2.5 text-center">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Exact Break-Even (Fees)
                  </div>
                  <div className="font-mono-num mt-0.5 text-xs font-bold text-[#5628D9]">
                    {formatMoney(row.exactBreakEvenPrice, currency)}
                  </div>
                </div>
              </div>
            )}
          </SectionAccordion>

          {/* Section 3: Charges & Fees */}
          <SectionAccordion
            title="Charges & Fees"
            summary={`Total: ${formatMoney(row.totalCharges, currency)}`}
            defaultOpen={false}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="text-[11px] text-slate-500">
                  Buy Charges (
                  {buyChargeMode === 'fixed'
                    ? `${formatMoney(buyChargePercent, currency)} flat`
                    : `${buyChargePercent}%`}
                  )
                </div>
                <div className="font-mono-num mt-0.5 text-xs font-semibold text-slate-800">
                  {formatMoney(row.buyCharges, currency)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="text-[11px] text-slate-500">
                  Sell Charges (
                  {sellChargeMode === 'fixed'
                    ? `${formatMoney(sellChargePercent, currency)} flat`
                    : `${sellChargePercent}%`}
                  )
                </div>
                <div className="font-mono-num mt-0.5 text-xs font-semibold text-slate-800">
                  {formatMoney(row.sellCharges, currency)}
                </div>
              </div>
              <div className="rounded-lg border border-[#D4C6FB] bg-[#F4F0FF] px-3 py-2">
                <div className="text-[11px] text-[#35168A]">Total Charges</div>
                <div className="font-mono-num mt-0.5 text-xs font-bold text-[#35168A]">
                  {formatMoney(row.totalCharges, currency)}
                </div>
              </div>
            </div>
          </SectionAccordion>

          {/* Section 4: Sell & Net Profit */}
          <SectionAccordion
            title="Sell & Net Profit"
            summary={
              hasSell
                ? `Net Profit: ${row.netProfit > 0 ? '+' : ''}${formatMoney(row.netProfit, currency)}`
                : isSoldStatus
                  ? 'Add sell steps'
                  : 'Select Sold to unlock'
            }
            defaultOpen={false}
          >
            {/* Draggable Sell Steps Stack */}
            {row.sellSteps.length > 0 && (
              <div className="mb-3 flex flex-col gap-2.5">
                {row.sellSteps.map((ss, idx) => {
                  const isDragging = dragSellId === ss.id;
                  const isDragOver =
                    dragOverSellId === ss.id && dragSellId !== ss.id;
                  return (
                    <div
                      key={ss.id}
                      draggable={isSoldStatus}
                      onDragStart={(e) => {
                        if (!isSoldStatus) return;
                        setDragSellId(ss.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragOver={(e) => {
                        if (!isSoldStatus) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverSellId !== ss.id) setDragOverSellId(ss.id);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropSellStep(ss.id);
                      }}
                      onDragEnd={() => {
                        setDragSellId(null);
                        setDragOverSellId(null);
                      }}
                      className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition ${
                        !isSoldStatus
                          ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-70'
                          : isDragOver
                            ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/30'
                            : ss.checked
                              ? 'border-emerald-300 bg-emerald-50/60'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                      } ${isDragging ? 'opacity-50' : ''}`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span
                          title={
                            isSoldStatus
                              ? 'Drag to reorder sell step'
                              : 'Switch status to Sold to reorder'
                          }
                          className={`${
                            isSoldStatus
                              ? 'cursor-grab text-slate-400 hover:text-emerald-600 active:cursor-grabbing'
                              : 'cursor-not-allowed text-slate-300'
                          }`}
                        >
                          <HugeiconsIcon
                            icon={DragDropVerticalIcon}
                            size={15}
                            strokeWidth={2}
                          />
                        </span>
                        <label
                          className={`flex min-w-0 flex-1 items-center gap-2.5 ${
                            isSoldStatus ? 'cursor-pointer' : 'cursor-not-allowed'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!isSoldStatus}
                            checked={ss.checked}
                            onChange={() => handleToggleSellStep(ss.id)}
                            className="h-3.5 w-3.5 shrink-0 rounded border-emerald-300 accent-emerald-600 disabled:cursor-not-allowed"
                          />
                          <span className="truncate text-xs font-semibold text-slate-800">
                            {ss.label
                              ? `Sell Step ${idx + 1} · ${ss.label}`
                              : `Sell Step ${idx + 1}`}
                          </span>
                        </label>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        {ss.sellingPrice && ss.sellingPrice > 0 && (() => {
                          const refEntry = row.avgEntryPrice > 0 ? row.avgEntryPrice : row.entryPrice;
                          const diffPct =
                            refEntry > 0
                              ? ((ss.sellingPrice - refEntry) / refEntry) * 100
                              : 0;
                          return (
                            <div className="flex items-center gap-3 font-mono-num text-[11px] text-slate-500">
                              <span>
                                Sell @ {formatMoney(ss.sellingPrice, currency)}{' '}
                                {refEntry > 0 && (
                                  <span
                                    className={`font-semibold ${
                                      diffPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                    }`}
                                  >
                                    ({diffPct >= 0 ? '+' : ''}
                                    {diffPct.toFixed(1)}%)
                                  </span>
                                )}
                              </span>
                              <span className="rounded bg-white/80 px-1.5 py-0.5 text-slate-600 ring-1 ring-emerald-200">
                                {(ss.amount / ss.sellingPrice).toFixed(3)} sh
                              </span>
                            </div>
                          );
                        })()}
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono-num text-xs ${
                              ss.checked && isSoldStatus
                                ? 'font-bold text-emerald-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {formatMoney(ss.amount, currency)}
                          </span>
                        {isSoldStatus && (
                          <button
                            type="button"
                            onClick={() => handleDeleteSellStep(ss.id)}
                            title="Remove sell step"
                            className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <HugeiconsIcon
                              icon={Cancel01Icon}
                              size={12}
                              strokeWidth={2.2}
                            />
                          </button>
                        )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Full-width Dotted Add Sell Step Button / Inline Form */}
            <div className="mb-3">
              {addingSellStep && isSoldStatus ? (
                <form
                  onSubmit={handleAddSellStep}
                  className="flex flex-wrap items-center gap-2 rounded-lg border-2 border-dashed border-[#D4C6FB] bg-[#F8F6FF] p-2.5"
                >
                  <input
                    type="text"
                    value={sellLabel}
                    onChange={(e) => setSellLabel(e.target.value)}
                    placeholder={`Sell Step ${row.sellSteps.length + 1} (optional name)`}
                    className="min-w-[150px] flex-1 rounded-md border border-[#E6DEFF] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-[#5628D9]"
                  />
                  <div className="relative w-full sm:w-36">
                    <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs font-semibold text-slate-400">
                      {currency}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      autoFocus
                      value={sellAmountStr}
                      onChange={(e) => setSellAmountStr(e.target.value)}
                      placeholder="Amount"
                      className="font-mono-num w-full rounded-md border border-[#E6DEFF] bg-white py-1.5 pl-6 pr-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-[#5628D9]"
                    />
                  </div>
                  <div className="relative w-full sm:w-36">
                    <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs font-semibold text-slate-400">
                      {currency}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={sellPriceStr}
                      onChange={(e) => setSellPriceStr(e.target.value)}
                      placeholder="Selling Price"
                      className="font-mono-num w-full rounded-md border border-[#E6DEFF] bg-white py-1.5 pl-6 pr-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-[#5628D9]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-md bg-[#5628D9] px-3 py-1.5 font-['Open_Sans'] text-xs font-semibold text-white transition hover:bg-[#461EB8]"
                  >
                    Add Step
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingSellStep(false);
                      setSellLabel('');
                      setSellAmountStr('');
                      setSellPriceStr('');
                    }}
                    className="rounded-md border border-[#E6DEFF] bg-white px-2.5 py-1.5 font-['Open_Sans'] text-xs font-semibold text-slate-600 transition hover:bg-[#F4F0FF]"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  disabled={!isSoldStatus}
                  onClick={() => isSoldStatus && setAddingSellStep(true)}
                  title={
                    isSoldStatus
                      ? 'Add a sell step'
                      : 'Change status to Sold to add sell steps'
                  }
                  className={`flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed py-2.5 font-['Open_Sans'] text-xs font-semibold transition ${
                    isSoldStatus
                      ? 'border-[#D4C6FB] bg-[#F8F6FF]/60 text-[#5628D9] hover:border-[#5628D9]/50 hover:bg-[#F4F0FF]'
                      : 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.2} />
                  <span>
                    {isSoldStatus
                      ? 'Add Sell Step'
                      : 'Add Sell Step (Select Sold to unlock)'}
                  </span>
                </button>
              )}
            </div>

            {/* Sell & Net Profit Totals */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="text-[11px] text-slate-500">
                  Total Sell Amount
                </div>
                <div className="font-mono-num mt-0.5 text-xs font-semibold text-slate-800">
                  {hasSell ? formatMoney(row.sellAmountValue, currency) : '—'}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="text-[11px] text-slate-500">
                  Net Amount (Sell − Fee)
                </div>
                <div className="font-mono-num mt-0.5 text-xs font-semibold text-slate-800">
                  {hasSell ? formatMoney(row.netProfitableAmount, currency) : '—'}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <div className="text-[11px] text-slate-500">
                  Net Profit (Net − Bought)
                </div>
                <div
                  className={`font-mono-num mt-0.5 text-xs font-bold ${
                    !hasSell
                      ? 'text-slate-400'
                      : row.netProfit >= 0
                        ? 'text-emerald-700'
                        : 'text-rose-600'
                  }`}
                >
                  {hasSell
                    ? `${row.netProfit > 0 ? '+' : ''}${formatMoney(row.netProfit, currency)}`
                    : '—'}
                </div>
              </div>
            </div>
          </SectionAccordion>
        </div>
      )}
    </div>
  );
};

export const PortfolioPage: React.FC<{ showFormulas: boolean }> = ({
  showFormulas,
}) => {
  const {
    activePortfolio,
    computedRows,
    totals,
    updateRow,
    toggleStep,
    deleteRow,
  } = usePms();
  const { togglePanel } = useRightPanel();
  const { confirm } = useDialog();
  const toast = useToast();

  const { params, currency } = activePortfolio;
  const [newlyCreatedId, setNewlyCreatedId] = useState<string | null>(null);

  const handleOpenAddTrade = () => {
    togglePanel({
      id: 'add-trade',
      title: 'Add New Trade',
      content: <AddTradePanel onCreated={(id) => setNewlyCreatedId(id)} />,
    });
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          {activePortfolio.name}
        </h1>
        <p className="text-xs text-slate-500">
          Steps: {params.stepPercentages.join(' / ')}% · Buy Fee:{' '}
          {params.buyChargePercent}% · Sell Fee: {params.sellChargePercent}%
        </p>
      </div>

      {/* Portfolio Totals — 4 Long KPI Cards (Dashboard style) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Bought */}
        <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs transition-shadow hover:shadow-md hover:shadow-[#5628D9]/5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Bought</p>
              <p className="font-mono-num mt-1.5 text-xl font-bold text-slate-900">
                {formatMoney(totals.totalBoughtValue, currency)}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <HugeiconsIcon icon={Briefcase01Icon} size={18} strokeWidth={1.8} />
            </div>
          </div>
          <p className="mt-3 text-[11px] font-medium text-slate-500">
            {computedRows.length} trade{computedRows.length === 1 ? '' : 's'} ·{' '}
            {totals.activeTradesCount} active
          </p>
        </div>

        {/* Card 2: Total Charges */}
        <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs transition-shadow hover:shadow-md hover:shadow-[#5628D9]/5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Charges</p>
              <p className="font-mono-num mt-1.5 text-xl font-bold text-slate-900">
                {formatMoney(totals.totalCharges, currency)}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <HugeiconsIcon icon={Invoice01Icon} size={18} strokeWidth={1.8} />
            </div>
          </div>
          <p className="mt-3 font-mono-num text-[11px] font-medium text-slate-500">
            Buy: {formatMoney(totals.totalBuyCharges, currency)} · Sell:{' '}
            {formatMoney(totals.totalSellCharges, currency)}
          </p>
        </div>

        {/* Card 3: Total Sell */}
        <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs transition-shadow hover:shadow-md hover:shadow-[#5628D9]/5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Sell</p>
              <p className="font-mono-num mt-1.5 text-xl font-bold text-slate-900">
                {totals.totalSellAmount > 0
                  ? formatMoney(totals.totalSellAmount, currency)
                  : '—'}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F4F0FF] text-[#5628D9]">
              <HugeiconsIcon icon={Coins01Icon} size={18} strokeWidth={1.8} />
            </div>
          </div>
          <p className="mt-3 font-mono-num text-[11px] font-medium text-slate-500">
            Net Amount:{' '}
            {totals.totalSellAmount > 0
              ? formatMoney(totals.totalNetProfitableAmount, currency)
              : '—'}
          </p>
        </div>

        {/* Card 4: Net Profit */}
        <div className="rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs transition-shadow hover:shadow-md hover:shadow-[#5628D9]/5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Net Profit</p>
              <p
                className={`font-mono-num mt-1.5 text-xl font-bold ${
                  totals.totalSellAmount === 0
                    ? 'text-slate-900'
                    : totals.totalNetProfit >= 0
                      ? 'text-emerald-700'
                      : 'text-rose-600'
                }`}
              >
                {totals.totalSellAmount > 0
                  ? `${totals.totalNetProfit > 0 ? '+' : ''}${formatMoney(totals.totalNetProfit, currency)}`
                  : '—'}
              </p>
            </div>
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                totals.totalSellAmount === 0
                  ? 'bg-emerald-50 text-emerald-600'
                  : totals.totalNetProfit >= 0
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'bg-rose-50 text-rose-600'
              }`}
            >
              <HugeiconsIcon icon={MoneyBag01Icon} size={18} strokeWidth={1.8} />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-slate-500">
            {totals.totalSellAmount > 0 && (
              <HugeiconsIcon
                icon={
                  totals.totalNetProfit >= 0
                    ? ArrowUpRight01Icon
                    : ArrowDownRight01Icon
                }
                size={14}
                strokeWidth={2.2}
                className={
                  totals.totalNetProfit >= 0
                    ? 'text-emerald-600'
                    : 'text-rose-600'
                }
              />
            )}
            <span
              className={`font-mono-num ${
                totals.totalSellAmount === 0
                  ? 'text-slate-500'
                  : totals.totalNetProfit >= 0
                    ? 'text-emerald-700'
                    : 'text-rose-600'
              }`}
            >
              ROI:{' '}
              {totals.totalSellAmount > 0
                ? `${totals.roiPercent >= 0 ? '+' : ''}${totals.roiPercent.toFixed(2)}%`
                : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Collapsible Formula Guide */}
      {showFormulas && (
        <div className="kw-pop-in rounded-xl border border-[#D4C6FB] bg-white p-4 text-xs text-slate-700 shadow-2xs">
          <div className="mb-2 font-semibold text-slate-900">
            Active Formulas (synced with Settings)
          </div>
          <div className="grid grid-cols-1 gap-1.5 font-mono-num text-[11px] sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="font-semibold text-slate-900">Buying Value:</span>{' '}
              Assigned per trade from Wallet
            </div>
            <div>
              <span className="font-semibold text-slate-900">Step Amount:</span>{' '}
              Step% × Buying Value
            </div>
            <div>
              <span className="font-semibold text-slate-900">Bought:</span> Sum of
              checked steps
            </div>
            <div>
              <span className="font-semibold text-slate-900">Buy Fee:</span>{' '}
              {params.buyChargePercent}% × Bought
            </div>
            <div>
              <span className="font-semibold text-slate-900">Sell Fee:</span>{' '}
              {params.sellChargePercent}% × Sell Amount
            </div>
            <div>
              <span className="font-semibold text-slate-900">Total Fees:</span>{' '}
              Buy Fee + Sell Fee
            </div>
            <div>
              <span className="font-semibold text-slate-900">Net Amount:</span>{' '}
              Sell Amount − Total Fees
            </div>
            <div>
              <span className="font-semibold text-slate-900">Net Profit:</span>{' '}
              Net Amount − Bought
            </div>
          </div>
        </div>
      )}

      {/* Company Trade Accordions */}
      <div className="space-y-3">
        {computedRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D4C6FB] bg-white py-12 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No trades in {activePortfolio.name} yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Click Add New Trade to create your first Company trade card.
            </p>
            <button
              type="button"
              onClick={handleOpenAddTrade}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#5628D9] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#461EB8]"
            >
              <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.1} />
              <span>Add New Trade</span>
            </button>
          </div>
        ) : (
          computedRows.map((row, idx) => (
            <TradeAccordion
              key={row.id}
              row={row}
              currency={currency}
              stepPercentages={params.stepPercentages}
              buyChargePercent={params.buyChargePercent}
              sellChargePercent={params.sellChargePercent}
              buyChargeMode={params.buyChargeMode}
              sellChargeMode={params.sellChargeMode}
              defaultExpanded={row.id === newlyCreatedId}
              onUpdate={(patch) => updateRow(row.id, patch)}
              onToggleStep={(stepIdx) => toggleStep(row.id, stepIdx)}
              onDelete={async () => {
                const ok = await confirm({
                  title: `Delete ${row.ticker || `Trade #${idx + 1}`}?`,
                  description:
                    'This removes the trade from your portfolio and returns any unused assigned funds back to your Portfolio Wallet.',
                  confirmLabel: 'Delete Trade',
                  tone: 'danger',
                });
                if (ok) {
                  deleteRow(row.id);
                  toast.info({
                    title: `${row.ticker || `Trade #${idx + 1}`} Deleted`,
                    description: 'Trade removed and any unused funds returned to Portfolio Wallet.',
                  });
                }
              }}
            />
          ))
        )}
      </div>
    </div>
  );
};
