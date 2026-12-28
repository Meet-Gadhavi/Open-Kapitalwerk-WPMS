import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Analytics01Icon,
  ArrowDownRight01Icon,
  ArrowUpRight01Icon,
  Briefcase01Icon,
  ChartLineData01Icon,
  Coins01Icon,
  Layers01Icon,
  MoneyBag01Icon,
  PieChartIcon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import { usePms } from '../context/PmsContext';
import { formatMoney } from '../utils/calculations';
import { AnimatedNumber } from './AnimatedNumber';

const CHART_COLORS = ['#5628D9', '#7C4DFF', '#A78BFA', '#10B981', '#F59E0B', '#EC4899'];

function EmptyChart({
  icon,
  title,
  hint,
  onAction,
  actionLabel,
}: {
  icon: typeof Analytics01Icon;
  title: string;
  hint: string;
  onAction?: () => void;
  actionLabel?: string;
}) {
  return (
    <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-[#D4C6FB] bg-[#F8F6FF]/70 px-4 text-center">
      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-[#E6DEFF] text-[#5628D9]">
        <HugeiconsIcon icon={icon} size={18} strokeWidth={1.8} />
      </div>
      <p className="text-xs font-semibold text-slate-700">{title}</p>
      <p className="mt-0.5 max-w-[240px] text-[11px] text-slate-500">{hint}</p>
      {onAction && actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3 rounded-lg bg-[#E6DEFF] px-3 py-1 text-[11px] font-semibold text-[#35168A] transition hover:bg-[#D4C6FB]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

const tooltipStyle: React.CSSProperties = {
  backgroundColor: '#ffffff',
  border: '1px solid #D4C6FB',
  borderRadius: '10px',
  boxShadow: '0 8px 24px -6px rgba(86, 40, 217, 0.14)',
  fontSize: '12px',
  color: '#0f172a',
};

export const DashboardPage: React.FC = () => {
  const { activePortfolio, computedRows, totals, setActiveTab, userProfile } = usePms();
  const { currency } = activePortfolio;

  const hasSoldTrades = totals.totalSellAmount > 0;
  const initialBuyingValue = computedRows[0]?.buyingValue ?? 0;

  // 1. Capital Allocation by Ticker (Donut — active/open deployed capital, excludes sold trades)
  const allocMap = new Map<string, number>();
  for (const row of computedRows) {
    if (row.status === 'sold' || row.boughtValue <= 0) continue;
    const label = row.ticker.trim().toUpperCase() || `Row ${row.rowNumber}`;
    allocMap.set(label, (allocMap.get(label) ?? 0) + row.boughtValue);
  }
  const allocData = Array.from(allocMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value], i) => ({
      name,
      value: Number(value.toFixed(2)),
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));
  const totalAlloc = allocData.reduce((s, d) => s + d.value, 0);

  // 2. Closed/Sold Trades -> Cumulative P&L + Per-Trade P&L
  const soldRows = computedRows.filter(
    (r) => r.status === 'sold' && r.sellAmountValue > 0
  );
  const pnlData = soldRows.map((row) => ({
    name: row.ticker.trim() || `R${row.rowNumber}`,
    profit: Number(row.netProfit.toFixed(2)),
  }));
  const cumData = pnlData.reduce<Array<{ name: string; cumulative: number }>>((acc, item) => {
    const prev = acc.length > 0 ? acc[acc.length - 1].cumulative : 0;
    acc.push({
      name: item.name,
      cumulative: Number((prev + item.profit).toFixed(2)),
    });
    return acc;
  }, []);

  // 3. Buying Steps Utilization (Horizontal Bar — Held stocks with checked buying steps)
  const heldUtilizedRows = computedRows.filter(
    (r) => r.status === 'hold' && r.boughtValue > 0
  );
  const stepData = heldUtilizedRows.map((row, idx) => ({
    name: row.ticker.trim().toUpperCase() || `Trade #${row.rowNumber}`,
    amount: Number(row.boughtValue.toFixed(2)),
    stepsCount: row.filledStepsCount,
    color: CHART_COLORS[idx % CHART_COLORS.length],
  }));
  const anyStepUsed = stepData.length > 0;

  const kpiCards = [
    {
      label: 'Initial Buying Value',
      numericValue: initialBuyingValue,
      showValue: true,
      sub: `${computedRows.length} trade${computedRows.length === 1 ? '' : 's'}`,
      icon: Wallet01Icon,
      accent: 'bg-[#F4F0FF] text-[#5628D9]',
    },
    {
      label: 'Total Bought Value',
      numericValue: totals.totalBoughtValue,
      showValue: true,
      sub: `${totals.activeTradesCount} position(s)`,
      icon: Briefcase01Icon,
      accent: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Total Sell Amount',
      numericValue: totals.totalSellAmount,
      showValue: hasSoldTrades,
      sub: `Fees: ${formatMoney(totals.totalCharges, currency)}`,
      icon: Coins01Icon,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Realized Net Profit',
      numericValue: totals.totalNetProfit,
      showValue: hasSoldTrades,
      sub: hasSoldTrades
        ? `ROI: ${totals.roiPercent >= 0 ? '+' : ''}${totals.roiPercent.toFixed(2)}%`
        : 'ROI: — (no sold trades)',
      icon: MoneyBag01Icon,
      accent: !hasSoldTrades
        ? 'bg-emerald-50 text-emerald-600'
        : totals.totalNetProfit >= 0
          ? 'bg-emerald-50 text-emerald-600'
          : 'bg-rose-50 text-rose-600',
      trendPositive: hasSoldTrades ? totals.totalNetProfit >= 0 : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          {userProfile?.name ? `Welcome back, ${userProfile.name}` : 'Dashboard'}
        </h1>
        <p className="text-xs text-slate-500">
          Analytics overview for{' '}
          <span className="font-semibold text-slate-700">{activePortfolio.name}</span>
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card, idx) => (
          <div
            key={card.label}
            style={{ animationDelay: `${idx * 65}ms` }}
            className="kw-page-enter rounded-xl border border-[#E6DEFF] bg-white p-4 shadow-2xs transition-shadow hover:shadow-md hover:shadow-[#5628D9]/5"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="font-mono-num mt-1.5 text-xl font-bold text-slate-900">
                  {card.showValue ? (
                    <AnimatedNumber
                      value={card.numericValue}
                      formatter={(v) => formatMoney(v, currency)}
                    />
                  ) : (
                    '—'
                  )}
                </p>
              </div>
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.accent}`}>
                <HugeiconsIcon icon={card.icon} size={18} strokeWidth={1.8} />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-slate-500">
              {card.trendPositive !== undefined && (
                <HugeiconsIcon
                  icon={card.trendPositive ? ArrowUpRight01Icon : ArrowDownRight01Icon}
                  size={14}
                  strokeWidth={2.2}
                  className={card.trendPositive ? 'text-emerald-600' : 'text-rose-600'}
                />
              )}
              <span
                className={
                  card.trendPositive === true
                    ? 'text-emerald-700'
                    : card.trendPositive === false
                      ? 'text-rose-600'
                      : ''
                }
              >
                {card.sub}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid (shadcn/ui-style Recharts) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 1. Capital Allocation Donut Chart */}
        <section className="rounded-xl border border-[#E6DEFF] bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center gap-2">
            <HugeiconsIcon
              icon={PieChartIcon}
              size={18}
              strokeWidth={1.8}
              className="text-[#5628D9]"
            />
            <h2 className="text-sm font-bold text-slate-900">Capital Allocation by Ticker</h2>
          </div>

          {allocData.length === 0 ? (
            <EmptyChart
              icon={PieChartIcon}
              title="No capital deployed yet"
              hint="Check at least one buying step on a row in Portfolio to see allocation."
              onAction={() => setActiveTab('portfolio')}
              actionLabel="Go to Portfolio"
            />
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="relative h-56 w-56 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={allocData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={88}
                      paddingAngle={allocData.length > 1 ? 3 : 0}
                      cornerRadius={6}
                      stroke="none"
                      animationDuration={750}
                    >
                      {allocData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val) => formatMoney(Number(val ?? 0), currency)}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-medium text-slate-400">Deployed</span>
                  <span className="font-mono-num text-sm font-bold text-slate-900">
                    <AnimatedNumber
                      value={totalAlloc}
                      formatter={(v) => formatMoney(v, currency)}
                    />
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2.5">
                {allocData.map((seg) => {
                  const pct = totalAlloc > 0 ? (seg.value / totalAlloc) * 100 : 0;
                  return (
                    <div key={seg.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="font-semibold text-slate-800">{seg.name}</span>
                      </div>
                      <div className="font-mono-num text-[11px] text-slate-600">
                        {formatMoney(seg.value, currency)} · {pct.toFixed(1)}%
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 2. Cumulative Realized Net Profit (AreaChart) */}
        <section className="rounded-xl border border-[#E6DEFF] bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center gap-2">
            <HugeiconsIcon
              icon={ChartLineData01Icon}
              size={18}
              strokeWidth={1.8}
              className="text-[#5628D9]"
            />
            <h2 className="text-sm font-bold text-slate-900">Cumulative Net Profit</h2>
          </div>

          {cumData.length === 0 ? (
            <EmptyChart
              icon={ChartLineData01Icon}
              title="No sold trades yet"
              hint="Enter a Sell Amount on a trade in Portfolio to plot cumulative profit & loss."
              onAction={() => setActiveTab('portfolio')}
              actionLabel="Enter Sell Amount"
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cumData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="kwVioletArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#5628D9" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#5628D9" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DEFF" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                    tickFormatter={(v) => `${currency}${Number(v).toLocaleString()}`}
                  />
                  <ReferenceLine y={0} stroke="#D4C6FB" strokeDasharray="4 4" />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => [formatMoney(Number(val ?? 0), currency), 'Cumulative P&L']}
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulative"
                    stroke="#5628D9"
                    strokeWidth={2.5}
                    fill="url(#kwVioletArea)"
                    dot={{ r: 4, fill: '#fff', stroke: '#5628D9', strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: '#5628D9' }}
                    animationDuration={800}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* 3. Realized P&L by Trade (BarChart) */}
        <section className="rounded-xl border border-[#E6DEFF] bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center gap-2">
            <HugeiconsIcon
              icon={Analytics01Icon}
              size={18}
              strokeWidth={1.8}
              className="text-[#5628D9]"
            />
            <h2 className="text-sm font-bold text-slate-900">Realized P&amp;L by Trade</h2>
          </div>

          {pnlData.length === 0 ? (
            <EmptyChart
              icon={Analytics01Icon}
              title="No closed P&L to compare"
              hint="Once trades have a Sell Amount, each trade's net profit or loss appears here."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pnlData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DEFF" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                    tickFormatter={(v) => `${currency}${Number(v).toLocaleString()}`}
                  />
                  <ReferenceLine y={0} stroke="#D4C6FB" />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ fill: '#F4F0FF' }}
                    formatter={(val) => [formatMoney(Number(val ?? 0), currency), 'Net Profit']}
                  />
                  <Bar dataKey="profit" radius={[6, 6, 0, 0]} maxBarSize={48} animationDuration={750}>
                    {pnlData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.profit >= 0 ? '#10B981' : '#F43F5E'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* 4. Buying Steps Utilization (Horizontal BarChart) */}
        <section className="rounded-xl border border-[#E6DEFF] bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center gap-2">
            <HugeiconsIcon
              icon={Layers01Icon}
              size={18}
              strokeWidth={1.8}
              className="text-[#5628D9]"
            />
            <h2 className="text-sm font-bold text-slate-900">Buying Steps Utilization</h2>
          </div>

          {!anyStepUsed ? (
            <EmptyChart
              icon={Layers01Icon}
              title="No held stocks with checked steps"
              hint="Set a trade's status to Hold and check Buying Steps in Portfolio to see capital deployed."
              onAction={() => setActiveTab('portfolio')}
              actionLabel="Open Portfolio"
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stepData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DEFF" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${currency}${Number(v).toLocaleString()}`}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ fill: '#F4F0FF' }}
                    formatter={(val) => [formatMoney(Number(val ?? 0), currency), 'Deployed']}
                  />
                  <Bar dataKey="amount" radius={[0, 6, 6, 0]} barSize={22} animationDuration={750}>
                    {stepData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
