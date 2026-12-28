import type {
  AccountTimeframe,
  AssetItem,
  ComputedPortfolioRow,
  EntryFrequency,
  LiabilityItem,
  Portfolio,
  PortfolioParams,
  PortfolioRowInput,
  PortfolioTotals,
  PortfolioTransfer,
  PortfolioWithdrawal,
  WalletEntry,
  WalletSummary,
} from '../types/pms';

export const DEFAULT_PORTFOLIO_PARAMS: PortfolioParams = {
  stepPercentages: [10, 20, 30, 40],
  buyChargePercent: 0.3,
  sellChargePercent: 0.3,
  buyChargeMode: 'percent',
  sellChargeMode: 'percent',
};

/**
 * Computes all spreadsheet columns for a portfolio's rows using the exact formulas:
 * - C = manualBuyingValue
 * - E = D$2 * C%, G = F$2 * C%, I = H$2 * C%, K = J$2 * C%
 * - L = IF(D,E,0) + IF(F,G,0) + IF(H,I,0) + IF(J,K,0)
 * - M = M$2 * L%
 * - N = N$2 * P%
 * - O = N + M
 * - Q = P - O
 * - R = Q - L
 */
export function computePortfolioRows(
  rows: PortfolioRowInput[],
  params: PortfolioParams
): ComputedPortfolioRow[] {
  const result: ComputedPortfolioRow[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const buyingValue = Number.isFinite(row.manualBuyingValue)
      ? row.manualBuyingValue
      : 0;

    const stepAmounts: [number, number, number, number] = [
      (params.stepPercentages[0] * buyingValue) / 100,
      (params.stepPercentages[1] * buyingValue) / 100,
      (params.stepPercentages[2] * buyingValue) / 100,
      (params.stepPercentages[3] * buyingValue) / 100,
    ];

    const stepDrops: [number, number, number, number] = [0, 7, 15, 25];
    const entryPrice =
      row.entryPrice !== undefined &&
      Number.isFinite(row.entryPrice) &&
      row.entryPrice > 0
        ? row.entryPrice
        : 0;
    const stepPrices: [number, number, number, number] = [
      entryPrice * (1 - stepDrops[0] / 100),
      entryPrice * (1 - stepDrops[1] / 100),
      entryPrice * (1 - stepDrops[2] / 100),
      entryPrice * (1 - stepDrops[3] / 100),
    ];
    const stepShares: [number, number, number, number] = [
      stepPrices[0] > 0 ? stepAmounts[0] / stepPrices[0] : 0,
      stepPrices[1] > 0 ? stepAmounts[1] / stepPrices[1] : 0,
      stepPrices[2] > 0 ? stepAmounts[2] / stepPrices[2] : 0,
      stepPrices[3] > 0 ? stepAmounts[3] / stepPrices[3] : 0,
    ];

    const hiddenPresetSet = new Set(row.hiddenPresetSteps ?? []);
    const customSteps = row.customSteps ?? [];
    const validKeys = [
      ...([0, 1, 2, 3].filter((i) => !hiddenPresetSet.has(i)).map((i) => `preset:${i}`)),
      ...customSteps.map((cs) => `custom:${cs.id}`),
    ];
    const validSet = new Set(validKeys);
    const savedOrder = (row.stepOrder ?? []).filter((k) => validSet.has(k));
    const seen = new Set(savedOrder);
    const stepOrder = [
      ...savedOrder,
      ...validKeys.filter((k) => !seen.has(k)),
    ];
    const customBoughtValue = customSteps.reduce(
      (sum, cs) => sum + (cs.checked && Number.isFinite(cs.amount) ? cs.amount : 0),
      0
    );

    const boughtValue =
      (row.steps[0] && !hiddenPresetSet.has(0) ? stepAmounts[0] : 0) +
      (row.steps[1] && !hiddenPresetSet.has(1) ? stepAmounts[1] : 0) +
      (row.steps[2] && !hiddenPresetSet.has(2) ? stepAmounts[2] : 0) +
      (row.steps[3] && !hiddenPresetSet.has(3) ? stepAmounts[3] : 0) +
      customBoughtValue;

    const sellSteps =
      row.sellSteps !== undefined
        ? row.sellSteps
        : row.sellAmount !== null &&
            Number.isFinite(row.sellAmount) &&
            row.sellAmount > 0
          ? [
              {
                id: `sell_legacy_${row.id}`,
                label: '',
                amount: row.sellAmount,
                checked: true,
              },
            ]
          : [];

    const rawSellTotal = sellSteps.reduce(
      (sum, ss) => sum + (ss.checked && Number.isFinite(ss.amount) ? ss.amount : 0),
      0
    );
    const rawHasSell = rawSellTotal > 0;
    const status = row.status ?? (rawHasSell ? 'sold' : 'bought');
    const hasSell = status === 'sold' && rawHasSell;
    const sellAmountValue = hasSell ? rawSellTotal : 0;

    const buyMode = params.buyChargeMode ?? 'percent';
    const sellMode = params.sellChargeMode ?? 'percent';

    const buyCharges =
      boughtValue > 0
        ? buyMode === 'fixed'
          ? params.buyChargePercent
          : (params.buyChargePercent * boughtValue) / 100
        : 0;
    const sellCharges = hasSell
      ? sellMode === 'fixed'
        ? params.sellChargePercent
        : (params.sellChargePercent * sellAmountValue) / 100
      : 0;
    const totalCharges = sellCharges + buyCharges;
    const netProfitableAmount = hasSell ? sellAmountValue - totalCharges : 0;
    const netProfit = hasSell ? netProfitableAmount - boughtValue : 0;

    // Position & Exit Metrics (Shares, Blended Avg, Break-Even Bounce, +8% & Exact Exit)
    let totalShares = 0;
    let lowestFilledPrice = 0;
    let filledOrdersCount = 0;

    for (let s = 0; s < 4; s++) {
      if (row.steps[s] && !hiddenPresetSet.has(s)) {
        filledOrdersCount++;
        if (stepPrices[s] > 0) {
          totalShares += stepShares[s];
          lowestFilledPrice =
            lowestFilledPrice === 0
              ? stepPrices[s]
              : Math.min(lowestFilledPrice, stepPrices[s]);
        }
      }
    }
    for (const cs of customSteps) {
      if (cs.checked && Number.isFinite(cs.amount) && cs.amount > 0) {
        filledOrdersCount++;
        const p =
          cs.buyingPrice && Number.isFinite(cs.buyingPrice) && cs.buyingPrice > 0
            ? cs.buyingPrice
            : entryPrice;
        if (p > 0) {
          totalShares += cs.amount / p;
          lowestFilledPrice =
            lowestFilledPrice === 0 ? p : Math.min(lowestFilledPrice, p);
        }
      }
    }

    const avgEntryPrice = totalShares > 0 ? boughtValue / totalShares : 0;
    const breakEvenBouncePct =
      lowestFilledPrice > 0 && avgEntryPrice > 0
        ? ((avgEntryPrice - lowestFilledPrice) / lowestFilledPrice) * 100
        : 0;
    const target8PctPrice = avgEntryPrice * 1.08;
    const exactBreakEvenPrice =
      totalShares > 0
        ? sellMode === 'fixed'
          ? (boughtValue + buyCharges + params.sellChargePercent + 0.01 * filledOrdersCount + 0.02) / totalShares
          : (boughtValue + buyCharges + 0.01 * filledOrdersCount + 0.02) /
            (totalShares * Math.max(0.0001, 1 - params.sellChargePercent / 100))
        : 0;

    result.push({
      id: row.id,
      rowNumber: i + 1,
      ticker: row.ticker,
      status,
      assignedFromWallet: Boolean(row.assignedFromWallet),
      entryPrice,
      stepDrops,
      stepPrices,
      stepShares,
      filledStepsCount: filledOrdersCount,
      totalShares,
      avgEntryPrice,
      breakEvenBouncePct,
      target8PctPrice,
      exactBreakEvenPrice,
      customSteps,
      stepOrder,
      sellSteps,
      buyingValue,
      stepAmounts,
      steps: row.steps,
      boughtValue,
      buyCharges,
      sellCharges,
      totalCharges,
      sellAmount: row.sellAmount,
      sellAmountValue,
      netProfitableAmount,
      netProfit,
    });
  }

  return result;
}

export function computePortfolioTotals(
  computedRows: ComputedPortfolioRow[]
): PortfolioTotals {
  let totalBoughtValue = 0;
  let totalBuyCharges = 0;
  let totalSellCharges = 0;
  let totalCharges = 0;
  let totalSellAmount = 0;
  let totalNetProfitableAmount = 0;
  let totalNetProfit = 0;
  let soldBoughtValue = 0;
  let activeTradesCount = 0;

  for (const row of computedRows) {
    if (row.boughtValue > 0 || row.sellAmountValue > 0 || row.ticker.trim() !== '') {
      activeTradesCount++;
    }
    const hasSell = row.status === 'sold' && row.sellAmountValue > 0;
    totalBoughtValue += row.boughtValue;
    totalBuyCharges += row.buyCharges;
    totalSellCharges += row.sellCharges;
    totalCharges += row.totalCharges;
    totalSellAmount += row.sellAmountValue;
    totalNetProfitableAmount += row.netProfitableAmount;
    if (hasSell) {
      totalNetProfit += row.netProfit;
      soldBoughtValue += row.boughtValue;
    }
  }

  const roiPercent =
    soldBoughtValue > 0 ? (totalNetProfit / soldBoughtValue) * 100 : 0;

  return {
    totalBoughtValue,
    totalBuyCharges,
    totalSellCharges,
    totalCharges,
    totalSellAmount,
    totalNetProfitableAmount,
    totalNetProfit,
    activeTradesCount,
    roiPercent,
  };
}

/**
 * Computes Financial Wallet & Portfolio Wallet metrics for a single active workspace.
 */
export function computeWalletSummary(opts: {
  portfolio?: Pick<Portfolio, 'rows' | 'params'> | null;
  walletEntries: WalletEntry[];
  portfolioTransfers: PortfolioTransfer[];
  portfolioWithdrawals: PortfolioWithdrawal[];
  assets: AssetItem[];
  liabilities: LiabilityItem[];
}): WalletSummary {
  const {
    portfolio,
    walletEntries,
    portfolioTransfers,
    portfolioWithdrawals,
    assets,
    liabilities,
  } = opts;

  let manualDeposits = 0;
  let manualWithdrawals = 0;
  for (const w of walletEntries) {
    if (w.type === 'deposit') manualDeposits += w.amount;
    else manualWithdrawals += w.amount;
  }
  const manualNet = manualDeposits - manualWithdrawals;

  const assetsCredited = assets.reduce(
    (sum, a) => sum + a.amount * a.occurrencesCount,
    0
  );
  const liabilitiesDebited = liabilities.reduce(
    (sum, l) => sum + l.amount * l.occurrencesCount,
    0
  );

  let portfolioAllocated = 0;
  let assignedInOpenTrades = 0;
  let returnedFromSoldTrades = 0;
  let portfolioDeployed = 0;
  let portfolioProceeds = 0;
  let portfolioTotalProfits = 0;
  let portfolioWalletEarned = 0;

  if (portfolio) {
    const activeRows = computePortfolioRows(portfolio.rows, portfolio.params);
    for (const r of activeRows) {
      const isSold = r.status === 'sold';
      portfolioDeployed += r.boughtValue + r.buyCharges;
      if (isSold && r.sellAmountValue > 0) {
        portfolioProceeds += r.sellAmountValue - r.sellCharges;
        portfolioTotalProfits += r.netProfit;
      }

      if (r.assignedFromWallet) {
        portfolioAllocated += r.buyingValue;
        if (isSold) {
          const spent =
            r.sellAmountValue > 0 ? r.boughtValue : r.boughtValue + r.buyCharges;
          const unspent = Math.max(0, r.buyingValue - spent);
          returnedFromSoldTrades += unspent;
          if (r.sellAmountValue > 0) {
            portfolioWalletEarned += r.netProfitableAmount;
          }
        } else {
          assignedInOpenTrades += r.buyingValue;
        }
      } else if (isSold && r.sellAmountValue > 0) {
        portfolioWalletEarned += r.netProfit;
      }
    }
  }

  const portfolioTransfersIn = portfolioTransfers.reduce(
    (sum, pt) => sum + pt.amount,
    0
  );
  const portfolioTotalWithdrawn = portfolioWithdrawals.reduce(
    (sum, pw) => sum + pw.amount,
    0
  );
  const portfolioWalletBalance = Math.max(
    0,
    portfolioTransfersIn -
      portfolioAllocated +
      returnedFromSoldTrades +
      portfolioWalletEarned -
      portfolioTotalWithdrawn
  );

  const availableBalance =
    manualNet +
    assetsCredited -
    liabilitiesDebited -
    portfolioTransfersIn;

  const portfolioNetImpact = portfolioProceeds - portfolioDeployed;

  return {
    manualDeposits,
    manualWithdrawals,
    manualNet,
    assetsCredited,
    liabilitiesDebited,
    portfolioTransfersIn,
    assignedInOpenTrades,
    returnedFromSoldTrades,
    portfolioDeployed,
    portfolioProceeds,
    portfolioNetImpact,
    portfolioTotalProfits,
    portfolioTotalWithdrawn,
    portfolioWalletBalance,
    availableBalance,
  };
}

export function formatMoney(value: number, currency = '$'): string {
  const safe = Number.isFinite(value) ? value : 0;
  const formatted = Math.abs(safe).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-${currency}${formatted}` : `${currency}${formatted}`;
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function createEmptyRow(ticker = ''): PortfolioRowInput {
  return {
    id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ticker,
    manualBuyingValue: 0,
    steps: [false, false, false, false],
    sellAmount: null,
    status: 'bought',
  };
}

export const INITIAL_PORTFOLIOS: Portfolio[] = [];

export const TIMEFRAME_OPTIONS: {
  id: AccountTimeframe;
  label: string;
  shortLabel: string;
  periodsPerYear: number;
}[] = [
  { id: 'all', label: 'All', shortLabel: 'All', periodsPerYear: 1 },
  { id: 'daily', label: 'Daily', shortLabel: '1D', periodsPerYear: 365 },
  { id: 'weekly', label: 'Weekly', shortLabel: '1W', periodsPerYear: 52 },
  { id: 'monthly', label: 'Monthly', shortLabel: '1M', periodsPerYear: 12 },
  { id: 'half-yearly', label: 'Half-Yearly (6M)', shortLabel: '6M', periodsPerYear: 2 },
  { id: 'yearly', label: 'Yearly', shortLabel: '1Y', periodsPerYear: 1 },
];

export function convertTimeframeAmount(
  amount: number,
  from: EntryFrequency,
  to: AccountTimeframe
): number {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (to === 'all' || from === 'once' || from === to) return safe;
  const fromPeriods =
    TIMEFRAME_OPTIONS.find((t) => t.id === from)?.periodsPerYear ?? 12;
  const toPeriods =
    TIMEFRAME_OPTIONS.find((t) => t.id === to)?.periodsPerYear ?? 12;
  const annual = safe * fromPeriods;
  return annual / toPeriods;
}

export const INITIAL_ASSETS: AssetItem[] = [];

export const INITIAL_LIABILITIES: LiabilityItem[] = [];
