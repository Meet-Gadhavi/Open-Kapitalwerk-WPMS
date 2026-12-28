import {
  DEFAULT_PORTFOLIO_PARAMS,
  computePortfolioRows,
  computePortfolioTotals,
  computeWalletSummary,
  createEmptyRow,
} from '../src/utils/calculations';
import type {
  AccountEntry,
  AccountTimeframe,
  AccountTransaction,
  AssetItem,
  ChargeMode,
  EntryFrequency,
  EntrySchedule,
  LiabilityItem,
  Portfolio,
  PortfolioParams,
  PortfolioTransfer,
  PortfolioWithdrawal,
  TradeStatus,
  WalletEntry,
  WorkspaceAccountsData,
  WorkspaceWalletData,
} from '../src/types/pms';

export interface McpDbStatement {
  bind(...values: unknown[]): McpDbStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}

export interface McpDb {
  prepare(query: string): McpDbStatement;
  batch(statements: McpDbStatement[]): Promise<unknown[]>;
}

export interface McpAuthUser {
  id: string;
  name: string;
  email: string;
}

export interface McpEnv {
  DB: McpDb;
}

interface StoredUserState {
  portfolios: Portfolio[];
  activePortfolioId: string;
  accounts: WorkspaceAccountsData;
  wallet: WorkspaceWalletData;
}

const ACCESS_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const AUTH_CODE_TTL_MS = 5 * 60 * 1000;
const ALLOWED_SCOPES = new Set(['mcp:read', 'mcp:write']);

export const MCP_CORS_HEADERS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
  'access-control-allow-headers':
    'Authorization, Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version',
  'access-control-expose-headers': 'Mcp-Session-Id, WWW-Authenticate',
};

function mcpJson(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...MCP_CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Base64Url(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  let binary = '';
  const arr = new Uint8Array(digest);
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomToken(prefix: string, byteLen = 32): string {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLen));
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}${hex}`;
}

function isValidRedirectUri(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function normalizeScopeString(raw?: string | null): string {
  if (!raw || !raw.trim()) return 'mcp:read mcp:write';
  const parts = raw
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter((s) => ALLOWED_SCOPES.has(s));
  if (parts.length === 0) return 'mcp:read';
  return Array.from(new Set(parts)).join(' ');
}

function hasWriteScope(scopeStr: string): boolean {
  return scopeStr.split(/\s+/).includes('mcp:write');
}

async function readOAuthBody(request: Request): Promise<Record<string, string>> {
  const ct = (request.headers.get('content-type') ?? '').toLowerCase();
  if (ct.includes('application/x-www-form-urlencoded')) {
    const text = await request.text();
    const params = new URLSearchParams(text);
    const out: Record<string, string> = {};
    params.forEach((v, k) => {
      out[k] = v;
    });
    return out;
  }
  try {
    const parsed = (await request.json()) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

async function authenticateBearer(
  env: McpEnv,
  request: Request
): Promise<{
  tokenId: string;
  user: McpAuthUser;
  scope: string;
  clientName: string;
} | null> {
  const authHeader = request.headers.get('authorization') ?? '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const rawToken = match[1].trim();
  if (!rawToken) return null;

  const tokenHash = await sha256Hex(rawToken);
  const row = await env.DB.prepare(
    `SELECT t.id AS token_id, t.scope, t.client_name, t.expires_at,
            u.id AS user_id, u.name AS user_name, u.email AS user_email
     FROM kw_oauth_tokens t
     JOIN kw_users u ON u.id = t.user_id
     WHERE t.token_hash = ?`
  )
    .bind(tokenHash)
    .first<{
      token_id: string;
      scope: string;
      client_name: string;
      expires_at: string;
      user_id: string;
      user_name: string;
      user_email: string;
    }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM kw_oauth_tokens WHERE id = ?')
      .bind(row.token_id)
      .run();
    return null;
  }

  await env.DB.prepare('UPDATE kw_oauth_tokens SET last_used_at = ? WHERE id = ?')
    .bind(new Date().toISOString(), row.token_id)
    .run();

  return {
    tokenId: row.token_id,
    scope: row.scope,
    clientName: row.client_name,
    user: {
      id: row.user_id,
      name: row.user_name,
      email: row.user_email,
    },
  };
}

function defaultWorkspaceAccounts(): WorkspaceAccountsData {
  return { timeframe: 'monthly', assets: [], liabilities: [], transactions: [] };
}

function defaultWorkspaceWallet(): WorkspaceWalletData {
  return { entries: [], portfolioTransfers: [], portfolioWithdrawals: [] };
}

async function loadUserState(env: McpEnv, userId: string): Promise<StoredUserState> {
  const row = await env.DB.prepare(
    'SELECT portfolios_json, active_portfolio_id, accounts_json, wallet_json FROM kw_user_data WHERE user_id = ?'
  )
    .bind(userId)
    .first<{
      portfolios_json: string;
      active_portfolio_id: string;
      accounts_json: string;
      wallet_json: string;
    }>();

  if (!row) {
    return {
      portfolios: [],
      activePortfolioId: '',
      accounts: defaultWorkspaceAccounts(),
      wallet: defaultWorkspaceWallet(),
    };
  }

  const portfolios = Array.isArray(JSON.parse(row.portfolios_json))
    ? (JSON.parse(row.portfolios_json) as Portfolio[])
    : [];
  const rawAcc = JSON.parse(row.accounts_json || '{}') as Partial<WorkspaceAccountsData>;
  const rawWal = JSON.parse(row.wallet_json || '{}') as Partial<WorkspaceWalletData>;
  const accounts: WorkspaceAccountsData = {
    timeframe: rawAcc.timeframe ?? 'monthly',
    assets: Array.isArray(rawAcc.assets) ? rawAcc.assets : [],
    liabilities: Array.isArray(rawAcc.liabilities) ? rawAcc.liabilities : [],
    transactions: Array.isArray(rawAcc.transactions) ? rawAcc.transactions : [],
  };
  const wallet: WorkspaceWalletData = {
    entries: Array.isArray(rawWal.entries) ? rawWal.entries : [],
    portfolioTransfers: Array.isArray(rawWal.portfolioTransfers)
      ? rawWal.portfolioTransfers
      : [],
    portfolioWithdrawals: Array.isArray(rawWal.portfolioWithdrawals)
      ? rawWal.portfolioWithdrawals
      : [],
  };

  const activeId =
    row.active_portfolio_id && portfolios.some((p) => p.id === row.active_portfolio_id)
      ? row.active_portfolio_id
      : portfolios[0]?.id ?? '';

  return { portfolios, activePortfolioId: activeId, accounts, wallet };
}

async function saveUserState(
  env: McpEnv,
  userId: string,
  state: StoredUserState
): Promise<void> {
  const activeWs =
    state.portfolios.find((p) => p.id === state.activePortfolioId) ??
    state.portfolios[0];
  const syncedAccounts = activeWs?.accounts ?? state.accounts;
  const syncedWallet = activeWs?.wallet ?? state.wallet;
  const syncedPortfolios = state.portfolios.map((p) =>
    activeWs && p.id === activeWs.id
      ? { ...p, accounts: syncedAccounts, wallet: syncedWallet }
      : p
  );

  await env.DB.prepare(
    `INSERT INTO kw_user_data (user_id, portfolios_json, active_portfolio_id, accounts_json, wallet_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       portfolios_json = excluded.portfolios_json,
       active_portfolio_id = excluded.active_portfolio_id,
       accounts_json = excluded.accounts_json,
       wallet_json = excluded.wallet_json,
       updated_at = excluded.updated_at`
  )
    .bind(
      userId,
      JSON.stringify(syncedPortfolios),
      activeWs?.id ?? '',
      JSON.stringify(syncedAccounts),
      JSON.stringify(syncedWallet),
      new Date().toISOString()
    )
    .run();
}

function resolveWorkspace(
  state: StoredUserState,
  workspaceId?: string
): { ws: Portfolio; accounts: WorkspaceAccountsData; wallet: WorkspaceWalletData } {
  if (state.portfolios.length === 0) {
    throw new Error(
      'No workspaces exist yet for this account. Create one with `create_workspace` first.'
    );
  }
  const ws = workspaceId
    ? state.portfolios.find((p) => p.id === workspaceId)
    : state.portfolios.find((p) => p.id === state.activePortfolioId) ??
      state.portfolios[0];
  if (!ws) {
    throw new Error(`Workspace "${workspaceId}" was not found.`);
  }
  const isTopActive = ws.id === state.activePortfolioId;
  const accounts = ws.accounts ?? (isTopActive ? state.accounts : defaultWorkspaceAccounts());
  const wallet = ws.wallet ?? (isTopActive ? state.wallet : defaultWorkspaceWallet());
  return { ws, accounts, wallet };
}

function updateWorkspaceData(
  state: StoredUserState,
  wsId: string,
  nextWs: Portfolio,
  nextAccounts?: WorkspaceAccountsData,
  nextWallet?: WorkspaceWalletData
): StoredUserState {
  const updatedWs: Portfolio = {
    ...nextWs,
    accounts: nextAccounts ?? nextWs.accounts,
    wallet: nextWallet ?? nextWs.wallet,
    updatedAt: new Date().toISOString(),
  };
  const nextPortfolios = state.portfolios.map((p) =>
    p.id === wsId ? updatedWs : p
  );
  const isTopActive = wsId === state.activePortfolioId;
  return {
    portfolios: nextPortfolios,
    activePortfolioId: state.activePortfolioId || wsId,
    accounts: isTopActive && updatedWs.accounts ? updatedWs.accounts : state.accounts,
    wallet: isTopActive && updatedWs.wallet ? updatedWs.wallet : state.wallet,
  };
}

interface McpToolDef {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: boolean; destructiveHint?: boolean };
}

const MCP_TOOLS: McpToolDef[] = [
  {
    name: 'list_workspaces',
    description:
      'List all KapitalWerk workspaces for the signed-in user along with currency, trade count, and active workspace ID.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'get_workspace_overview',
    description:
      'Get Dashboard KPIs (initial buying value, total bought, total sell, fees, net profit, ROI %), deployed capital allocation by ticker, and Financial & Portfolio Wallet balances.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: {
          type: 'string',
          description: 'Optional workspace ID. Defaults to the active workspace.',
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'create_workspace',
    description: 'Create a new isolated KapitalWerk workspace with optional step percentages and fee settings.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Workspace name (e.g. "US Tech" or "India Swing").' },
        currency: { type: 'string', description: 'Currency symbol: $, ₹, €, £, or ¥ (default $).' },
        icon: { type: 'string', description: 'Icon id (default "briefcase").' },
        stepPercentages: {
          type: 'array',
          items: { type: 'number' },
          minItems: 4,
          maxItems: 4,
          description: '4 allocation weights summing to 100, default [10, 20, 30, 40].',
        },
        buyChargePercent: { type: 'number', description: 'Buy fee % or fixed amount (default 0.3).' },
        sellChargePercent: { type: 'number', description: 'Sell fee % or fixed amount (default 0.3).' },
      },
      required: ['name'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: 'update_workspace_settings',
    description: 'Update workspace name, currency, 4-step percentages, or buy/sell charge settings.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        name: { type: 'string' },
        currency: { type: 'string' },
        stepPercentages: {
          type: 'array',
          items: { type: 'number' },
          minItems: 4,
          maxItems: 4,
        },
        buyChargePercent: { type: 'number' },
        sellChargePercent: { type: 'number' },
        buyChargeMode: { type: 'string', enum: ['percent', 'fixed'] },
        sellChargeMode: { type: 'string', enum: ['percent', 'fixed'] },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: 'list_trades',
    description:
      'List all portfolio trades with calculated buying value, bought value, shares held, weighted average price, exact break-even price, charges, sell steps, and realized net profit.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        status: { type: 'string', enum: ['bought', 'hold', 'sold'] },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'add_trade',
    description:
      'Add a new trade row to Portfolio, assigning budget from the workspace Portfolio Wallet.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        ticker: { type: 'string', description: 'Ticker symbol (e.g. NVDA, AAPL, NET).' },
        amount: { type: 'number', description: 'Total budget assigned from Portfolio Wallet.' },
        entryPrice: { type: 'number', description: 'Optional Step 1 Entry Price (P1).' },
      },
      required: ['ticker', 'amount'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: 'update_trade_status',
    description: 'Set a trade status to "bought", "hold" (unlocks buying steps), or "sold" (unlocks sell steps).',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        tradeId: { type: 'string', description: 'Trade row ID (from list_trades).' },
        status: { type: 'string', enum: ['bought', 'hold', 'sold'] },
      },
      required: ['tradeId', 'status'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: 'edit_buying_steps',
    description:
      'Toggle a preset buying step (0-3), add/toggle/delete a custom buying step, or hide preset steps. Trade status must be "hold".',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        tradeId: { type: 'string' },
        action: {
          type: 'string',
          enum: ['toggle_preset', 'hide_preset', 'add_custom', 'toggle_custom', 'delete_custom'],
        },
        presetIndex: { type: 'number', minimum: 0, maximum: 3 },
        customStepId: { type: 'string' },
        label: { type: 'string' },
        amount: { type: 'number' },
        buyingPrice: { type: 'number' },
        checked: { type: 'boolean' },
      },
      required: ['tradeId', 'action'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: 'edit_sell_steps',
    description:
      'Add, toggle, or delete a sell step on a trade. Trade status must be "sold".',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        tradeId: { type: 'string' },
        action: { type: 'string', enum: ['add', 'toggle', 'delete'] },
        sellStepId: { type: 'string' },
        label: { type: 'string' },
        amount: { type: 'number' },
        sellingPrice: { type: 'number' },
        checked: { type: 'boolean' },
      },
      required: ['tradeId', 'action'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: 'delete_trade',
    description: 'Delete a trade row from Portfolio and unassign its budget back to Portfolio Wallet.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        tradeId: { type: 'string' },
      },
      required: ['tradeId'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
  },
  {
    name: 'get_wallet_summary',
    description: 'Get Financial Wallet and Portfolio Wallet balances plus recent ledger entries.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'add_wallet_entry',
    description: 'Deposit or withdraw cash in the workspace Financial Wallet.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        type: { type: 'string', enum: ['deposit', 'withdraw'] },
        amount: { type: 'number' },
        note: { type: 'string' },
      },
      required: ['type', 'amount'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: 'transfer_to_portfolio_wallet',
    description: 'Transfer available funds from Financial Wallet into Portfolio Wallet.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        amount: { type: 'number' },
        note: { type: 'string' },
      },
      required: ['amount'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: 'withdraw_portfolio_profit',
    description:
      'Withdraw available funds from Portfolio Wallet back into Financial Wallet and record a matching Asset income entry.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        amount: { type: 'number' },
        note: { type: 'string' },
      },
      required: ['amount'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
  {
    name: 'list_accounts_entries',
    description: 'List all Assets (income) and Liabilities (expenses) configured in Accounts.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'save_account_entry',
    description: 'Add or delete an Asset (income) or Liability (expense) in Accounts.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
        action: { type: 'string', enum: ['add', 'delete'] },
        kind: { type: 'string', enum: ['asset', 'liability'] },
        entryId: { type: 'string', description: 'Required when action is "delete".' },
        name: { type: 'string', description: 'Required when action is "add".' },
        amount: { type: 'number', description: 'Required when action is "add".' },
        frequency: {
          type: 'string',
          enum: ['once', 'daily', 'weekly', 'monthly', 'half-yearly', 'yearly'],
        },
        icon: { type: 'string' },
        emailNotifications: { type: 'boolean' },
      },
      required: ['action', 'kind'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
  },
];

async function executeMcpTool(
  env: McpEnv,
  user: McpAuthUser,
  scope: string,
  toolName: string,
  args: Record<string, unknown>
): Promise<{ isError?: boolean; content: Array<{ type: 'text'; text: string }> }> {
  const def = MCP_TOOLS.find((t) => t.name === toolName);
  if (!def) {
    return {
      isError: true,
      content: [{ type: 'text', text: `Unknown tool: ${toolName}` }],
    };
  }
  if (!def.annotations.readOnlyHint && !hasWriteScope(scope)) {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: 'This MCP connection only has read permission (mcp:read). Reconnect with Edit access to modify data.',
        },
      ],
    };
  }

  const state = await loadUserState(env, user.id);
  const wsIdArg = typeof args.workspaceId === 'string' ? args.workspaceId : undefined;

  const textResult = (obj: unknown) => ({
    content: [{ type: 'text' as const, text: JSON.stringify(obj, null, 2) }],
  });

  if (toolName === 'list_workspaces') {
    return textResult({
      user: { name: user.name, email: user.email },
      activeWorkspaceId: state.activePortfolioId,
      workspaces: state.portfolios.map((p) => ({
        id: p.id,
        name: p.name,
        currency: p.currency,
        icon: p.icon,
        tradeCount: p.rows.length,
        params: p.params,
      })),
    });
  }

  if (toolName === 'create_workspace') {
    const name = String(args.name ?? '').trim();
    if (!name) throw new Error('Workspace name is required.');
    const currency = typeof args.currency === 'string' && args.currency.trim() ? args.currency.trim() : '$';
    const icon = typeof args.icon === 'string' && args.icon.trim() ? args.icon.trim() : 'briefcase';
    const rawSteps = Array.isArray(args.stepPercentages) ? args.stepPercentages.map(Number) : null;
    const stepPercentages: [number, number, number, number] =
      rawSteps && rawSteps.length === 4 && rawSteps.every(Number.isFinite)
        ? [rawSteps[0], rawSteps[1], rawSteps[2], rawSteps[3]]
        : [...DEFAULT_PORTFOLIO_PARAMS.stepPercentages];
    const now = new Date().toISOString();
    const newId = `portfolio_${Date.now()}`;
    const newWs: Portfolio = {
      id: newId,
      name,
      currency,
      icon,
      params: {
        stepPercentages,
        buyChargePercent:
          typeof args.buyChargePercent === 'number' && Number.isFinite(args.buyChargePercent)
            ? Math.max(0, args.buyChargePercent)
            : DEFAULT_PORTFOLIO_PARAMS.buyChargePercent,
        sellChargePercent:
          typeof args.sellChargePercent === 'number' && Number.isFinite(args.sellChargePercent)
            ? Math.max(0, args.sellChargePercent)
            : DEFAULT_PORTFOLIO_PARAMS.sellChargePercent,
        buyChargeMode: 'percent',
        sellChargeMode: 'percent',
      },
      rows: [],
      accounts: defaultWorkspaceAccounts(),
      wallet: defaultWorkspaceWallet(),
      createdAt: now,
      updatedAt: now,
    };
    const nextState: StoredUserState = {
      portfolios: [...state.portfolios, newWs],
      activePortfolioId: state.activePortfolioId || newId,
      accounts: state.portfolios.length === 0 ? newWs.accounts! : state.accounts,
      wallet: state.portfolios.length === 0 ? newWs.wallet! : state.wallet,
    };
    await saveUserState(env, user.id, nextState);
    return textResult({ ok: true, workspace: newWs });
  }

  const { ws, accounts, wallet } = resolveWorkspace(state, wsIdArg);
  const computedRows = computePortfolioRows(ws.rows, ws.params);
  const totals = computePortfolioTotals(computedRows);
  const walletSummary = computeWalletSummary({
    portfolio: ws,
    walletEntries: wallet.entries,
    portfolioTransfers: wallet.portfolioTransfers,
    portfolioWithdrawals: wallet.portfolioWithdrawals,
    assets: accounts.assets,
    liabilities: accounts.liabilities,
  });

  if (toolName === 'get_workspace_overview') {
    const deployedMap = new Map<string, number>();
    for (const r of computedRows) {
      if (r.status === 'sold' || r.boughtValue <= 0) continue;
      const ticker = r.ticker.trim().toUpperCase() || `Row ${r.rowNumber}`;
      deployedMap.set(ticker, (deployedMap.get(ticker) ?? 0) + r.boughtValue);
    }
    return textResult({
      workspace: { id: ws.id, name: ws.name, currency: ws.currency },
      kpis: {
        initialBuyingValue: computedRows[0]?.buyingValue ?? 0,
        tradeCount: computedRows.length,
        totalBoughtValue: totals.totalBoughtValue,
        totalSellAmount: totals.totalSellAmount,
        totalCharges: totals.totalCharges,
        realizedNetProfit: totals.totalNetProfit,
        roiPercent: Number(totals.roiPercent.toFixed(2)),
      },
      deployedAllocation: Array.from(deployedMap.entries()).map(([ticker, amount]) => ({
        ticker,
        amount: Number(amount.toFixed(2)),
      })),
      wallet: {
        financialWalletBalance: Number(walletSummary.availableBalance.toFixed(2)),
        portfolioWalletBalance: Number(walletSummary.portfolioWalletBalance.toFixed(2)),
        assignedInOpenTrades: Number(walletSummary.assignedInOpenTrades.toFixed(2)),
      },
    });
  }

  if (toolName === 'update_workspace_settings') {
    const nextParams: PortfolioParams = { ...ws.params };
    if (Array.isArray(args.stepPercentages) && args.stepPercentages.length === 4) {
      nextParams.stepPercentages = args.stepPercentages.map(Number) as [
        number,
        number,
        number,
        number,
      ];
    }
    if (typeof args.buyChargePercent === 'number' && Number.isFinite(args.buyChargePercent)) {
      nextParams.buyChargePercent = Math.max(0, args.buyChargePercent);
    }
    if (typeof args.sellChargePercent === 'number' && Number.isFinite(args.sellChargePercent)) {
      nextParams.sellChargePercent = Math.max(0, args.sellChargePercent);
    }
    if (args.buyChargeMode === 'percent' || args.buyChargeMode === 'fixed') {
      nextParams.buyChargeMode = args.buyChargeMode as ChargeMode;
    }
    if (args.sellChargeMode === 'percent' || args.sellChargeMode === 'fixed') {
      nextParams.sellChargeMode = args.sellChargeMode as ChargeMode;
    }
    const nextWs: Portfolio = {
      ...ws,
      name: typeof args.name === 'string' && args.name.trim() ? args.name.trim() : ws.name,
      currency:
        typeof args.currency === 'string' && args.currency.trim()
          ? args.currency.trim()
          : ws.currency,
      params: nextParams,
    };
    await saveUserState(env, user.id, updateWorkspaceData(state, ws.id, nextWs));
    return textResult({ ok: true, workspace: { id: nextWs.id, name: nextWs.name, currency: nextWs.currency, params: nextWs.params } });
  }

  if (toolName === 'list_trades') {
    const statusFilter = typeof args.status === 'string' ? args.status : null;
    const filtered = statusFilter
      ? computedRows.filter((r) => r.status === statusFilter)
      : computedRows;
    return textResult({
      workspace: { id: ws.id, name: ws.name, currency: ws.currency },
      totals,
      trades: filtered,
    });
  }

  if (toolName === 'add_trade') {
    const ticker = String(args.ticker ?? '').trim().toUpperCase();
    const amount = Number(args.amount);
    if (!ticker || !Number.isFinite(amount) || amount <= 0) {
      throw new Error('Valid ticker and positive amount are required.');
    }
    if (amount > walletSummary.portfolioWalletBalance + 0.0001) {
      throw new Error(
        `Insufficient Portfolio Wallet balance (${ws.currency}${walletSummary.portfolioWalletBalance.toFixed(2)} available). Transfer funds from Financial Wallet first.`
      );
    }
    const entryPrice =
      typeof args.entryPrice === 'number' && Number.isFinite(args.entryPrice) && args.entryPrice > 0
        ? args.entryPrice
        : undefined;
    const newRow = {
      ...createEmptyRow(ticker),
      manualBuyingValue: amount,
      entryPrice,
      status: 'bought' as const,
      assignedFromWallet: true,
    };
    const nextWs: Portfolio = { ...ws, rows: [...ws.rows, newRow] };
    await saveUserState(env, user.id, updateWorkspaceData(state, ws.id, nextWs));
    return textResult({ ok: true, trade: newRow });
  }

  if (toolName === 'update_trade_status') {
    const tradeId = String(args.tradeId ?? '');
    const status = args.status as TradeStatus;
    if (!['bought', 'hold', 'sold'].includes(status)) {
      throw new Error('Status must be "bought", "hold", or "sold".');
    }
    const exists = ws.rows.some((r) => r.id === tradeId);
    if (!exists) throw new Error(`Trade "${tradeId}" not found.`);
    const nextWs: Portfolio = {
      ...ws,
      rows: ws.rows.map((r) => (r.id === tradeId ? { ...r, status } : r)),
    };
    await saveUserState(env, user.id, updateWorkspaceData(state, ws.id, nextWs));
    return textResult({ ok: true, tradeId, status });
  }

  if (toolName === 'edit_buying_steps') {
    const tradeId = String(args.tradeId ?? '');
    const action = String(args.action ?? '');
    const row = ws.rows.find((r) => r.id === tradeId);
    if (!row) throw new Error(`Trade "${tradeId}" not found.`);
    if (row.status !== 'hold') {
      throw new Error(
        `Buying Steps are locked while status is "${row.status}". Call update_trade_status with status="hold" first.`
      );
    }
    const updatedRows = ws.rows.map((r) => {
      if (r.id !== tradeId) return r;
      if (action === 'toggle_preset') {
        const idx = Number(args.presetIndex) as 0 | 1 | 2 | 3;
        if (![0, 1, 2, 3].includes(idx)) throw new Error('presetIndex must be 0..3.');
        const steps: [boolean, boolean, boolean, boolean] = [...r.steps];
        steps[idx] = typeof args.checked === 'boolean' ? args.checked : !steps[idx];
        return { ...r, steps };
      }
      if (action === 'hide_preset') {
        const idx = Number(args.presetIndex) as 0 | 1 | 2 | 3;
        if (![0, 1, 2, 3].includes(idx)) throw new Error('presetIndex must be 0..3.');
        const steps: [boolean, boolean, boolean, boolean] = [...r.steps];
        steps[idx] = false;
        const hidden = Array.from(new Set([...(r.hiddenPresetSteps ?? []), idx]));
        const order = (r.stepOrder ?? []).filter((k) => k !== `preset:${idx}`);
        return { ...r, steps, hiddenPresetSteps: hidden, stepOrder: order };
      }
      if (action === 'add_custom') {
        const amt = Number(args.amount);
        if (!Number.isFinite(amt) || amt <= 0) throw new Error('Positive amount required.');
        const bp =
          typeof args.buyingPrice === 'number' && Number.isFinite(args.buyingPrice) && args.buyingPrice > 0
            ? args.buyingPrice
            : undefined;
        const id = `cstep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const customSteps = [
          ...(r.customSteps ?? []),
          {
            id,
            label: typeof args.label === 'string' ? args.label.trim() : '',
            amount: amt,
            buyingPrice: bp,
            checked: typeof args.checked === 'boolean' ? args.checked : true,
          },
        ];
        const stepOrder = [...(r.stepOrder ?? ['preset:0', 'preset:1', 'preset:2', 'preset:3']), `custom:${id}`];
        return { ...r, customSteps, stepOrder };
      }
      if (action === 'toggle_custom') {
        const cid = String(args.customStepId ?? '');
        return {
          ...r,
          customSteps: (r.customSteps ?? []).map((cs) =>
            cs.id === cid
              ? { ...cs, checked: typeof args.checked === 'boolean' ? args.checked : !cs.checked }
              : cs
          ),
        };
      }
      if (action === 'delete_custom') {
        const cid = String(args.customStepId ?? '');
        return {
          ...r,
          customSteps: (r.customSteps ?? []).filter((cs) => cs.id !== cid),
          stepOrder: (r.stepOrder ?? []).filter((k) => k !== `custom:${cid}`),
        };
      }
      throw new Error(`Unsupported buying step action: ${action}`);
    });
    const nextWs: Portfolio = { ...ws, rows: updatedRows };
    await saveUserState(env, user.id, updateWorkspaceData(state, ws.id, nextWs));
    return textResult({
      ok: true,
      trade: computePortfolioRows(nextWs.rows, nextWs.params).find((r) => r.id === tradeId),
    });
  }

  if (toolName === 'edit_sell_steps') {
    const tradeId = String(args.tradeId ?? '');
    const action = String(args.action ?? '');
    const row = ws.rows.find((r) => r.id === tradeId);
    if (!row) throw new Error(`Trade "${tradeId}" not found.`);
    if (row.status !== 'sold') {
      throw new Error(
        `Sell Steps are locked while status is "${row.status}". Call update_trade_status with status="sold" first.`
      );
    }
    const updatedRows = ws.rows.map((r) => {
      if (r.id !== tradeId) return r;
      const existing = r.sellSteps ?? [];
      if (action === 'add') {
        const amt = Number(args.amount);
        if (!Number.isFinite(amt) || amt <= 0) throw new Error('Positive amount required.');
        const sp =
          typeof args.sellingPrice === 'number' && Number.isFinite(args.sellingPrice) && args.sellingPrice > 0
            ? args.sellingPrice
            : undefined;
        const id = `sstep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        return {
          ...r,
          sellSteps: [
            ...existing,
            {
              id,
              label: typeof args.label === 'string' ? args.label.trim() : '',
              amount: amt,
              sellingPrice: sp,
              checked: typeof args.checked === 'boolean' ? args.checked : true,
            },
          ],
        };
      }
      if (action === 'toggle') {
        const sid = String(args.sellStepId ?? '');
        return {
          ...r,
          sellSteps: existing.map((ss) =>
            ss.id === sid
              ? { ...ss, checked: typeof args.checked === 'boolean' ? args.checked : !ss.checked }
              : ss
          ),
        };
      }
      if (action === 'delete') {
        const sid = String(args.sellStepId ?? '');
        return {
          ...r,
          sellSteps: existing.filter((ss) => ss.id !== sid),
          sellAmount: null,
        };
      }
      throw new Error(`Unsupported sell step action: ${action}`);
    });
    const nextWs: Portfolio = { ...ws, rows: updatedRows };
    await saveUserState(env, user.id, updateWorkspaceData(state, ws.id, nextWs));
    return textResult({
      ok: true,
      trade: computePortfolioRows(nextWs.rows, nextWs.params).find((r) => r.id === tradeId),
    });
  }

  if (toolName === 'delete_trade') {
    const tradeId = String(args.tradeId ?? '');
    if (!ws.rows.some((r) => r.id === tradeId)) {
      throw new Error(`Trade "${tradeId}" not found.`);
    }
    const nextWs: Portfolio = { ...ws, rows: ws.rows.filter((r) => r.id !== tradeId) };
    await saveUserState(env, user.id, updateWorkspaceData(state, ws.id, nextWs));
    return textResult({ ok: true, deletedTradeId: tradeId });
  }

  if (toolName === 'get_wallet_summary') {
    return textResult({
      workspace: { id: ws.id, name: ws.name, currency: ws.currency },
      summary: walletSummary,
      recentFinancialEntries: wallet.entries.slice(0, 15),
      recentPortfolioTransfers: wallet.portfolioTransfers.slice(0, 15),
      recentPortfolioWithdrawals: wallet.portfolioWithdrawals.slice(0, 15),
    });
  }

  if (toolName === 'add_wallet_entry') {
    const type = args.type === 'withdraw' ? 'withdraw' : 'deposit';
    const amount = Number(args.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Positive amount is required.');
    }
    if (type === 'withdraw' && amount > walletSummary.availableBalance + 0.001) {
      throw new Error(
        `Insufficient Financial Wallet balance (${ws.currency}${walletSummary.availableBalance.toFixed(2)} available).`
      );
    }
    const entry: WalletEntry = {
      id: `wal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      amount,
      note:
        typeof args.note === 'string' && args.note.trim()
          ? args.note.trim()
          : type === 'deposit'
            ? 'Wallet Deposit (MCP)'
            : 'Wallet Withdrawal (MCP)',
      timestamp: new Date().toISOString(),
    };
    const nextWallet: WorkspaceWalletData = {
      ...wallet,
      entries: [entry, ...wallet.entries],
    };
    await saveUserState(env, user.id, updateWorkspaceData(state, ws.id, ws, accounts, nextWallet));
    return textResult({ ok: true, entry });
  }

  if (toolName === 'transfer_to_portfolio_wallet') {
    const amount = Number(args.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Positive amount is required.');
    }
    if (amount > walletSummary.availableBalance + 0.001) {
      throw new Error(
        `Insufficient Financial Wallet balance (${ws.currency}${walletSummary.availableBalance.toFixed(2)} available).`
      );
    }
    const transfer: PortfolioTransfer = {
      id: `pt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      amount,
      note:
        typeof args.note === 'string' && args.note.trim()
          ? args.note.trim()
          : 'Transfer to Portfolio Wallet (MCP)',
      timestamp: new Date().toISOString(),
    };
    const nextWallet: WorkspaceWalletData = {
      ...wallet,
      portfolioTransfers: [transfer, ...wallet.portfolioTransfers],
    };
    await saveUserState(env, user.id, updateWorkspaceData(state, ws.id, ws, accounts, nextWallet));
    return textResult({ ok: true, transfer });
  }

  if (toolName === 'withdraw_portfolio_profit') {
    const amount = Number(args.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Positive amount is required.');
    }
    if (amount > walletSummary.portfolioWalletBalance + 0.001) {
      throw new Error(
        `Insufficient Portfolio Wallet balance (${ws.currency}${walletSummary.portfolioWalletBalance.toFixed(2)} available).`
      );
    }
    const nowIso = new Date().toISOString();
    const label =
      typeof args.note === 'string' && args.note.trim()
        ? args.note.trim()
        : 'Portfolio Profit Withdrawal';
    const withdrawal: PortfolioWithdrawal = {
      id: `pw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      amount,
      note: label,
      timestamp: nowIso,
    };
    const assetEntry: AssetItem = {
      id: `asset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: label,
      icon: 'money-bag',
      amount,
      frequency: 'once',
      schedule: {},
      emailNotifications: false,
      createdAt: nowIso,
      lastProcessedAt: nowIso,
      occurrencesCount: 1,
    };
    const tx: AccountTransaction = {
      id: `tx_${Date.now()}_${assetEntry.id}`,
      entryId: assetEntry.id,
      kind: 'credit',
      name: label,
      icon: 'money-bag',
      amount,
      timestamp: nowIso,
    };
    const nextWallet: WorkspaceWalletData = {
      ...wallet,
      portfolioWithdrawals: [withdrawal, ...wallet.portfolioWithdrawals],
    };
    const nextAccounts: WorkspaceAccountsData = {
      ...accounts,
      assets: [...accounts.assets, assetEntry],
      transactions: [tx, ...accounts.transactions].slice(0, 200),
    };
    await saveUserState(
      env,
      user.id,
      updateWorkspaceData(state, ws.id, ws, nextAccounts, nextWallet)
    );
    return textResult({ ok: true, withdrawal, assetEntry });
  }

  if (toolName === 'list_accounts_entries') {
    return textResult({
      workspace: { id: ws.id, name: ws.name, currency: ws.currency },
      timeframe: accounts.timeframe as AccountTimeframe,
      assets: accounts.assets,
      liabilities: accounts.liabilities,
      recentTransactions: accounts.transactions.slice(0, 20),
    });
  }

  if (toolName === 'save_account_entry') {
    const action = String(args.action ?? '');
    const kind = args.kind === 'liability' ? 'liability' : 'asset';
    if (action === 'delete') {
      const entryId = String(args.entryId ?? '');
      const nextAccounts: WorkspaceAccountsData = {
        ...accounts,
        assets:
          kind === 'asset'
            ? accounts.assets.filter((a) => a.id !== entryId)
            : accounts.assets,
        liabilities:
          kind === 'liability'
            ? accounts.liabilities.filter((l) => l.id !== entryId)
            : accounts.liabilities,
      };
      await saveUserState(
        env,
        user.id,
        updateWorkspaceData(state, ws.id, ws, nextAccounts, wallet)
      );
      return textResult({ ok: true, deletedEntryId: entryId, kind });
    }

    if (action === 'add') {
      const name = String(args.name ?? '').trim();
      const amount = Number(args.amount);
      if (!name || !Number.isFinite(amount) || amount <= 0) {
        throw new Error('Valid name and positive amount are required.');
      }
      const freq = (args.frequency as EntryFrequency) ?? 'monthly';
      const nowIso = new Date().toISOString();
      const id = `${kind === 'asset' ? 'asset' : 'liab'}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const isOnce = freq === 'once';
      const entry: AccountEntry = {
        id,
        name,
        icon:
          typeof args.icon === 'string' && args.icon.trim()
            ? args.icon.trim()
            : kind === 'asset'
              ? 'bank'
              : 'home',
        amount,
        frequency: freq,
        schedule: { time: '09:00', dayOfWeek: 1, dayOfMonth: 1, monthOfYear: 1 } as EntrySchedule,
        emailNotifications: Boolean(args.emailNotifications),
        createdAt: nowIso,
        lastProcessedAt: nowIso,
        occurrencesCount: isOnce ? 1 : 0,
      };
      const nextTx = isOnce
        ? [
            {
              id: `tx_${Date.now()}_${id}`,
              entryId: id,
              kind: kind === 'asset' ? ('credit' as const) : ('debit' as const),
              name,
              icon: entry.icon,
              amount,
              timestamp: nowIso,
            },
            ...accounts.transactions,
          ].slice(0, 200)
        : accounts.transactions;

      const nextAccounts: WorkspaceAccountsData = {
        ...accounts,
        assets:
          kind === 'asset'
            ? [...accounts.assets, entry as AssetItem]
            : accounts.assets,
        liabilities:
          kind === 'liability'
            ? [...accounts.liabilities, entry as LiabilityItem]
            : accounts.liabilities,
        transactions: nextTx,
      };
      await saveUserState(
        env,
        user.id,
        updateWorkspaceData(state, ws.id, ws, nextAccounts, wallet)
      );
      return textResult({ ok: true, entry, kind });
    }

    throw new Error(`Unsupported account action: ${action}`);
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Unhandled tool: ${toolName}` }],
  };
}

export async function handleMcpAndOAuthRoutes(opts: {
  request: Request;
  url: URL;
  env: McpEnv;
  getSessionUser: () => Promise<{ user: McpAuthUser; token: string } | null>;
}): Promise<Response | null> {
  const { request, url, env, getSessionUser } = opts;
  const origin = url.origin;

  const isOAuthOrMcpPath =
    url.pathname.startsWith('/.well-known/oauth-') ||
    url.pathname === '/oauth/register' ||
    url.pathname === '/oauth/token' ||
    url.pathname === '/oauth/revoke' ||
    url.pathname === '/mcp';

  if (request.method === 'OPTIONS' && isOAuthOrMcpPath) {
    return new Response(null, { status: 204, headers: MCP_CORS_HEADERS });
  }

  // RFC 9728 Protected Resource Metadata
  if (
    (url.pathname === '/.well-known/oauth-protected-resource' ||
      url.pathname === '/.well-known/oauth-protected-resource/mcp') &&
    request.method === 'GET'
  ) {
    return mcpJson({
      resource: `${origin}/mcp`,
      authorization_servers: [origin],
      scopes_supported: ['mcp:read', 'mcp:write'],
      bearer_methods_supported: ['header'],
    });
  }

  // RFC 8414 Authorization Server Metadata
  if (url.pathname === '/.well-known/oauth-authorization-server' && request.method === 'GET') {
    return mcpJson({
      issuer: origin,
      authorization_endpoint: `${origin}/oauth/authorize`,
      token_endpoint: `${origin}/oauth/token`,
      registration_endpoint: `${origin}/oauth/register`,
      revocation_endpoint: `${origin}/oauth/revoke`,
      scopes_supported: ['mcp:read', 'mcp:write'],
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none', 'client_secret_post'],
    });
  }

  // RFC 7591 Dynamic Client Registration (used by ChatGPT, Claude, Gemini connectors)
  if (url.pathname === '/oauth/register' && request.method === 'POST') {
    try {
      const body = (await request.json()) as {
        client_name?: string;
        redirect_uris?: unknown;
        grant_types?: unknown;
        token_endpoint_auth_method?: string;
      };
      const redirectUris = Array.isArray(body.redirect_uris)
        ? body.redirect_uris.filter((u): u is string => typeof u === 'string' && isValidRedirectUri(u))
        : [];
      if (redirectUris.length === 0) {
        return mcpJson(
          { error: 'invalid_redirect_uri', error_description: 'At least one valid https or localhost redirect_uri is required.' },
          400
        );
      }
      const clientId = randomToken('kwc_', 16);
      const clientName =
        typeof body.client_name === 'string' && body.client_name.trim()
          ? body.client_name.trim().slice(0, 80)
          : 'MCP AI Client';
      const grantTypes = Array.isArray(body.grant_types)
        ? body.grant_types.filter((g): g is string => typeof g === 'string')
        : ['authorization_code', 'refresh_token'];
      const nowIso = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO kw_oauth_clients (client_id, client_name, redirect_uris_json, grant_types_json, token_endpoint_auth_method, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
        .bind(
          clientId,
          clientName,
          JSON.stringify(redirectUris),
          JSON.stringify(grantTypes),
          'none',
          nowIso
        )
        .run();

      return mcpJson(
        {
          client_id: clientId,
          client_name: clientName,
          redirect_uris: redirectUris,
          grant_types: grantTypes,
          response_types: ['code'],
          token_endpoint_auth_method: 'none',
          client_id_issued_at: Math.floor(Date.now() / 1000),
        },
        201
      );
    } catch {
      return mcpJson({ error: 'invalid_client_metadata' }, 400);
    }
  }

  // OAuth Consent Screen metadata check
  if (url.pathname === '/api/oauth/client-info' && request.method === 'GET') {
    const clientId = url.searchParams.get('client_id') ?? '';
    const redirectUri = url.searchParams.get('redirect_uri') ?? '';
    if (!clientId || !redirectUri) {
      return mcpJson({ error: 'Missing client_id or redirect_uri' }, 400);
    }
    const row = await env.DB.prepare(
      'SELECT client_id, client_name, redirect_uris_json FROM kw_oauth_clients WHERE client_id = ?'
    )
      .bind(clientId)
      .first<{ client_id: string; client_name: string; redirect_uris_json: string }>();
    if (!row) {
      return mcpJson({ error: 'Unknown OAuth client_id. Reconnect from your AI client to re-register.' }, 404);
    }
    const allowedUris = JSON.parse(row.redirect_uris_json) as string[];
    if (!allowedUris.includes(redirectUri)) {
      return mcpJson({ error: 'Invalid redirect_uri for this client.' }, 400);
    }
    return mcpJson({
      clientId: row.client_id,
      clientName: row.client_name,
      redirectUri,
    });
  }

  // OAuth User Consent Approval -> issues PKCE-bound Authorization Code
  if (url.pathname === '/api/oauth/approve' && request.method === 'POST') {
    const session = await getSessionUser();
    if (!session) {
      return mcpJson({ error: 'Sign in required' }, 401);
    }
    try {
      const body = (await request.json()) as {
        client_id?: string;
        redirect_uri?: string;
        code_challenge?: string;
        code_challenge_method?: string;
        scope?: string;
        state?: string;
      };
      const clientId = (body.client_id ?? '').trim();
      const redirectUri = (body.redirect_uri ?? '').trim();
      const codeChallenge = (body.code_challenge ?? '').trim();
      const method = (body.code_challenge_method ?? 'S256').trim();

      if (!clientId || !redirectUri || !codeChallenge || method !== 'S256') {
        return mcpJson({ error: 'PKCE (S256) parameters and valid client_id/redirect_uri are required.' }, 400);
      }
      const clientRow = await env.DB.prepare(
        'SELECT client_id, redirect_uris_json FROM kw_oauth_clients WHERE client_id = ?'
      )
        .bind(clientId)
        .first<{ client_id: string; redirect_uris_json: string }>();
      if (!clientRow) {
        return mcpJson({ error: 'Unknown OAuth client.' }, 400);
      }
      const allowedUris = JSON.parse(clientRow.redirect_uris_json) as string[];
      if (!allowedUris.includes(redirectUri)) {
        return mcpJson({ error: 'Unregistered redirect_uri.' }, 400);
      }

      const rawCode = randomToken('kwcode_', 24);
      const codeHash = await sha256Hex(rawCode);
      const scope = normalizeScopeString(body.scope);
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + AUTH_CODE_TTL_MS).toISOString();

      await env.DB.prepare(
        `INSERT INTO kw_oauth_codes (code_hash, client_id, user_id, redirect_uri, code_challenge, code_challenge_method, scope, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?, 'S256', ?, ?, ?)`
      )
        .bind(codeHash, clientId, session.user.id, redirectUri, codeChallenge, scope, expiresAt, nowIso)
        .run();

      const dest = new URL(redirectUri);
      dest.searchParams.set('code', rawCode);
      if (body.state) dest.searchParams.set('state', body.state);

      return mcpJson({ redirectTo: dest.toString() });
    } catch (err) {
      return mcpJson(
        { error: err instanceof Error ? err.message : 'Authorization failed' },
        500
      );
    }
  }

  // OAuth Token Exchange (authorization_code + refresh_token)
  if (url.pathname === '/oauth/token' && request.method === 'POST') {
    const body = await readOAuthBody(request);
    const grantType = body.grant_type ?? '';

    if (grantType === 'authorization_code') {
      const code = body.code ?? '';
      const clientId = body.client_id ?? '';
      const redirectUri = body.redirect_uri ?? '';
      const codeVerifier = body.code_verifier ?? '';
      if (!code || !codeVerifier) {
        return mcpJson({ error: 'invalid_request', error_description: 'Missing code or code_verifier.' }, 400);
      }

      const codeHash = await sha256Hex(code);
      const row = await env.DB.prepare(
        `SELECT c.code_hash, c.client_id, c.user_id, c.redirect_uri, c.code_challenge, c.scope, c.expires_at,
                cl.client_name
         FROM kw_oauth_codes c
         JOIN kw_oauth_clients cl ON cl.client_id = c.client_id
         WHERE c.code_hash = ?`
      )
        .bind(codeHash)
        .first<{
          code_hash: string;
          client_id: string;
          user_id: string;
          redirect_uri: string;
          code_challenge: string;
          scope: string;
          expires_at: string;
          client_name: string;
        }>();

      if (!row) {
        return mcpJson({ error: 'invalid_grant', error_description: 'Authorization code not found or already used.' }, 400);
      }
      // Consume authorization code immediately (one-time use)
      await env.DB.prepare('DELETE FROM kw_oauth_codes WHERE code_hash = ?').bind(codeHash).run();

      if (new Date(row.expires_at).getTime() <= Date.now()) {
        return mcpJson({ error: 'invalid_grant', error_description: 'Authorization code expired.' }, 400);
      }
      if (clientId && clientId !== row.client_id) {
        return mcpJson({ error: 'invalid_grant', error_description: 'client_id mismatch.' }, 400);
      }
      if (redirectUri && redirectUri !== row.redirect_uri) {
        return mcpJson({ error: 'invalid_grant', error_description: 'redirect_uri mismatch.' }, 400);
      }

      const expectedChallenge = await sha256Base64Url(codeVerifier);
      if (expectedChallenge !== row.code_challenge) {
        return mcpJson({ error: 'invalid_grant', error_description: 'PKCE verification failed.' }, 400);
      }

      const accessToken = randomToken('kwmcp_', 32);
      const refreshToken = randomToken('kwrf_', 32);
      const tokenHash = await sha256Hex(accessToken);
      const refreshHash = await sha256Hex(refreshToken);
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + ACCESS_TOKEN_TTL_MS).toISOString();

      await env.DB.prepare(
        `INSERT INTO kw_oauth_tokens (id, user_id, client_id, client_name, token_hash, refresh_token_hash, token_type, scope, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'oauth', ?, ?, ?)`
      )
        .bind(
          `tok_${crypto.randomUUID()}`,
          row.user_id,
          row.client_id,
          row.client_name,
          tokenHash,
          refreshHash,
          row.scope,
          expiresAt,
          nowIso
        )
        .run();

      return mcpJson({
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: Math.floor(ACCESS_TOKEN_TTL_MS / 1000),
        refresh_token: refreshToken,
        scope: row.scope,
      });
    }

    if (grantType === 'refresh_token') {
      const rf = body.refresh_token ?? '';
      if (!rf) {
        return mcpJson({ error: 'invalid_request' }, 400);
      }
      const rfHash = await sha256Hex(rf);
      const existing = await env.DB.prepare(
        'SELECT id, user_id, client_id, client_name, scope FROM kw_oauth_tokens WHERE refresh_token_hash = ?'
      )
        .bind(rfHash)
        .first<{
          id: string;
          user_id: string;
          client_id: string;
          client_name: string;
          scope: string;
        }>();
      if (!existing) {
        return mcpJson({ error: 'invalid_grant' }, 400);
      }

      const accessToken = randomToken('kwmcp_', 32);
      const nextRefresh = randomToken('kwrf_', 32);
      const tokenHash = await sha256Hex(accessToken);
      const nextRefreshHash = await sha256Hex(nextRefresh);
      const expiresAt = new Date(Date.now() + ACCESS_TOKEN_TTL_MS).toISOString();

      await env.DB.prepare(
        `UPDATE kw_oauth_tokens
         SET token_hash = ?, refresh_token_hash = ?, expires_at = ?, last_used_at = ?
         WHERE id = ?`
      )
        .bind(tokenHash, nextRefreshHash, expiresAt, new Date().toISOString(), existing.id)
        .run();

      return mcpJson({
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: Math.floor(ACCESS_TOKEN_TTL_MS / 1000),
        refresh_token: nextRefresh,
        scope: existing.scope,
      });
    }

    return mcpJson({ error: 'unsupported_grant_type' }, 400);
  }

  // OAuth Revocation
  if (url.pathname === '/oauth/revoke' && request.method === 'POST') {
    const body = await readOAuthBody(request);
    if (body.token) {
      const hash = await sha256Hex(body.token);
      await env.DB.prepare(
        'DELETE FROM kw_oauth_tokens WHERE token_hash = ? OR refresh_token_hash = ?'
      )
        .bind(hash, hash)
        .run();
    }
    return mcpJson({ ok: true });
  }

  // User Settings API: List Connected AI Apps & Personal Tokens
  if (url.pathname === '/api/mcp/connections' && request.method === 'GET') {
    const session = await getSessionUser();
    if (!session) return mcpJson({ error: 'Not authenticated' }, 401);
    const rows = await env.DB.prepare(
      `SELECT id, client_id, client_name, token_type, scope, expires_at, last_used_at, created_at
       FROM kw_oauth_tokens
       WHERE user_id = ?
       ORDER BY created_at DESC`
    )
      .bind(session.user.id)
      .all();
    return mcpJson({ connections: rows.results });
  }

  // User Settings API: Create Personal MCP Bearer Token (e.g. for Gemini CLI / Antigravity)
  if (url.pathname === '/api/mcp/tokens' && request.method === 'POST') {
    const session = await getSessionUser();
    if (!session) return mcpJson({ error: 'Not authenticated' }, 401);
    try {
      const body = (await request.json()) as { name?: string; scope?: string };
      const clientName =
        typeof body.name === 'string' && body.name.trim()
          ? body.name.trim().slice(0, 60)
          : 'Personal MCP Token';
      const scope = normalizeScopeString(body.scope);
      const rawToken = randomToken('kwpat_', 32);
      const tokenHash = await sha256Hex(rawToken);
      const id = `tok_${crypto.randomUUID()}`;
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

      await env.DB.prepare(
        `INSERT INTO kw_oauth_tokens (id, user_id, client_id, client_name, token_hash, refresh_token_hash, token_type, scope, expires_at, created_at)
         VALUES (?, ?, 'personal', ?, ?, NULL, 'personal', ?, ?, ?)`
      )
        .bind(id, session.user.id, clientName, tokenHash, scope, expiresAt, nowIso)
        .run();

      return mcpJson({
        token: rawToken,
        connection: {
          id,
          client_id: 'personal',
          client_name: clientName,
          token_type: 'personal',
          scope,
          expires_at: expiresAt,
          last_used_at: null,
          created_at: nowIso,
        },
      });
    } catch {
      return mcpJson({ error: 'Failed to create token' }, 500);
    }
  }

  // User Settings API: Revoke / Disconnect an AI Connection
  if (url.pathname.startsWith('/api/mcp/connections/') && request.method === 'DELETE') {
    const session = await getSessionUser();
    if (!session) return mcpJson({ error: 'Not authenticated' }, 401);
    const id = decodeURIComponent(url.pathname.slice('/api/mcp/connections/'.length));
    if (!id) return mcpJson({ error: 'Missing connection id' }, 400);
    await env.DB.prepare('DELETE FROM kw_oauth_tokens WHERE id = ? AND user_id = ?')
      .bind(id, session.user.id)
      .run();
    return mcpJson({ ok: true });
  }

  // Streamable HTTP MCP Endpoint (/mcp)
  if (url.pathname === '/mcp') {
    const auth = await authenticateBearer(env, request);
    if (!auth) {
      return mcpJson(
        {
          error: 'unauthorized',
          error_description: 'Bearer access token required. Connect via OAuth.',
        },
        401,
        {
          'www-authenticate': `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource", scope="mcp:read mcp:write"`,
        }
      );
    }

    if (request.method === 'GET') {
      return mcpJson({
        name: 'kapitalwerk-wpms',
        version: '1.0.0',
        transport: 'streamable-http',
        authenticatedUser: auth.user.email,
        scope: auth.scope,
      });
    }

    if (request.method === 'DELETE') {
      return mcpJson({ ok: true });
    }

    if (request.method === 'POST') {
      let rpc: {
        jsonrpc?: string;
        id?: string | number | null;
        method?: string;
        params?: Record<string, unknown>;
      };
      try {
        rpc = (await request.json()) as typeof rpc;
      } catch {
        return mcpJson(
          { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } },
          400
        );
      }

      const id = rpc.id ?? null;
      const method = rpc.method ?? '';

      // Notifications have no id -> 202 Accepted
      if (rpc.id === undefined && method.startsWith('notifications/')) {
        return new Response(null, { status: 202, headers: MCP_CORS_HEADERS });
      }

      if (method === 'initialize') {
        const sessionId = request.headers.get('mcp-session-id') || `kwmcp_${crypto.randomUUID()}`;
        return mcpJson(
          {
            jsonrpc: '2.0',
            id,
            result: {
              protocolVersion: '2025-03-26',
              capabilities: { tools: {} },
              serverInfo: {
                name: 'kapitalwerk-wpms',
                version: '1.0.0',
              },
            },
          },
          200,
          { 'mcp-session-id': sessionId }
        );
      }

      if (method === 'ping') {
        return mcpJson({ jsonrpc: '2.0', id, result: {} });
      }

      if (method === 'tools/list') {
        const canWrite = hasWriteScope(auth.scope);
        const tools = canWrite
          ? MCP_TOOLS
          : MCP_TOOLS.filter((t) => t.annotations.readOnlyHint);
        return mcpJson({
          jsonrpc: '2.0',
          id,
          result: { tools },
        });
      }

      if (method === 'tools/call') {
        const params = rpc.params ?? {};
        const toolName = String(params.name ?? '');
        const toolArgs =
          params.arguments && typeof params.arguments === 'object'
            ? (params.arguments as Record<string, unknown>)
            : {};
        try {
          const result = await executeMcpTool(
            env,
            auth.user,
            auth.scope,
            toolName,
            toolArgs
          );
          return mcpJson({ jsonrpc: '2.0', id, result });
        } catch (err) {
          return mcpJson({
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: err instanceof Error ? err.message : 'Tool execution error',
                },
              ],
            },
          });
        }
      }

      return mcpJson({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }

    return mcpJson({ error: 'Method not allowed' }, 405);
  }

  return null;
}
