export type TabId = 'dashboard' | 'wallet' | 'accounts' | 'portfolio' | 'settings' | 'create-portfolio';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface EntryEditLog {
  id: string;
  editedAt: string;
  changes: string[];
}

export interface WalletEntry {
  id: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  note: string;
  timestamp: string;
  editHistory?: EntryEditLog[];
}

export interface PortfolioWithdrawal {
  id: string;
  amount: number;
  note: string;
  timestamp: string;
  editHistory?: EntryEditLog[];
}

export interface PortfolioTransfer {
  id: string;
  amount: number;
  note: string;
  timestamp: string;
  editHistory?: EntryEditLog[];
}

export interface WalletSummary {
  manualDeposits: number;
  manualWithdrawals: number;
  manualNet: number;
  assetsCredited: number;
  liabilitiesDebited: number;
  portfolioTransfersIn: number;
  assignedInOpenTrades: number;
  returnedFromSoldTrades: number;
  portfolioDeployed: number;
  portfolioProceeds: number;
  portfolioNetImpact: number;
  portfolioTotalProfits: number;
  portfolioTotalWithdrawn: number;
  portfolioWalletBalance: number;
  availableBalance: number;
}

export type AccountTimeframe = 'all' | 'daily' | 'weekly' | 'monthly' | 'half-yearly' | 'yearly';

export type EntryFrequency = 'once' | 'daily' | 'weekly' | 'monthly' | 'half-yearly' | 'yearly';

export interface EntrySchedule {
  time?: string; // "HH:mm" (24h) for daily, weekly, monthly, half-yearly, yearly
  dayOfWeek?: number; // 0 (Sun) - 6 (Sat) for weekly
  dayOfMonth?: number; // 1 - 31 for monthly, half-yearly, yearly
  monthOfYear?: number; // 1 (Jan) - 12 (Dec) for half-yearly, yearly
  timezoneOffsetMinutes?: number; // Date.getTimezoneOffset() at creation time
}

export interface AccountEntryEditLog {
  id: string;
  editedAt: string;
  changes: string[];
}

export interface AccountEntry {
  id: string;
  name: string;
  icon: string;
  amount: number;
  frequency: EntryFrequency;
  schedule: EntrySchedule;
  emailNotifications?: boolean;
  createdAt: string;
  lastProcessedAt: string | null;
  occurrencesCount: number;
  editHistory?: AccountEntryEditLog[];
}

export type AssetItem = AccountEntry;
export type LiabilityItem = AccountEntry;

export interface AccountTransaction {
  id: string;
  entryId: string;
  kind: 'credit' | 'debit';
  name: string;
  icon: string;
  amount: number;
  timestamp: string;
}

export type ChargeMode = 'percent' | 'fixed';

export interface PortfolioParams {
  stepPercentages: [number, number, number, number]; // D2, F2, H2, J2 (default 10, 20, 30, 40)
  buyChargePercent: number; // M2 (default 0.3) — percentage or exact currency amount depending on buyChargeMode
  sellChargePercent: number; // N2 (default 0.3) — percentage or exact currency amount depending on sellChargeMode
  buyChargeMode?: ChargeMode;
  sellChargeMode?: ChargeMode;
}

export type TradeStatus = 'bought' | 'hold' | 'sold';

export interface CustomBuyingStep {
  id: string;
  label: string;
  amount: number;
  buyingPrice?: number;
  checked: boolean;
}

export interface SellStep extends CustomBuyingStep {
  sellingPrice?: number;
}

export interface PortfolioRowInput {
  id: string;
  ticker: string; // Column B
  manualBuyingValue: number; // Column C
  entryPrice?: number; // Step 1 Entry Price P1 per share
  steps: [boolean, boolean, boolean, boolean]; // Columns D, F, H, J
  hiddenPresetSteps?: number[]; // Preset indices (0-3) removed by the user
  customSteps?: CustomBuyingStep[];
  stepOrder?: string[]; // e.g. ['preset:0', 'preset:1', 'preset:2', 'preset:3', 'custom:...']
  sellAmount: number | null; // Column P
  sellSteps?: SellStep[];
  status?: TradeStatus;
  assignedFromWallet?: boolean;
}

export interface ComputedPortfolioRow {
  id: string;
  rowNumber: number; // Spreadsheet-style row index (1-based trade row)
  ticker: string;
  status: TradeStatus;
  assignedFromWallet: boolean;
  entryPrice: number;
  stepDrops: [number, number, number, number]; // [0, 7, 15, 25]
  stepPrices: [number, number, number, number]; // [P1, P2, P3, P4]
  stepShares: [number, number, number, number]; // [S1, S2, S3, S4]
  filledStepsCount: number;
  totalShares: number;
  avgEntryPrice: number;
  breakEvenBouncePct: number;
  target8PctPrice: number;
  exactBreakEvenPrice: number;
  customSteps: CustomBuyingStep[];
  stepOrder: string[];
  sellSteps: SellStep[];
  buyingValue: number; // C
  stepAmounts: [number, number, number, number]; // E, G, I, K
  steps: [boolean, boolean, boolean, boolean]; // D, F, H, J
  boughtValue: number; // L
  buyCharges: number; // M
  sellCharges: number; // N
  totalCharges: number; // O
  sellAmount: number | null; // P (raw input)
  sellAmountValue: number; // P (numeric, 0 if null)
  netProfitableAmount: number; // Q
  netProfit: number; // R
}

export interface WorkspaceAccountsData {
  timeframe: AccountTimeframe;
  assets: AssetItem[];
  liabilities: LiabilityItem[];
  transactions: AccountTransaction[];
}

export interface WorkspaceWalletData {
  entries: WalletEntry[];
  portfolioTransfers: PortfolioTransfer[];
  portfolioWithdrawals: PortfolioWithdrawal[];
}

export interface Portfolio {
  id: string;
  name: string;
  currency: string;
  icon?: string;
  params: PortfolioParams;
  rows: PortfolioRowInput[];
  accounts?: WorkspaceAccountsData;
  wallet?: WorkspaceWalletData;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioTotals {
  totalBoughtValue: number;
  totalBuyCharges: number;
  totalSellCharges: number;
  totalCharges: number;
  totalSellAmount: number;
  totalNetProfitableAmount: number;
  totalNetProfit: number;
  activeTradesCount: number;
  roiPercent: number;
}
