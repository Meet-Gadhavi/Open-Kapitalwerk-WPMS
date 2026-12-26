import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AccountEntry,
  AccountEntryEditLog,
  AccountTimeframe,
  AccountTransaction,
  AssetItem,
  ComputedPortfolioRow,
  EntryFrequency,
  EntrySchedule,
  LiabilityItem,
  Portfolio,
  PortfolioParams,
  PortfolioRowInput,
  PortfolioTotals,
  PortfolioTransfer,
  PortfolioWithdrawal,
  TabId,
  UserProfile,
  WalletEntry,
  WalletSummary,
  WorkspaceAccountsData,
  WorkspaceWalletData,
} from '../types/pms';
import {
  DEFAULT_PORTFOLIO_PARAMS,
  INITIAL_ASSETS,
  INITIAL_LIABILITIES,
  INITIAL_PORTFOLIOS,
  computePortfolioRows,
  computePortfolioTotals,
  createEmptyRow,
} from '../utils/calculations';
import { collectDueOccurrences, formatScheduleSummary, getNextOccurrence } from '../utils/scheduler';
import { showPhoneNotification, subscribeToWebPush } from '../utils/phoneNotifications';

const EMPTY_PORTFOLIO_FALLBACK: Portfolio = {
  id: 'onboarding_placeholder',
  name: 'Portfolio',
  currency: '$',
  icon: 'briefcase',
  params: { ...DEFAULT_PORTFOLIO_PARAMS },
  rows: [],
  createdAt: '',
  updatedAt: '',
};

export interface NewAccountEntryInput {
  name: string;
  icon: string;
  amount: number;
  frequency: EntryFrequency;
  schedule: EntrySchedule;
  emailNotifications?: boolean;
}

interface PmsContextValue {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  portfolios: Portfolio[];
  activePortfolio: Portfolio;
  activePortfolioId: string;
  setActivePortfolioId: (id: string) => void;
  computedRows: ComputedPortfolioRow[];
  totals: PortfolioTotals;
  // Row actions
  addRow: (portfolioId?: string) => void;
  addTrade: (
    input: { ticker: string; amount: number; entryPrice?: number },
    portfolioId?: string
  ) => string;
  updateRow: (
    rowId: string,
    patch: Partial<PortfolioRowInput>,
    portfolioId?: string
  ) => void;
  toggleStep: (rowId: string, stepIndex: 0 | 1 | 2 | 3, portfolioId?: string) => void;
  deleteRow: (rowId: string, portfolioId?: string) => void;
  // Portfolio & Parameter actions
  createPortfolio: (
    name: string,
    currency?: string,
    icon?: string,
    params?: PortfolioParams
  ) => string;
  updatePortfolioMeta: (
    portfolioId: string,
    patch: { name?: string; currency?: string; icon?: string }
  ) => void;
  updatePortfolioParams: (
    portfolioId: string,
    patch: Partial<PortfolioParams>
  ) => void;
  resetPortfolioParams: (portfolioId: string) => void;
  deletePortfolio: (portfolioId: string) => void;
  // Accounts (Assets & Liabilities)
  accountsTimeframe: AccountTimeframe;
  setAccountsTimeframe: (tf: AccountTimeframe) => void;
  assets: AssetItem[];
  liabilities: LiabilityItem[];
  transactions: AccountTransaction[];
  addAsset: (item: NewAccountEntryInput) => void;
  updateAsset: (id: string, patch: NewAccountEntryInput) => void;
  deleteAsset: (id: string) => void;
  addLiability: (item: NewAccountEntryInput) => void;
  updateLiability: (id: string, patch: NewAccountEntryInput) => void;
  deleteLiability: (id: string) => void;
  // Wallet
  walletEntries: WalletEntry[];
  portfolioTransfers: PortfolioTransfer[];
  portfolioWithdrawals: PortfolioWithdrawal[];
  walletSummary: WalletSummary;
  addWalletEntry: (entry: { type: 'deposit' | 'withdraw'; amount: number; note: string }) => void;
  updateWalletEntry: (
    id: string,
    patch: { type: 'deposit' | 'withdraw'; amount: number; note: string }
  ) => void;
  deleteWalletEntry: (id: string) => void;
  transferToPortfolioWallet: (amount: number, note: string) => void;
  updatePortfolioTransfer: (id: string, patch: { amount: number; note: string }) => void;
  deletePortfolioTransfer: (id: string) => void;
  withdrawFromPortfolioWallet: (amount: number, note: string) => void;
  updatePortfolioWithdrawal: (id: string, patch: { amount: number; note: string }) => void;
  deletePortfolioWithdrawal: (id: string) => void;
  // Auth, Onboarding & Profile
  userProfile: UserProfile | null;
  authLoading: boolean;
  needsOnboarding: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateUserProfile: (payload: {
    name: string;
    email: string;
    oldPassword?: string;
    newPassword?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  deleteAccount: () => Promise<{ ok: boolean; error?: string }>;
  clearTabData: (tabs: Array<'portfolio' | 'accounts' | 'wallet' | 'settings'>) => void;
  completeOnboarding: (payload: {
    portfolioName: string;
    currency: string;
    icon: string;
    params: PortfolioParams;
    initialWalletDeposit?: number;
  }) => void;
  lastSavedAt: string | null;
  emailAlertsConfigured: boolean;
}

async function readJsonSafe<T>(res: Response): Promise<T | null> {
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.toLowerCase().includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function getUserCacheKey(userId: string): string {
  return `pms_user_${userId}_v1`;
}

function normalizeEntry(raw: Record<string, unknown>, fallbackIcon: string): AccountEntry {
  const nowIso = new Date().toISOString();
  return {
    id: typeof raw.id === 'string' ? raw.id : `entry_${Date.now()}`,
    name: typeof raw.name === 'string' ? raw.name : 'Untitled',
    icon: typeof raw.icon === 'string' ? raw.icon : fallbackIcon,
    amount: typeof raw.amount === 'number' && Number.isFinite(raw.amount) ? raw.amount : 0,
    frequency: (raw.frequency as EntryFrequency) ?? 'monthly',
    schedule:
      raw.schedule && typeof raw.schedule === 'object'
        ? (raw.schedule as EntrySchedule)
        : { time: '09:00', dayOfWeek: 1, dayOfMonth: 1, monthOfYear: 1 },
    emailNotifications: Boolean(raw.emailNotifications),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
    lastProcessedAt:
      typeof raw.lastProcessedAt === 'string' ? raw.lastProcessedAt : nowIso,
    occurrencesCount:
      typeof raw.occurrencesCount === 'number' ? raw.occurrencesCount : 1,
    editHistory: Array.isArray(raw.editHistory)
      ? (raw.editHistory as AccountEntryEditLog[])
      : [],
  };
}

const TAB_TO_PATH: Record<TabId, string> = {
  dashboard: '/dashboard',
  wallet: '/wallet',
  accounts: '/accounts',
  portfolio: '/portfolio',
  settings: '/settings',
  'create-portfolio': '/create-portfolio',
};

const PATH_TO_TAB: Record<string, TabId> = {
  '/': 'dashboard',
  '/dashboard': 'dashboard',
  '/wallet': 'wallet',
  '/accounts': 'accounts',
  '/portfolio': 'portfolio',
  '/settings': 'settings',
  '/create-portfolio': 'create-portfolio',
};

function getTabFromLocation(): TabId {
  if (typeof window === 'undefined') return 'dashboard';
  const clean = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_TAB[clean.toLowerCase()] ?? 'dashboard';
}

const PmsContext = createContext<PmsContextValue | null>(null);

export const PmsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [activeTab, setActiveTabState] = useState<TabId>(() => getTabFromLocation());

  const setActiveTab = useCallback((tab: TabId) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      const targetPath = TAB_TO_PATH[tab];
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      setActiveTabState(getTabFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [portfolios, setPortfolios] = useState<Portfolio[]>(INITIAL_PORTFOLIOS);
  const [activePortfolioId, setActivePortfolioIdState] = useState<string>('');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [emailAlertsConfigured, setEmailAlertsConfigured] = useState<boolean>(true);
  const [accountsTimeframe, setAccountsTimeframe] = useState<AccountTimeframe>('monthly');
  const [assets, setAssets] = useState<AssetItem[]>(INITIAL_ASSETS);
  const [liabilities, setLiabilities] = useState<LiabilityItem[]>(INITIAL_LIABILITIES);
  const [transactions, setTransactions] = useState<AccountTransaction[]>([]);
  const [walletEntries, setWalletEntries] = useState<WalletEntry[]>([]);
  const [portfolioTransfers, setPortfolioTransfers] = useState<PortfolioTransfer[]>([]);
  const [portfolioWithdrawals, setPortfolioWithdrawals] = useState<PortfolioWithdrawal[]>([]);
  const remoteReadyRef = useRef(false);

  const applyUserStatePayload = (data: {
    portfolios?: Portfolio[];
    activePortfolioId?: string;
    accounts?: {
      timeframe?: AccountTimeframe;
      assets?: Record<string, unknown>[];
      liabilities?: Record<string, unknown>[];
      transactions?: AccountTransaction[];
    } | null;
    wallet?: {
      entries?: WalletEntry[];
      portfolioTransfers?: PortfolioTransfer[];
      portfolioWithdrawals?: PortfolioWithdrawal[];
    } | null;
  }) => {
    const nextPortfolios = Array.isArray(data.portfolios) ? data.portfolios : [];
    const resolvedActiveId =
      data.activePortfolioId && nextPortfolios.some((p) => p.id === data.activePortfolioId)
        ? data.activePortfolioId
        : nextPortfolios[0]?.id ?? '';
    setPortfolios(nextPortfolios);
    setActivePortfolioIdState(resolvedActiveId);

    const activeWs = nextPortfolios.find((p) => p.id === resolvedActiveId);
    const sourceAccounts = activeWs?.accounts ?? data.accounts;
    const sourceWallet = activeWs?.wallet ?? data.wallet;

    setAccountsTimeframe(sourceAccounts?.timeframe ?? 'monthly');
    setAssets(
      Array.isArray(sourceAccounts?.assets)
        ? sourceAccounts!.assets!.map((a) => normalizeEntry(a as unknown as Record<string, unknown>, 'bank'))
        : INITIAL_ASSETS
    );
    setLiabilities(
      Array.isArray(sourceAccounts?.liabilities)
        ? sourceAccounts!.liabilities!.map((l) => normalizeEntry(l as unknown as Record<string, unknown>, 'home'))
        : INITIAL_LIABILITIES
    );
    setTransactions(
      Array.isArray(sourceAccounts?.transactions) ? sourceAccounts!.transactions! : []
    );
    setWalletEntries(
      Array.isArray(sourceWallet?.entries) ? sourceWallet!.entries! : []
    );
    setPortfolioTransfers(
      Array.isArray(sourceWallet?.portfolioTransfers)
        ? sourceWallet!.portfolioTransfers!
        : []
    );
    setPortfolioWithdrawals(
      Array.isArray(sourceWallet?.portfolioWithdrawals)
        ? sourceWallet!.portfolioWithdrawals!
        : []
    );
  };

  const resetAllWorkspaceState = () => {
    setPortfolios([]);
    setActivePortfolioIdState('');
    setAccountsTimeframe('monthly');
    setAssets(INITIAL_ASSETS);
    setLiabilities(INITIAL_LIABILITIES);
    setTransactions([]);
    setWalletEntries([]);
    setPortfolioTransfers([]);
    setPortfolioWithdrawals([]);
    setActiveTab('dashboard');
  };

  // Check active session (/api/auth/me) and hydrate user-scoped state (/api/state) on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const meRes = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!meRes.ok) {
          return;
        }
        const meData = await readJsonSafe<{ user?: UserProfile | null }>(meRes);
        if (!meData || cancelled) return;

        if (!meData.user) {
          setUserProfile(null);
          resetAllWorkspaceState();
          return;
        }

        setUserProfile(meData.user);

        const stateRes = await fetch('/api/state', { cache: 'no-store' });
        if (cancelled) return;
        if (stateRes.ok) {
          const stateData = await stateRes.json();
          if (!cancelled) {
            applyUserStatePayload(stateData);
          }
        } else {
          // Fallback to per-user local cache if offline
          try {
            const cached = localStorage.getItem(getUserCacheKey(meData.user.id));
            if (cached) applyUserStatePayload(JSON.parse(cached));
          } catch {
            // ignore
          }
        }
      } catch {
        // ignore network errors
      } finally {
        if (!cancelled) {
          remoteReadyRef.current = true;
          setAuthLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/notifications/status', { cache: 'no-store' })
      .then((res) => (res.ok ? readJsonSafe<{ emailAlertsConfigured?: boolean }>(res) : null))
      .then((data) => {
        if (!cancelled && data && typeof data.emailAlertsConfigured === 'boolean') {
          setEmailAlertsConfigured(data.emailAlertsConfigured);
        }
      })
      .catch(() => {
        // ignore status probe failure
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced sync to Cloudflare D1 (/api/state) whenever authenticated user's state changes
  useEffect(() => {
    if (!remoteReadyRef.current || !userProfile) return;

    const currentAccounts: WorkspaceAccountsData = {
      timeframe: accountsTimeframe,
      assets,
      liabilities,
      transactions,
    };
    const currentWallet: WorkspaceWalletData = {
      entries: walletEntries,
      portfolioTransfers,
      portfolioWithdrawals,
    };
    const resolvedId = portfolios.some((p) => p.id === activePortfolioId)
      ? activePortfolioId
      : portfolios[0]?.id ?? '';
    const syncedPortfolios = portfolios.map((p) =>
      p.id === resolvedId
        ? { ...p, accounts: currentAccounts, wallet: currentWallet }
        : p
    );

    const payload = {
      portfolios: syncedPortfolios,
      activePortfolioId: resolvedId,
      accounts: currentAccounts,
      wallet: currentWallet,
    };

    try {
      localStorage.setItem(getUserCacheKey(userProfile.id), JSON.stringify(payload));
      setLastSavedAt(new Date().toLocaleTimeString());
    } catch {
      // ignore storage quota errors
    }

    const timer = window.setTimeout(() => {
      fetch('/api/state', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {
        // Silent fallback to per-user local cache
      });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    userProfile,
    portfolios,
    activePortfolioId,
    accountsTimeframe,
    assets,
    liabilities,
    transactions,
    walletEntries,
    portfolioTransfers,
    portfolioWithdrawals,
  ]);

  // Ensure activePortfolioId always points to an existing portfolio
  const activePortfolio = useMemo(() => {
    return (
      portfolios.find((p) => p.id === activePortfolioId) ??
      portfolios[0] ??
      EMPTY_PORTFOLIO_FALLBACK
    );
  }, [portfolios, activePortfolioId]);

  const needsOnboarding = Boolean(userProfile) && portfolios.length === 0;

  useEffect(() => {
    if (portfolios.length > 0 && activePortfolio.id !== activePortfolioId) {
      setActivePortfolioId(activePortfolio.id);
    }
  }, [portfolios.length, activePortfolio.id, activePortfolioId]);

  // Live scheduler: checks recurring Assets (credit) & Liabilities (debit) every 15s
  useEffect(() => {
    const runScheduler = () => {
      const now = new Date();
      const newTx: AccountTransaction[] = [];

      setAssets((prev) => {
        let changed = false;
        const next = prev.map((entry) => {
          if (entry.emailNotifications && entry.frequency !== 'once') {
            const upcoming = getNextOccurrence(entry.frequency, entry.schedule, now);
            if (upcoming) {
              const diffMs = upcoming.getTime() - now.getTime();
              if (diffMs > 0 && diffMs <= 8 * 60 * 60 * 1000) {
                const remKey = `kw_phone_rem_${entry.id}_${upcoming.toISOString()}`;
                try {
                  if (!window.localStorage.getItem(remKey)) {
                    window.localStorage.setItem(remKey, '1');
                    void showPhoneNotification({
                      title: `Upcoming Credit in ~8h: ${entry.name}`,
                      body: `${activePortfolio.currency}${entry.amount.toFixed(2)} will be credited at ${entry.schedule.time ?? 'scheduled time'}.`,
                      tag: remKey,
                      url: '/accounts',
                    });
                  }
                } catch {
                  // ignore storage errors
                }
              }
            }
          }

          const due = collectDueOccurrences(entry, now);
          if (due.length === 0) return entry;
          changed = true;
          due.forEach((ts, idx) => {
            newTx.push({
              id: `tx_${Date.now()}_${entry.id}_${idx}`,
              entryId: entry.id,
              kind: 'credit',
              name: entry.name,
              icon: entry.icon,
              amount: entry.amount,
              timestamp: ts,
            });
          });
          if (entry.emailNotifications) {
            void showPhoneNotification({
              title: `Asset Credited: ${entry.name}`,
              body: `+${activePortfolio.currency}${entry.amount.toFixed(2)} credited to your Accounts & Wallet.`,
              tag: `kw_credit_${entry.id}_${due[due.length - 1]}`,
              url: '/accounts',
            });
          }
          return {
            ...entry,
            lastProcessedAt: due[due.length - 1],
            occurrencesCount: entry.occurrencesCount + due.length,
          };
        });
        return changed ? next : prev;
      });

      setLiabilities((prev) => {
        let changed = false;
        const next = prev.map((entry) => {
          if (entry.emailNotifications && entry.frequency !== 'once') {
            const upcoming = getNextOccurrence(entry.frequency, entry.schedule, now);
            if (upcoming) {
              const diffMs = upcoming.getTime() - now.getTime();
              if (diffMs > 0 && diffMs <= 8 * 60 * 60 * 1000) {
                const remKey = `kw_phone_rem_${entry.id}_${upcoming.toISOString()}`;
                try {
                  if (!window.localStorage.getItem(remKey)) {
                    window.localStorage.setItem(remKey, '1');
                    void showPhoneNotification({
                      title: `Upcoming Debit in ~8h: ${entry.name}`,
                      body: `${activePortfolio.currency}${entry.amount.toFixed(2)} will be debited at ${entry.schedule.time ?? 'scheduled time'}.`,
                      tag: remKey,
                      url: '/accounts',
                    });
                  }
                } catch {
                  // ignore storage errors
                }
              }
            }
          }

          const due = collectDueOccurrences(entry, now);
          if (due.length === 0) return entry;
          changed = true;
          due.forEach((ts, idx) => {
            newTx.push({
              id: `tx_${Date.now()}_${entry.id}_${idx}`,
              entryId: entry.id,
              kind: 'debit',
              name: entry.name,
              icon: entry.icon,
              amount: entry.amount,
              timestamp: ts,
            });
          });
          if (entry.emailNotifications) {
            void showPhoneNotification({
              title: `Liability Debited: ${entry.name}`,
              body: `-${activePortfolio.currency}${entry.amount.toFixed(2)} debited from your Accounts & Wallet.`,
              tag: `kw_debit_${entry.id}_${due[due.length - 1]}`,
              url: '/accounts',
            });
          }
          return {
            ...entry,
            lastProcessedAt: due[due.length - 1],
            occurrencesCount: entry.occurrencesCount + due.length,
          };
        });
        return changed ? next : prev;
      });

      if (newTx.length > 0) {
        setTransactions((prev) => [...newTx.reverse(), ...prev].slice(0, 200));
      }
    };

    runScheduler();
    const timer = window.setInterval(runScheduler, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Sync Web Push subscription automatically when user is authenticated and permission is already granted
  useEffect(() => {
    if (!userProfile) return;
    void subscribeToWebPush();
  }, [userProfile]);

  const computedRows = useMemo(
    () => computePortfolioRows(activePortfolio.rows, activePortfolio.params),
    [activePortfolio.rows, activePortfolio.params]
  );

  const totals = useMemo(
    () => computePortfolioTotals(computedRows),
    [computedRows]
  );

  const mutatePortfolio = (
    targetId: string,
    updater: (p: Portfolio) => Portfolio
  ) => {
    setPortfolios((prev) =>
      prev.map((p) =>
        p.id === targetId
          ? { ...updater(p), updatedAt: new Date().toISOString() }
          : p
      )
    );
  };

  const addRow = (portfolioId = activePortfolio.id) => {
    mutatePortfolio(portfolioId, (p) => ({
      ...p,
      rows: [...p.rows, createEmptyRow()],
    }));
  };

  const addTrade = (
    input: { ticker: string; amount: number; entryPrice?: number },
    portfolioId = activePortfolio.id
  ): string => {
    const newRow = {
      ...createEmptyRow(input.ticker.trim().toUpperCase()),
      manualBuyingValue: Number.isFinite(input.amount) ? input.amount : 0,
      entryPrice:
        input.entryPrice !== undefined &&
        Number.isFinite(input.entryPrice) &&
        input.entryPrice > 0
          ? input.entryPrice
          : undefined,
      status: 'bought' as const,
      assignedFromWallet: true,
    };
    mutatePortfolio(portfolioId, (p) => ({
      ...p,
      rows: [...p.rows, newRow],
    }));
    return newRow.id;
  };

  const updateRow = (
    rowId: string,
    patch: Partial<PortfolioRowInput>,
    portfolioId = activePortfolio.id
  ) => {
    mutatePortfolio(portfolioId, (p) => ({
      ...p,
      rows: p.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
    }));
  };

  const toggleStep = (
    rowId: string,
    stepIndex: 0 | 1 | 2 | 3,
    portfolioId = activePortfolio.id
  ) => {
    mutatePortfolio(portfolioId, (p) => ({
      ...p,
      rows: p.rows.map((r) => {
        if (r.id !== rowId) return r;
        const nextSteps: [boolean, boolean, boolean, boolean] = [...r.steps];
        nextSteps[stepIndex] = !nextSteps[stepIndex];
        return { ...r, steps: nextSteps };
      }),
    }));
  };

  const deleteRow = (rowId: string, portfolioId = activePortfolio.id) => {
    mutatePortfolio(portfolioId, (p) => ({
      ...p,
      rows: p.rows.filter((r) => r.id !== rowId),
    }));
  };

  const loadWorkspaceData = (ws?: Portfolio) => {
    const acc = ws?.accounts;
    const wal = ws?.wallet;
    setAccountsTimeframe(acc?.timeframe ?? 'monthly');
    setAssets(
      Array.isArray(acc?.assets)
        ? acc!.assets.map((a) => normalizeEntry(a as unknown as Record<string, unknown>, 'bank'))
        : []
    );
    setLiabilities(
      Array.isArray(acc?.liabilities)
        ? acc!.liabilities.map((l) => normalizeEntry(l as unknown as Record<string, unknown>, 'home'))
        : []
    );
    setTransactions(Array.isArray(acc?.transactions) ? acc!.transactions : []);
    setWalletEntries(Array.isArray(wal?.entries) ? wal!.entries : []);
    setPortfolioTransfers(Array.isArray(wal?.portfolioTransfers) ? wal!.portfolioTransfers : []);
    setPortfolioWithdrawals(Array.isArray(wal?.portfolioWithdrawals) ? wal!.portfolioWithdrawals : []);
  };

  const setActivePortfolioId = (nextId: string) => {
    if (nextId === activePortfolioId) return;
    const currentAccounts: WorkspaceAccountsData = {
      timeframe: accountsTimeframe,
      assets,
      liabilities,
      transactions,
    };
    const currentWallet: WorkspaceWalletData = {
      entries: walletEntries,
      portfolioTransfers,
      portfolioWithdrawals,
    };
    const updatedList = portfolios.map((p) =>
      p.id === activePortfolioId
        ? { ...p, accounts: currentAccounts, wallet: currentWallet }
        : p
    );
    const target = updatedList.find((p) => p.id === nextId);
    setPortfolios(updatedList);
    setActivePortfolioIdState(nextId);
    loadWorkspaceData(target);
  };

  const createPortfolio = (
    name: string,
    currency = '$',
    icon = 'briefcase',
    params?: PortfolioParams
  ): string => {
    const newId = `portfolio_${Date.now()}`;
    const now = new Date().toISOString();
    const emptyAccounts: WorkspaceAccountsData = {
      timeframe: 'monthly',
      assets: [],
      liabilities: [],
      transactions: [],
    };
    const emptyWallet: WorkspaceWalletData = {
      entries: [],
      portfolioTransfers: [],
      portfolioWithdrawals: [],
    };
    const newPortfolio: Portfolio = {
      id: newId,
      name: name.trim() || 'New Workspace',
      currency,
      icon,
      params: params
        ? { ...params, stepPercentages: [...params.stepPercentages] }
        : { ...DEFAULT_PORTFOLIO_PARAMS },
      rows: [],
      accounts: emptyAccounts,
      wallet: emptyWallet,
      createdAt: now,
      updatedAt: now,
    };

    const currentAccounts: WorkspaceAccountsData = {
      timeframe: accountsTimeframe,
      assets,
      liabilities,
      transactions,
    };
    const currentWallet: WorkspaceWalletData = {
      entries: walletEntries,
      portfolioTransfers,
      portfolioWithdrawals,
    };

    setPortfolios((prev) => [
      ...prev.map((p) =>
        p.id === activePortfolioId
          ? { ...p, accounts: currentAccounts, wallet: currentWallet }
          : p
      ),
      newPortfolio,
    ]);
    setActivePortfolioIdState(newId);
    loadWorkspaceData(newPortfolio);
    return newId;
  };

  const updatePortfolioMeta = (
    portfolioId: string,
    patch: { name?: string; currency?: string; icon?: string }
  ) => {
    mutatePortfolio(portfolioId, (p) => ({
      ...p,
      ...patch,
    }));
  };

  const updatePortfolioParams = (
    portfolioId: string,
    patch: Partial<PortfolioParams>
  ) => {
    mutatePortfolio(portfolioId, (p) => ({
      ...p,
      params: {
        ...p.params,
        ...patch,
      },
    }));
  };

  const resetPortfolioParams = (portfolioId: string) => {
    mutatePortfolio(portfolioId, (p) => ({
      ...p,
      params: { ...DEFAULT_PORTFOLIO_PARAMS },
    }));
  };

  const deletePortfolio = (portfolioId: string) => {
    setPortfolios((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((p) => p.id !== portfolioId);
      if (activePortfolioId === portfolioId && filtered.length > 0) {
        setActivePortfolioIdState(filtered[0].id);
        loadWorkspaceData(filtered[0]);
      }
      return filtered;
    });
  };

  const addAsset = (item: NewAccountEntryInput) => {
    const nowIso = new Date().toISOString();
    const id = `asset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const isOnce = item.frequency === 'once';
    const newEntry: AssetItem = {
      id,
      name: item.name.trim(),
      icon: item.icon,
      amount: item.amount,
      frequency: item.frequency,
      schedule: item.schedule,
      emailNotifications: Boolean(item.emailNotifications),
      createdAt: nowIso,
      lastProcessedAt: nowIso,
      occurrencesCount: isOnce ? 1 : 0,
    };
    setAssets((prev) => [...prev, newEntry]);
    if (isOnce) {
      setTransactions((prev) => [
        {
          id: `tx_${Date.now()}_${id}`,
          entryId: id,
          kind: 'credit',
          name: newEntry.name,
          icon: newEntry.icon,
          amount: newEntry.amount,
          timestamp: nowIso,
        },
        ...prev,
      ]);
      if (newEntry.emailNotifications) {
        void showPhoneNotification({
          title: `Asset Credited: ${newEntry.name}`,
          body: `+${activePortfolio.currency}${newEntry.amount.toFixed(2)} credited to your Accounts & Wallet.`,
          tag: `kw_credit_once_${id}`,
          url: '/accounts',
        });
        void fetch('/api/notifications/send-once', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            entryId: id,
            kind: 'credit',
            name: newEntry.name,
            amount: newEntry.amount,
            currency: activePortfolio.currency,
          }),
        }).catch(() => {});
      }
    }
  };

  const buildUpdatedEntry = (
    prev: AccountEntry,
    patch: NewAccountEntryInput
  ): AccountEntry => {
    const cleanName = patch.name.trim();
    const changes: string[] = [];
    if (prev.name !== cleanName) {
      changes.push(`Name: "${prev.name}" → "${cleanName}"`);
    }
    if (prev.amount !== patch.amount) {
      changes.push(
        `Amount: ${activePortfolio.currency}${prev.amount.toFixed(2)} → ${activePortfolio.currency}${patch.amount.toFixed(2)}`
      );
    }
    const prevRule = formatScheduleSummary(prev.frequency, prev.schedule);
    const nextRule = formatScheduleSummary(patch.frequency, patch.schedule);
    if (prev.frequency !== patch.frequency || prevRule !== nextRule) {
      changes.push(`Schedule: ${prevRule} → ${nextRule}`);
    }
    if (prev.icon !== patch.icon) {
      changes.push(`Icon updated (${prev.icon} → ${patch.icon})`);
    }
    const prevAlert = Boolean(prev.emailNotifications);
    const nextAlert = Boolean(patch.emailNotifications);
    if (prevAlert !== nextAlert) {
      changes.push(`Email & Phone Alerts: ${prevAlert ? 'On' : 'Off'} → ${nextAlert ? 'On' : 'Off'}`);
    }

    const nextHistory =
      changes.length > 0
        ? [
            {
              id: `edit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              editedAt: new Date().toISOString(),
              changes,
            },
            ...(prev.editHistory ?? []),
          ]
        : prev.editHistory ?? [];

    return {
      ...prev,
      name: cleanName,
      icon: patch.icon,
      amount: patch.amount,
      frequency: patch.frequency,
      schedule: patch.schedule,
      emailNotifications: nextAlert,
      editHistory: nextHistory,
    };
  };

  const updateAsset = (id: string, patch: NewAccountEntryInput) => {
    setAssets((prev) =>
      prev.map((a) => (a.id === id ? buildUpdatedEntry(a, patch) : a))
    );
  };

  const deleteAsset = (id: string) => {
    setAssets((prev) => prev.filter((a) => a.id !== id));
  };

  const addLiability = (item: NewAccountEntryInput) => {
    const nowIso = new Date().toISOString();
    const id = `liab_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const isOnce = item.frequency === 'once';
    const newEntry: LiabilityItem = {
      id,
      name: item.name.trim(),
      icon: item.icon,
      amount: item.amount,
      frequency: item.frequency,
      schedule: item.schedule,
      emailNotifications: Boolean(item.emailNotifications),
      createdAt: nowIso,
      lastProcessedAt: nowIso,
      occurrencesCount: isOnce ? 1 : 0,
    };
    setLiabilities((prev) => [...prev, newEntry]);
    if (isOnce) {
      setTransactions((prev) => [
        {
          id: `tx_${Date.now()}_${id}`,
          entryId: id,
          kind: 'debit',
          name: newEntry.name,
          icon: newEntry.icon,
          amount: newEntry.amount,
          timestamp: nowIso,
        },
        ...prev,
      ]);
      if (newEntry.emailNotifications) {
        void showPhoneNotification({
          title: `Liability Debited: ${newEntry.name}`,
          body: `-${activePortfolio.currency}${newEntry.amount.toFixed(2)} debited from your Accounts & Wallet.`,
          tag: `kw_debit_once_${id}`,
          url: '/accounts',
        });
        void fetch('/api/notifications/send-once', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            entryId: id,
            kind: 'debit',
            name: newEntry.name,
            amount: newEntry.amount,
            currency: activePortfolio.currency,
          }),
        }).catch(() => {});
      }
    }
  };

  const updateLiability = (id: string, patch: NewAccountEntryInput) => {
    setLiabilities((prev) =>
      prev.map((l) => (l.id === id ? buildUpdatedEntry(l, patch) : l))
    );
  };

  const deleteLiability = (id: string) => {
    setLiabilities((prev) => prev.filter((l) => l.id !== id));
  };

  const addWalletEntry = (entry: {
    type: 'deposit' | 'withdraw';
    amount: number;
    note: string;
  }) => {
    const cleanAmount = Number.isFinite(entry.amount) ? Math.max(0, entry.amount) : 0;
    if (cleanAmount <= 0) return;
    const newItem: WalletEntry = {
      id: `wal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: entry.type,
      amount: cleanAmount,
      note: entry.note.trim() || (entry.type === 'deposit' ? 'Wallet Deposit' : 'Wallet Withdrawal'),
      timestamp: new Date().toISOString(),
    };
    setWalletEntries((prev) => [newItem, ...prev]);
  };

  const updateWalletEntry = (
    id: string,
    patch: { type: 'deposit' | 'withdraw'; amount: number; note: string }
  ) => {
    const cleanAmount = Number.isFinite(patch.amount) ? Math.max(0, patch.amount) : 0;
    if (cleanAmount <= 0) return;
    const cleanNote =
      patch.note.trim() ||
      (patch.type === 'deposit' ? 'Wallet Deposit' : 'Wallet Withdrawal');
    setWalletEntries((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const changes: string[] = [];
        if (w.type !== patch.type) {
          changes.push(
            `Type: ${w.type === 'deposit' ? 'Deposit' : 'Withdrawal'} → ${
              patch.type === 'deposit' ? 'Deposit' : 'Withdrawal'
            }`
          );
        }
        if (w.amount !== cleanAmount) {
          changes.push(
            `Amount: ${activePortfolio.currency}${w.amount.toFixed(2)} → ${activePortfolio.currency}${cleanAmount.toFixed(2)}`
          );
        }
        if (w.note !== cleanNote) {
          changes.push(`Note: "${w.note}" → "${cleanNote}"`);
        }
        const nextHistory =
          changes.length > 0
            ? [
                {
                  id: `edit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  editedAt: new Date().toISOString(),
                  changes,
                },
                ...(w.editHistory ?? []),
              ]
            : w.editHistory ?? [];
        return {
          ...w,
          type: patch.type,
          amount: cleanAmount,
          note: cleanNote,
          editHistory: nextHistory,
        };
      })
    );
  };

  const deleteWalletEntry = (id: string) => {
    setWalletEntries((prev) => prev.filter((w) => w.id !== id));
  };

  const walletSummary = useMemo<WalletSummary>(() => {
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

    for (const p of portfolios) {
      const rows = computePortfolioRows(p.rows, p.params);
      for (const r of rows) {
        const isSold = r.status === 'sold';
        portfolioDeployed += r.boughtValue + r.buyCharges;
        if (isSold && r.sellAmountValue > 0) {
          portfolioProceeds += r.sellAmountValue - r.sellCharges;
          portfolioTotalProfits += r.netProfit;
        }

        if (r.assignedFromWallet) {
          portfolioAllocated += r.buyingValue;
          if (isSold) {
            const spent = r.boughtValue + r.buyCharges;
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
  }, [walletEntries, portfolioTransfers, portfolioWithdrawals, assets, liabilities, portfolios]);

  const transferToPortfolioWallet = (amount: number, note: string) => {
    const cleanAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
    if (cleanAmount <= 0 || cleanAmount > walletSummary.availableBalance + 0.001) {
      return;
    }
    setPortfolioTransfers((prev) => [
      {
        id: `pt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        amount: cleanAmount,
        note: note.trim() || 'Transfer to Portfolio Wallet',
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const updatePortfolioTransfer = (
    id: string,
    patch: { amount: number; note: string }
  ) => {
    const cleanAmount = Number.isFinite(patch.amount) ? Math.max(0, patch.amount) : 0;
    if (cleanAmount <= 0) return;
    const cleanNote = patch.note.trim() || 'Transfer to Portfolio Wallet';
    setPortfolioTransfers((prev) =>
      prev.map((pt) => {
        if (pt.id !== id) return pt;
        const changes: string[] = [];
        if (pt.amount !== cleanAmount) {
          changes.push(
            `Amount: ${activePortfolio.currency}${pt.amount.toFixed(2)} → ${activePortfolio.currency}${cleanAmount.toFixed(2)}`
          );
        }
        if (pt.note !== cleanNote) {
          changes.push(`Note: "${pt.note}" → "${cleanNote}"`);
        }
        const nextHistory =
          changes.length > 0
            ? [
                {
                  id: `edit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  editedAt: new Date().toISOString(),
                  changes,
                },
                ...(pt.editHistory ?? []),
              ]
            : pt.editHistory ?? [];
        return { ...pt, amount: cleanAmount, note: cleanNote, editHistory: nextHistory };
      })
    );
  };

  const deletePortfolioTransfer = (id: string) => {
    setPortfolioTransfers((prev) => prev.filter((pt) => pt.id !== id));
  };

  const withdrawFromPortfolioWallet = (amount: number, note: string) => {
    const cleanAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
    if (cleanAmount <= 0 || cleanAmount > walletSummary.portfolioWalletBalance + 0.001) {
      return;
    }
    const nowIso = new Date().toISOString();
    const label = note.trim() || 'Portfolio Profit Withdrawal';
    setPortfolioWithdrawals((prev) => [
      {
        id: `pw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        amount: cleanAmount,
        note: label,
        timestamp: nowIso,
      },
      ...prev,
    ]);
    // Credit directly to Accounts -> Assets (which also credits Main Wallet)
    addAsset({
      name: label,
      icon: 'money-bag',
      amount: cleanAmount,
      frequency: 'once',
      schedule: {},
    });
  };

  const updatePortfolioWithdrawal = (
    id: string,
    patch: { amount: number; note: string }
  ) => {
    const cleanAmount = Number.isFinite(patch.amount) ? Math.max(0, patch.amount) : 0;
    if (cleanAmount <= 0) return;
    const cleanNote = patch.note.trim() || 'Portfolio Profit Withdrawal';
    setPortfolioWithdrawals((prev) =>
      prev.map((pw) => {
        if (pw.id !== id) return pw;
        const changes: string[] = [];
        if (pw.amount !== cleanAmount) {
          changes.push(
            `Amount: ${activePortfolio.currency}${pw.amount.toFixed(2)} → ${activePortfolio.currency}${cleanAmount.toFixed(2)}`
          );
        }
        if (pw.note !== cleanNote) {
          changes.push(`Note: "${pw.note}" → "${cleanNote}"`);
        }
        const nextHistory =
          changes.length > 0
            ? [
                {
                  id: `edit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  editedAt: new Date().toISOString(),
                  changes,
                },
                ...(pw.editHistory ?? []),
              ]
            : pw.editHistory ?? [];
        return { ...pw, amount: cleanAmount, note: cleanNote, editHistory: nextHistory };
      })
    );
  };

  const deletePortfolioWithdrawal = (id: string) => {
    setPortfolioWithdrawals((prev) => prev.filter((pw) => pw.id !== id));
  };

  const login = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await readJsonSafe<{ user?: UserProfile; error?: string }>(res);
      if (!res.ok || !data?.user) {
        return {
          ok: false,
          error:
            data?.error ??
            (res.status === 503
              ? 'Local WPMS backend (port 8787) is not running. Start it via your Desktop shortcut or start-local.bat.'
              : `Sign in failed (HTTP ${res.status}).`),
        };
      }

      remoteReadyRef.current = false;
      setUserProfile(data.user);

      const stateRes = await fetch('/api/state', { cache: 'no-store' });
      const stateData = stateRes.ok ? await readJsonSafe<Record<string, unknown>>(stateRes) : null;
      if (stateData) {
        applyUserStatePayload(stateData);
      } else {
        resetAllWorkspaceState();
      }
      remoteReadyRef.current = true;
      setActiveTab('dashboard');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  };

  const register = async (
    name: string,
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await readJsonSafe<{ user?: UserProfile; error?: string }>(res);
      if (!res.ok || !data?.user) {
        return {
          ok: false,
          error:
            data?.error ??
            (res.status === 503
              ? 'Local WPMS backend (port 8787) is not running. Start it via your Desktop shortcut or start-local.bat.'
              : `Registration failed (HTTP ${res.status}).`),
        };
      }

      remoteReadyRef.current = false;
      resetAllWorkspaceState();
      setUserProfile(data.user);
      remoteReadyRef.current = true;
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  };

  const logout = async () => {
    remoteReadyRef.current = false;
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setUserProfile(null);
    resetAllWorkspaceState();
  };

  const updateUserProfile = async (payload: {
    name: string;
    email: string;
    oldPassword?: string;
    newPassword?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: UserProfile; error?: string };
      if (!res.ok || !data.user) {
        return { ok: false, error: data.error ?? 'Failed to update profile.' };
      }
      setUserProfile(data.user);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  };

  const deleteAccount = async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/account', { method: 'DELETE' });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error ?? 'Failed to delete account.' };
      }
      remoteReadyRef.current = false;
      setUserProfile(null);
      resetAllWorkspaceState();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error. Please try again.' };
    }
  };

  const clearTabData = (
    tabs: Array<'portfolio' | 'accounts' | 'wallet' | 'settings'>
  ) => {
    const set = new Set(tabs);
    if (set.has('portfolio')) {
      setPortfolios((prev) =>
        prev.map((p) => ({
          ...p,
          rows: [],
          updatedAt: new Date().toISOString(),
        }))
      );
    }
    if (set.has('accounts')) {
      setAssets([]);
      setLiabilities([]);
      setTransactions([]);
    }
    if (set.has('wallet')) {
      setWalletEntries([]);
      setPortfolioTransfers([]);
      setPortfolioWithdrawals([]);
    }
    if (set.has('settings')) {
      setPortfolios((prev) =>
        prev.map((p) => ({
          ...p,
          params: { ...DEFAULT_PORTFOLIO_PARAMS },
          updatedAt: new Date().toISOString(),
        }))
      );
    }
  };

  const completeOnboarding = (payload: {
    portfolioName: string;
    currency: string;
    icon: string;
    params: PortfolioParams;
    initialWalletDeposit?: number;
  }) => {
    const nowIso = new Date().toISOString();
    const newId = `portfolio_${Date.now()}`;
    const initialWalletEntries: WalletEntry[] =
      payload.initialWalletDeposit &&
      Number.isFinite(payload.initialWalletDeposit) &&
      payload.initialWalletDeposit > 0
        ? [
            {
              id: `wal_init_${Date.now()}`,
              type: 'deposit',
              amount: payload.initialWalletDeposit,
              note: 'Initial Financial Wallet Deposit',
              timestamp: nowIso,
            },
          ]
        : [];

    const firstPortfolio: Portfolio = {
      id: newId,
      name: payload.portfolioName.trim() || 'My Portfolio',
      currency: payload.currency || '$',
      icon: payload.icon || 'briefcase',
      params: {
        ...payload.params,
        stepPercentages: [...payload.params.stepPercentages],
      },
      rows: [],
      accounts: {
        timeframe: 'monthly',
        assets: [],
        liabilities: [],
        transactions: [],
      },
      wallet: {
        entries: initialWalletEntries,
        portfolioTransfers: [],
        portfolioWithdrawals: [],
      },
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setPortfolios([firstPortfolio]);
    setActivePortfolioIdState(newId);
    loadWorkspaceData(firstPortfolio);
    setActiveTab('dashboard');
  };

  return (
    <PmsContext.Provider
      value={{
        activeTab,
        setActiveTab,
        portfolios,
        activePortfolio,
        activePortfolioId: activePortfolio.id,
        setActivePortfolioId,
        computedRows,
        totals,
        addRow,
        addTrade,
        updateRow,
        toggleStep,
        deleteRow,
        createPortfolio,
        updatePortfolioMeta,
        updatePortfolioParams,
        resetPortfolioParams,
        deletePortfolio,
        accountsTimeframe,
        setAccountsTimeframe,
        assets,
        liabilities,
        transactions,
        addAsset,
        updateAsset,
        deleteAsset,
        addLiability,
        updateLiability,
        deleteLiability,
        walletEntries,
        portfolioTransfers,
        portfolioWithdrawals,
        walletSummary,
        addWalletEntry,
        updateWalletEntry,
        deleteWalletEntry,
        transferToPortfolioWallet,
        updatePortfolioTransfer,
        deletePortfolioTransfer,
        withdrawFromPortfolioWallet,
        updatePortfolioWithdrawal,
        deletePortfolioWithdrawal,
        userProfile,
        authLoading,
        needsOnboarding,
        login,
        register,
        logout,
        updateUserProfile,
        deleteAccount,
        clearTabData,
        completeOnboarding,
        lastSavedAt,
        emailAlertsConfigured,
      }}
    >
      {children}
    </PmsContext.Provider>
  );
};

export function usePms(): PmsContextValue {
  const ctx = useContext(PmsContext);
  if (!ctx) {
    throw new Error('usePms must be used within PmsProvider');
  }
  return ctx;
}
