import { handleMcpAndOAuthRoutes } from './mcpServer';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

interface Fetcher {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_NAME?: string;
  APP_ORIGIN?: string;
  BREVO_API_KEY?: string;
  MAILJET_API_KEY?: string;
  MAILJET_API_SECRET?: string;
  EMAIL_FROM?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
}

interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface StatePayload {
  portfolios: unknown[];
  activePortfolioId: string;
  accounts: {
    timeframe: string;
    assets: unknown[];
    liabilities: unknown[];
    transactions: unknown[];
  };
  wallet: {
    entries: unknown[];
    portfolioTransfers: unknown[];
    portfolioWithdrawals: unknown[];
  };
}

const SESSION_COOKIE_NAME = 'kw_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS kw_profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS kw_portfolios (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    currency TEXT NOT NULL,
    icon TEXT,
    params_json TEXT NOT NULL,
    rows_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS kw_app_state (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS kw_users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS kw_sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kw_sessions_user_id ON kw_sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS kw_user_data (
    user_id TEXT PRIMARY KEY,
    portfolios_json TEXT NOT NULL,
    active_portfolio_id TEXT NOT NULL,
    accounts_json TEXT NOT NULL,
    wallet_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS kw_email_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    entry_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    occurrence_iso TEXT NOT NULL,
    sent_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_kw_email_dedupe ON kw_email_logs(user_id, entry_id, kind, occurrence_iso)`,
  `CREATE TABLE IF NOT EXISTS kw_push_subscriptions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kw_push_user ON kw_push_subscriptions(user_id)`,
  `CREATE TABLE IF NOT EXISTS kw_oauth_clients (
    client_id TEXT PRIMARY KEY,
    client_name TEXT NOT NULL,
    redirect_uris_json TEXT NOT NULL,
    grant_types_json TEXT NOT NULL,
    token_endpoint_auth_method TEXT NOT NULL DEFAULT 'none',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS kw_oauth_codes (
    code_hash TEXT PRIMARY KEY,
    client_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    redirect_uri TEXT NOT NULL,
    code_challenge TEXT NOT NULL,
    code_challenge_method TEXT NOT NULL DEFAULT 'S256',
    scope TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kw_oauth_codes_expires ON kw_oauth_codes(expires_at)`,
  `CREATE TABLE IF NOT EXISTS kw_oauth_tokens (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    client_id TEXT NOT NULL,
    client_name TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    refresh_token_hash TEXT,
    token_type TEXT NOT NULL DEFAULT 'oauth',
    scope TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    last_used_at TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kw_oauth_tokens_user ON kw_oauth_tokens(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_kw_oauth_tokens_refresh ON kw_oauth_tokens(refresh_token_hash)`,
] as const;

let schemaReadyPromise: Promise<void> | null = null;

/**
 * Ensures all D1 tables and indexes exist even on fresh local SQLite or remote D1 instances.
 */
function ensureSchema(db: D1Database): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = db
      .batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)))
      .then(() => undefined)
      .catch((err) => {
        schemaReadyPromise = null;
        throw err;
      });
  }
  return schemaReadyPromise;
}

function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
  });
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashPassword(password: string, existingSaltHex?: string): Promise<string> {
  const salt = existingSaltHex
    ? fromHex(existingSaltHex)
    : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const hashHex = toHex(new Uint8Array(bits));
  return `pbkdf2$${toHex(salt)}$${hashHex}`;
}

async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const computed = await hashPassword(password, parts[1]);
  return timingSafeEqual(computed, storedHash);
}

function parseCookies(request: Request): Record<string, string> {
  const header = request.headers.get('cookie') ?? '';
  const map: Record<string, string> = {};
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) map[key] = decodeURIComponent(val);
  }
  return map;
}

function buildSessionCookie(request: Request, token: string, maxAgeSeconds: number): string {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

async function getSessionUser(request: Request, env: Env): Promise<{ user: AuthUser; token: string } | null> {
  const cookies = parseCookies(request);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;

  const row = await env.DB.prepare(
    `SELECT s.token, s.expires_at, u.id, u.name, u.email, u.created_at
     FROM kw_sessions s
     JOIN kw_users u ON u.id = s.user_id
     WHERE s.token = ?`
  )
    .bind(token)
    .first<{
      token: string;
      expires_at: string;
      id: string;
      name: string;
      email: string;
      created_at: string;
    }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM kw_sessions WHERE token = ?').bind(token).run();
    return null;
  }

  return {
    token: row.token,
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      createdAt: row.created_at,
    },
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (
      (url.pathname.startsWith('/api/') && url.pathname !== '/api/setup/status') ||
      url.pathname.startsWith('/oauth/') ||
      url.pathname === '/mcp'
    ) {
      try {
        await ensureSchema(env.DB);
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Database schema initialization failed' },
          500
        );
      }
    }

    if (url.pathname === '/api/health') {
      try {
        await env.DB.prepare('SELECT 1 AS ok').first();
        return jsonResponse({
          ok: true,
          database: 'kapitalwerk-pms-db',
          emailAlertsConfigured: Boolean(
            env.BREVO_API_KEY || (env.MAILJET_API_KEY && env.MAILJET_API_SECRET)
          ),
          pushConfigured: Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY),
        });
      } catch (err) {
        return jsonResponse(
          { ok: false, error: err instanceof Error ? err.message : 'DB error' },
          500
        );
      }
    }

    if (url.pathname === '/api/notifications/status' && request.method === 'GET') {
      return jsonResponse({
        emailAlertsConfigured: Boolean(
          env.BREVO_API_KEY || (env.MAILJET_API_KEY && env.MAILJET_API_SECRET)
        ),
        pushConfigured: Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY),
      });
    }

    const mcpOrOAuthResponse = await handleMcpAndOAuthRoutes({
      request,
      url,
      env,
      getSessionUser: () => getSessionUser(request, env),
    });
    if (mcpOrOAuthResponse) {
      return mcpOrOAuthResponse;
    }

    if (url.pathname === '/api/setup/status') {
      return jsonResponse({
        inSetupServer: false,
        completed: true,
        mode: url.hostname === 'localhost' || url.hostname === '127.0.0.1' ? 'local' : 'cloudflare',
      });
    }

    // AUTH: Register
    if (url.pathname === '/api/auth/register' && request.method === 'POST') {
      try {
        const body = (await request.json()) as {
          name?: string;
          email?: string;
          password?: string;
        };
        const name = (body.name ?? '').trim();
        const email = (body.email ?? '').trim().toLowerCase();
        const password = body.password ?? '';

        if (!name || !email || !email.includes('@')) {
          return jsonResponse({ error: 'Valid name and email are required.' }, 400);
        }
        if (password.length < 6) {
          return jsonResponse(
            { error: 'Password must be at least 6 characters.' },
            400
          );
        }

        const existing = await env.DB.prepare(
          'SELECT id FROM kw_users WHERE email = ?'
        )
          .bind(email)
          .first<{ id: string }>();

        if (existing) {
          return jsonResponse(
            { error: 'An account with this email already exists.' },
            409
          );
        }

        const userId = `usr_${crypto.randomUUID()}`;
        const nowIso = new Date().toISOString();
        const passwordHash = await hashPassword(password);
        const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
        const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

        await env.DB.batch([
          env.DB.prepare(
            'INSERT INTO kw_users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)'
          ).bind(userId, name, email, passwordHash, nowIso),
          env.DB.prepare(
            'INSERT INTO kw_sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
          ).bind(token, userId, expiresAt, nowIso),
        ]);

        return jsonResponse(
          {
            user: {
              id: userId,
              name,
              email,
              createdAt: nowIso,
            },
          },
          201,
          {
            'set-cookie': buildSessionCookie(
              request,
              token,
              Math.floor(SESSION_TTL_MS / 1000)
            ),
          }
        );
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Registration failed' },
          500
        );
      }
    }

    // AUTH: Login
    if (url.pathname === '/api/auth/login' && request.method === 'POST') {
      try {
        const body = (await request.json()) as {
          email?: string;
          password?: string;
        };
        const email = (body.email ?? '').trim().toLowerCase();
        const password = body.password ?? '';

        if (!email || !password) {
          return jsonResponse({ error: 'Email and password are required.' }, 400);
        }

        const userRow = await env.DB.prepare(
          'SELECT id, name, email, password_hash, created_at FROM kw_users WHERE email = ?'
        )
          .bind(email)
          .first<{
            id: string;
            name: string;
            email: string;
            password_hash: string;
            created_at: string;
          }>();

        if (!userRow || !(await verifyPassword(password, userRow.password_hash))) {
          return jsonResponse({ error: 'Invalid email or password.' }, 401);
        }

        const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
        const nowIso = new Date().toISOString();
        const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

        await env.DB.prepare(
          'INSERT INTO kw_sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
        )
          .bind(token, userRow.id, expiresAt, nowIso)
          .run();

        return jsonResponse(
          {
            user: {
              id: userRow.id,
              name: userRow.name,
              email: userRow.email,
              createdAt: userRow.created_at,
            },
          },
          200,
          {
            'set-cookie': buildSessionCookie(
              request,
              token,
              Math.floor(SESSION_TTL_MS / 1000)
            ),
          }
        );
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Login failed' },
          500
        );
      }
    }

    // AUTH: Logout
    if (url.pathname === '/api/auth/logout' && request.method === 'POST') {
      const cookies = parseCookies(request);
      const token = cookies[SESSION_COOKIE_NAME];
      if (token) {
        await env.DB.prepare('DELETE FROM kw_sessions WHERE token = ?')
          .bind(token)
          .run();
      }
      return jsonResponse(
        { ok: true },
        200,
        { 'set-cookie': buildSessionCookie(request, '', 0) }
      );
    }

    // AUTH: Current User
    if (url.pathname === '/api/auth/me' && request.method === 'GET') {
      const session = await getSessionUser(request, env);
      return jsonResponse({ user: session ? session.user : null });
    }

    // AUTH: Update Profile (Name, Email, Password with old password verification)
    if (url.pathname === '/api/auth/profile' && request.method === 'PATCH') {
      const session = await getSessionUser(request, env);
      if (!session) {
        return jsonResponse({ error: 'Not authenticated' }, 401);
      }

      try {
        const body = (await request.json()) as {
          name?: string;
          email?: string;
          oldPassword?: string;
          newPassword?: string;
        };
        const nextName = (body.name ?? session.user.name).trim();
        const nextEmail = (body.email ?? session.user.email).trim().toLowerCase();
        const oldPassword = body.oldPassword ?? '';
        const newPassword = body.newPassword ?? '';

        if (!nextName || !nextEmail || !nextEmail.includes('@')) {
          return jsonResponse({ error: 'Valid name and email are required.' }, 400);
        }

        if (nextEmail !== session.user.email) {
          const emailOwner = await env.DB.prepare(
            'SELECT id FROM kw_users WHERE email = ? AND id != ?'
          )
            .bind(nextEmail, session.user.id)
            .first<{ id: string }>();
          if (emailOwner) {
            return jsonResponse(
              { error: 'Another account already uses this email.' },
              409
            );
          }
        }

        const userRow = await env.DB.prepare(
          'SELECT password_hash, created_at FROM kw_users WHERE id = ?'
        )
          .bind(session.user.id)
          .first<{ password_hash: string; created_at: string }>();

        if (!userRow) {
          return jsonResponse({ error: 'User not found.' }, 404);
        }

        let nextPasswordHash = userRow.password_hash;
        if (newPassword.length > 0) {
          if (!oldPassword) {
            return jsonResponse(
              { error: 'Enter your current password to set a new password.' },
              400
            );
          }
          const validOld = await verifyPassword(oldPassword, userRow.password_hash);
          if (!validOld) {
            return jsonResponse({ error: 'Current password is incorrect.' }, 401);
          }
          if (newPassword.length < 6) {
            return jsonResponse(
              { error: 'New password must be at least 6 characters.' },
              400
            );
          }
          nextPasswordHash = await hashPassword(newPassword);
        }

        await env.DB.prepare(
          'UPDATE kw_users SET name = ?, email = ?, password_hash = ? WHERE id = ?'
        )
          .bind(nextName, nextEmail, nextPasswordHash, session.user.id)
          .run();

        return jsonResponse({
          user: {
            id: session.user.id,
            name: nextName,
            email: nextEmail,
            createdAt: userRow.created_at,
          },
        });
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Failed to update profile' },
          500
        );
      }
    }

    // AUTH: Delete Account Permanently
    if (url.pathname === '/api/auth/account' && request.method === 'DELETE') {
      const session = await getSessionUser(request, env);
      if (!session) {
        return jsonResponse({ error: 'Not authenticated' }, 401);
      }

      try {
        await env.DB.batch([
          env.DB.prepare('DELETE FROM kw_oauth_tokens WHERE user_id = ?').bind(
            session.user.id
          ),
          env.DB.prepare('DELETE FROM kw_oauth_codes WHERE user_id = ?').bind(
            session.user.id
          ),
          env.DB.prepare('DELETE FROM kw_push_subscriptions WHERE user_id = ?').bind(
            session.user.id
          ),
          env.DB.prepare('DELETE FROM kw_email_logs WHERE user_id = ?').bind(
            session.user.id
          ),
          env.DB.prepare('DELETE FROM kw_user_data WHERE user_id = ?').bind(
            session.user.id
          ),
          env.DB.prepare('DELETE FROM kw_sessions WHERE user_id = ?').bind(
            session.user.id
          ),
          env.DB.prepare('DELETE FROM kw_users WHERE id = ?').bind(session.user.id),
        ]);

        return jsonResponse(
          { ok: true },
          200,
          { 'set-cookie': buildSessionCookie(request, '', 0) }
        );
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Failed to delete account' },
          500
        );
      }
    }

    // USER-SCOPED STATE (Strictly isolated per authenticated user)
    if (url.pathname === '/api/state') {
      const session = await getSessionUser(request, env);
      if (!session) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      if (request.method === 'GET') {
        try {
          const row = await env.DB.prepare(
            'SELECT portfolios_json, active_portfolio_id, accounts_json, wallet_json FROM kw_user_data WHERE user_id = ?'
          )
            .bind(session.user.id)
            .first<{
              portfolios_json: string;
              active_portfolio_id: string;
              accounts_json: string;
              wallet_json: string;
            }>();

          if (!row) {
            return jsonResponse({
              userProfile: session.user,
              portfolios: [],
              activePortfolioId: '',
              accounts: null,
              wallet: null,
            });
          }

          return jsonResponse({
            userProfile: session.user,
            portfolios: JSON.parse(row.portfolios_json),
            activePortfolioId: row.active_portfolio_id,
            accounts: JSON.parse(row.accounts_json),
            wallet: JSON.parse(row.wallet_json),
          });
        } catch (err) {
          return jsonResponse(
            { error: err instanceof Error ? err.message : 'Failed to load user state' },
            500
          );
        }
      }

      if (request.method === 'PUT') {
        try {
          const body = (await request.json()) as StatePayload;
          const nowIso = new Date().toISOString();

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
              session.user.id,
              JSON.stringify(body.portfolios ?? []),
              body.activePortfolioId ?? '',
              JSON.stringify(body.accounts ?? {}),
              JSON.stringify(body.wallet ?? {}),
              nowIso
            )
            .run();

          return jsonResponse({ ok: true, savedAt: nowIso });
        } catch (err) {
          return jsonResponse(
            { error: err instanceof Error ? err.message : 'Failed to save user state' },
            500
          );
        }
      }

      return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    if (url.pathname === '/api/push/public-key' && request.method === 'GET') {
      return jsonResponse({ publicKey: env.VAPID_PUBLIC_KEY ?? null });
    }

    if (url.pathname === '/api/push/subscribe' && request.method === 'POST') {
      const session = await getSessionUser(request, env);
      if (!session) {
        return jsonResponse({ error: 'Not authenticated' }, 401);
      }
      try {
        const body = (await request.json()) as {
          endpoint?: string;
          keys?: { p256dh?: string; auth?: string };
        };
        const endpoint = body.endpoint?.trim();
        const p256dh = body.keys?.p256dh?.trim();
        const auth = body.keys?.auth?.trim();
        if (!endpoint || !p256dh || !auth) {
          return jsonResponse({ error: 'Invalid push subscription payload' }, 400);
        }
        const nowIso = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO kw_push_subscriptions (id, user_id, endpoint, p256dh, auth, created_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(endpoint) DO UPDATE SET
             user_id = excluded.user_id,
             p256dh = excluded.p256dh,
             auth = excluded.auth`
        )
          .bind(`push_${crypto.randomUUID()}`, session.user.id, endpoint, p256dh, auth, nowIso)
          .run();
        return jsonResponse({ ok: true });
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Failed to save push subscription' },
          500
        );
      }
    }

    if (url.pathname === '/api/push/unsubscribe' && request.method === 'POST') {
      const session = await getSessionUser(request, env);
      if (!session) {
        return jsonResponse({ error: 'Not authenticated' }, 401);
      }
      try {
        const body = (await request.json()) as { endpoint?: string };
        if (body.endpoint) {
          await env.DB.prepare(
            'DELETE FROM kw_push_subscriptions WHERE user_id = ? AND endpoint = ?'
          )
            .bind(session.user.id, body.endpoint)
            .run();
        }
        return jsonResponse({ ok: true });
      } catch {
        return jsonResponse({ ok: false }, 500);
      }
    }

    if (url.pathname === '/api/notifications/send-once' && request.method === 'POST') {
      const session = await getSessionUser(request, env);
      if (!session) {
        return jsonResponse({ error: 'Not authenticated' }, 401);
      }

      try {
        const body = (await request.json()) as {
          entryId?: string;
          kind?: 'credit' | 'debit';
          name?: string;
          amount?: number;
          currency?: string;
        };
        const kind = body.kind === 'debit' ? 'debit' : 'credit';
        const name = (body.name ?? 'Scheduled Entry').trim();
        const amount = Number(body.amount ?? 0);
        const currency = body.currency ?? '$';
        const entryId = body.entryId ?? `once_${Date.now()}`;
        const nowIso = new Date().toISOString();

        const { subject, html, text } = buildScheduleEmail({
          appOrigin: env.APP_ORIGIN || url.origin,
          userName: session.user.name,
          kind,
          phase: 'confirmed',
          entryName: name,
          amountText: `${currency}${amount.toFixed(2)}`,
          whenText: 'Processed immediately',
        });

        const sent = await sendTransactionalEmail(
          env,
          session.user.email,
          session.user.name,
          subject,
          html,
          text
        );

        await sendPushToUser(env, session.user.id, {
          title: kind === 'credit' ? `Asset Credited: ${name}` : `Liability Debited: ${name}`,
          body: `${kind === 'credit' ? '+' : '-'}${currency}${amount.toFixed(2)} recorded in your Accounts & Wallet.`,
          tag: `kw_once_${entryId}`,
          url: '/accounts',
        });

        if (sent) {
          await recordEmailLog(env, session.user.id, entryId, 'confirmed', nowIso);
        }

        return jsonResponse({ ok: true, sent });
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Failed to send notification' },
          500
        );
      }
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(
    _controller: { scheduledTime: number; cron: string },
    env: Env,
    ctx: { waitUntil: (promise: Promise<unknown>) => void }
  ): Promise<void> {
    ctx.waitUntil(processScheduledEmailNotifications(env));
  },
};

interface WorkerAccountEntry {
  id: string;
  name: string;
  icon: string;
  amount: number;
  frequency: 'once' | 'daily' | 'weekly' | 'monthly' | 'half-yearly' | 'yearly';
  schedule?: {
    time?: string;
    dayOfWeek?: number;
    dayOfMonth?: number;
    monthOfYear?: number;
    timezoneOffsetMinutes?: number;
  };
  emailNotifications?: boolean;
  createdAt?: string;
  lastProcessedAt?: string | null;
  occurrencesCount?: number;
}

function parseTimeParts(timeStr?: string): { hours: number; minutes: number } {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) {
    return { hours: 9, minutes: 0 };
  }
  const [h, m] = timeStr.split(':').map(Number);
  return {
    hours: Number.isFinite(h) ? Math.min(23, Math.max(0, h)) : 9,
    minutes: Number.isFinite(m) ? Math.min(59, Math.max(0, m)) : 0,
  };
}

function workerDaysInMonth(year: number, month0: number): number {
  return new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
}

/**
 * Computes the next scheduled UTC Date strictly after `afterUtc`,
 * respecting the user's `timezoneOffsetMinutes` (`Date.getTimezoneOffset()`).
 */
function getNextOccurrenceUtc(
  entry: WorkerAccountEntry,
  afterUtc: Date
): Date | null {
  if (entry.frequency === 'once') return null;

  const schedule = entry.schedule ?? {};
  const tzOffsetMs = (schedule.timezoneOffsetMinutes ?? 0) * 60_000;
  // Shift UTC timestamp into pseudo-local UTC so UTC getters/setters match user's local clock
  const localAfter = new Date(afterUtc.getTime() - tzOffsetMs);
  const { hours, minutes } = parseTimeParts(schedule.time);

  let localNext: Date;
  if (entry.frequency === 'daily') {
    localNext = new Date(
      Date.UTC(
        localAfter.getUTCFullYear(),
        localAfter.getUTCMonth(),
        localAfter.getUTCDate(),
        hours,
        minutes,
        0,
        0
      )
    );
    if (localNext <= localAfter) {
      localNext.setUTCDate(localNext.getUTCDate() + 1);
    }
  } else if (entry.frequency === 'weekly') {
    const targetDow = schedule.dayOfWeek ?? 1;
    localNext = new Date(
      Date.UTC(
        localAfter.getUTCFullYear(),
        localAfter.getUTCMonth(),
        localAfter.getUTCDate(),
        hours,
        minutes,
        0,
        0
      )
    );
    let diff = (targetDow - localNext.getUTCDay() + 7) % 7;
    if (diff === 0 && localNext <= localAfter) diff = 7;
    localNext.setUTCDate(localNext.getUTCDate() + diff);
  } else if (entry.frequency === 'monthly') {
    const targetDom = Math.min(31, Math.max(1, schedule.dayOfMonth ?? 1));
    let year = localAfter.getUTCFullYear();
    let month = localAfter.getUTCMonth();
    let dom = Math.min(targetDom, workerDaysInMonth(year, month));
    localNext = new Date(Date.UTC(year, month, dom, hours, minutes, 0, 0));
    if (localNext <= localAfter) {
      month += 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
      dom = Math.min(targetDom, workerDaysInMonth(year, month));
      localNext = new Date(Date.UTC(year, month, dom, hours, minutes, 0, 0));
    }
  } else if (entry.frequency === 'half-yearly') {
    const m1 = ((schedule.monthOfYear ?? 1) - 1 + 12) % 12;
    const m2 = (m1 + 6) % 12;
    const targetDom = Math.min(31, Math.max(1, schedule.dayOfMonth ?? 1));
    const startYear = localAfter.getUTCFullYear();
    const candidates: Date[] = [];
    for (const y of [startYear, startYear + 1]) {
      for (const m of [m1, m2].sort((a, b) => a - b)) {
        const dom = Math.min(targetDom, workerDaysInMonth(y, m));
        candidates.push(new Date(Date.UTC(y, m, dom, hours, minutes, 0, 0)));
      }
    }
    localNext = candidates.find((c) => c > localAfter) ?? candidates[0];
  } else {
    const targetMonth = ((schedule.monthOfYear ?? 1) - 1 + 12) % 12;
    const targetDom = Math.min(31, Math.max(1, schedule.dayOfMonth ?? 1));
    let year = localAfter.getUTCFullYear();
    let dom = Math.min(targetDom, workerDaysInMonth(year, targetMonth));
    localNext = new Date(Date.UTC(year, targetMonth, dom, hours, minutes, 0, 0));
    if (localNext <= localAfter) {
      year += 1;
      dom = Math.min(targetDom, workerDaysInMonth(year, targetMonth));
      localNext = new Date(Date.UTC(year, targetMonth, dom, hours, minutes, 0, 0));
    }
  }

  return new Date(localNext.getTime() + tzOffsetMs);
}

async function hasEmailLog(
  env: Env,
  userId: string,
  entryId: string,
  kind: 'reminder_8h' | 'confirmed',
  occurrenceIso: string
): Promise<boolean> {
  const row = await env.DB.prepare(
    'SELECT id FROM kw_email_logs WHERE user_id = ? AND entry_id = ? AND kind = ? AND occurrence_iso = ? LIMIT 1'
  )
    .bind(userId, entryId, kind, occurrenceIso)
    .first<{ id: string }>();
  return Boolean(row);
}

async function recordEmailLog(
  env: Env,
  userId: string,
  entryId: string,
  kind: 'reminder_8h' | 'confirmed',
  occurrenceIso: string
): Promise<void> {
  const id = `em_${crypto.randomUUID()}`;
  await env.DB.prepare(
    'INSERT OR IGNORE INTO kw_email_logs (id, user_id, entry_id, kind, occurrence_iso, sent_at) VALUES (?, ?, ?, ?, ?, ?)'
  )
    .bind(id, userId, entryId, kind, occurrenceIso, new Date().toISOString())
    .run();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildScheduleEmail(opts: {
  appOrigin: string;
  userName: string;
  kind: 'credit' | 'debit';
  phase: 'reminder_8h' | 'confirmed';
  entryName: string;
  amountText: string;
  whenText: string;
}): { subject: string; html: string; text: string } {
  const actionWord = opts.kind === 'credit' ? 'Credit' : 'Debit';
  const actionVerb = opts.kind === 'credit' ? 'credited to' : 'debited from';
  const isReminder = opts.phase === 'reminder_8h';
  const logoUrl = `${opts.appOrigin}/Feednexa%20hahaha-rounded.png?v=2`;

  const subject = isReminder
    ? `[KapitalWerk] Upcoming ${actionWord} in 8h: ${opts.entryName} (${opts.amountText})`
    : `[KapitalWerk] ${actionWord} Confirmed: ${opts.entryName} (${opts.amountText})`;

  const badgeLabel = isReminder
    ? '8-Hour Advance Reminder'
    : `${actionWord} Confirmed`;

  const headline = isReminder
    ? `Upcoming ${actionWord} in ~8 Hours`
    : `${actionWord} Completed`;

  const safeName = escapeHtml(opts.userName);
  const safeEntry = escapeHtml(opts.entryName);
  const safeAmount = escapeHtml(opts.amountText);
  const safeWhen = escapeHtml(opts.whenText);

  const bodyCopy = isReminder
    ? `Hi ${safeName}, your scheduled ${opts.kind === 'credit' ? 'asset income' : 'liability expense'} <strong>${safeEntry}</strong> (${safeAmount}) will be ${actionVerb} your Accounts &amp; Wallet in approximately 8 hours (${safeWhen}).`
    : `Hi ${safeName}, your scheduled ${opts.kind === 'credit' ? 'asset income' : 'liability expense'} <strong>${safeEntry}</strong> (${safeAmount}) has been ${actionVerb} your Accounts &amp; Wallet (${safeWhen}).`;

  const text = `KapitalWerk | WPMS\n${headline}\n\n${bodyCopy.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')}\n\nView Accounts: ${opts.appOrigin}/accounts`;

  const badgeBg = isReminder ? '#F4F0FF' : opts.kind === 'credit' ? '#ECFDF5' : '#FFF1F2';
  const badgeColor = isReminder ? '#5628D9' : opts.kind === 'credit' ? '#047857' : '#E11D48';
  const badgeBorder = isReminder ? '#D4C6FB' : opts.kind === 'credit' ? '#A7F3D0' : '#FECDD3';
  const amountColor = opts.kind === 'credit' ? '#047857' : '#E11D48';

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@600;700&family=Open+Sans:wght@600;700&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet" />
  </head>
  <body style="margin:0; padding:0; background-color:#F8F6FF; font-family:'Source Sans 3', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color:#0F172A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8F6FF; padding:28px 14px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px; background-color:#FFFFFF; border:1px solid #D4C6FB; border-radius:18px; overflow:hidden; box-shadow:0 8px 28px rgba(53,22,138,0.08);">
            <!-- Brand Header with Logo + KapitalWerk in IBM Plex Sans -->
            <tr>
              <td style="padding:20px 24px; border-bottom:1px solid #E6DEFF; background-color:#FFFFFF;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <table role="presentation" cellspacing="0" cellpadding="0">
                        <tr>
                          <td style="vertical-align:middle; padding-right:10px;">
                            <img src="${logoUrl}" width="36" height="36" alt="KapitalWerk" style="display:block; border-radius:10px; border:1px solid #E6DEFF;" />
                          </td>
                          <td style="vertical-align:middle;">
                            <span style="font-family:'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size:20px; font-weight:700; letter-spacing:-0.02em; color:#35168A;">
                              KapitalWerk
                            </span>
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td align="right" style="vertical-align:middle;">
                      <span style="display:inline-block; font-family:'Open Sans', sans-serif; font-size:11px; font-weight:700; color:${badgeColor}; background-color:${badgeBg}; border:1px solid ${badgeBorder}; padding:5px 10px; border-radius:999px;">
                        ${badgeLabel}
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Violet Hero Strip -->
            <tr>
              <td style="background:linear-gradient(135deg, #5628D9 0%, #35168A 100%); padding:20px 24px; color:#FFFFFF;">
                <div style="font-family:'IBM Plex Sans', sans-serif; font-size:19px; font-weight:700; line-height:1.3;">
                  ${headline}
                </div>
                <div style="font-size:13px; color:#E6DEFF; margin-top:4px;">
                  Automated schedule alert from your KapitalWerk Accounts
                </div>
              </td>
            </tr>

            <!-- Body & Details Card -->
            <tr>
              <td style="padding:22px 24px;">
                <p style="margin:0 0 16px; font-size:14px; line-height:1.65; color:#334155;">
                  ${bodyCopy}
                </p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8F6FF; border:1px solid #E6DEFF; border-radius:14px; margin-bottom:20px;">
                  <tr>
                    <td style="padding:14px 16px;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        <tr>
                          <td style="font-size:12px; color:#64748B; padding-bottom:6px;">Entry</td>
                          <td align="right" style="font-family:'IBM Plex Sans', sans-serif; font-size:14px; font-weight:700; color:#35168A; padding-bottom:6px;">
                            ${safeEntry}
                          </td>
                        </tr>
                        <tr>
                          <td style="font-size:12px; color:#64748B; padding-bottom:6px;">Type</td>
                          <td align="right" style="font-size:13px; font-weight:600; color:#334155; padding-bottom:6px;">
                            ${opts.kind === 'credit' ? 'Asset Income (Credit)' : 'Liability Expense (Debit)'}
                          </td>
                        </tr>
                        <tr>
                          <td style="font-size:12px; color:#64748B; padding-bottom:8px;">Scheduled Time</td>
                          <td align="right" style="font-size:13px; font-weight:600; color:#334155; padding-bottom:8px;">
                            ${safeWhen}
                          </td>
                        </tr>
                        <tr>
                          <td style="border-top:1px solid #E6DEFF; padding-top:10px; font-size:12px; font-weight:600; color:#475569;">
                            Amount
                          </td>
                          <td align="right" style="border-top:1px solid #E6DEFF; padding-top:10px; font-family:'IBM Plex Sans', sans-serif; font-size:18px; font-weight:700; color:${amountColor};">
                            ${opts.kind === 'credit' ? '+' : '-'}${safeAmount}
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <a href="${opts.appOrigin}/accounts" style="display:inline-block; background-color:#5628D9; color:#FFFFFF; text-decoration:none; font-family:'Open Sans', sans-serif; font-weight:600; font-size:13px; padding:11px 20px; border-radius:10px;">
                  Open KapitalWerk Accounts
                </a>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:14px 24px; background-color:#F8F6FF; border-top:1px solid #E6DEFF; font-size:11px; color:#64748B;">
                You received this email because notifications are enabled for this scheduled entry in KapitalWerk | WPMS.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

async function sendTransactionalEmail(
  env: Env,
  toEmail: string,
  toName: string,
  subject: string,
  htmlContent: string,
  textContent: string
): Promise<boolean> {
  const fromRaw = env.EMAIL_FROM || 'KapitalWerk <noreply@localhost>';
  const match = fromRaw.match(/^(.*)<([^>]+)>$/);
  const senderName = match ? match[1].trim() : 'KapitalWerk';
  const senderEmail = match ? match[2].trim() : fromRaw.trim();

  if (env.BREVO_API_KEY) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.BREVO_API_KEY,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: toEmail, name: toName }],
        subject,
        htmlContent,
        textContent,
      }),
    });
    return res.ok;
  }

  if (env.MAILJET_API_KEY && env.MAILJET_API_SECRET) {
    const auth = btoa(`${env.MAILJET_API_KEY}:${env.MAILJET_API_SECRET}`);
    const res = await fetch('https://api.mailjet.com/v3.1/send', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        Messages: [
          {
            From: { Email: senderEmail, Name: senderName },
            To: [{ Email: toEmail, Name: toName }],
            Subject: subject,
            TextPart: textContent,
            HTMLPart: htmlContent,
          },
        ],
      }),
    });
    return res.ok;
  }

  return false;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): Uint8Array {
  const padding = '='.repeat((4 - (str.length % 4)) % 4);
  const base64 = (str + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

async function createVapidJwt(
  env: Env,
  audience: string
): Promise<string | null> {
  if (!env.VAPID_PRIVATE_KEY || !env.VAPID_PUBLIC_KEY) return null;
  const jwk = JSON.parse(env.VAPID_PRIVATE_KEY) as JsonWebKey;
  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const enc = new TextEncoder();
  const header = base64UrlEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const exp = Math.floor(Date.now() / 1000) + 12 * 60 * 60;
  const sub = env.VAPID_SUBJECT || 'mailto:admin@localhost';
  const payload = base64UrlEncode(enc.encode(JSON.stringify({ aud: audience, exp, sub })));
  const unsigned = `${header}.${payload}`;

  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    enc.encode(unsigned)
  );
  return `${unsigned}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function sendWebPushNotification(
  env: Env,
  sub: { id: string; endpoint: string; p256dh: string; auth: string },
  payloadObj: { title: string; body: string; tag?: string; url?: string }
): Promise<boolean> {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return false;
  try {
    const endpointUrl = new URL(sub.endpoint);
    const jwt = await createVapidJwt(env, endpointUrl.origin);
    if (!jwt) return false;

    const enc = new TextEncoder();
    const clientPubBytes = base64UrlDecode(sub.p256dh);
    const authBytes = base64UrlDecode(sub.auth);

    const ephemeral = (await crypto.subtle.generateKey(
      { name: 'ECDH', namedCurve: 'P-256' },
      true,
      ['deriveBits']
    )) as CryptoKeyPair;

    const ephemeralPubRaw = new Uint8Array(
      await crypto.subtle.exportKey('raw', ephemeral.publicKey)
    );
    const clientPubKey = await crypto.subtle.importKey(
      'raw',
      clientPubBytes as BufferSource,
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      []
    );

    const sharedSecret = new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'ECDH', public: clientPubKey },
        ephemeral.privateKey,
        256
      )
    );

    const prkKey = await crypto.subtle.importKey('raw', sharedSecret, 'HKDF', false, [
      'deriveBits',
    ]);
    const infoWebPush = concatBytes(
      enc.encode('WebPush: info\0'),
      clientPubBytes,
      ephemeralPubRaw
    );
    const ikm = new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'HKDF', hash: 'SHA-256', salt: authBytes as BufferSource, info: infoWebPush as BufferSource },
        prkKey,
        256
      )
    );

    const salt = crypto.getRandomValues(new Uint8Array(16));
    const ikmKey = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
    const cek = new Uint8Array(
      await crypto.subtle.deriveBits(
        {
          name: 'HKDF',
          hash: 'SHA-256',
          salt,
          info: enc.encode('Content-Encoding: aes128gcm\0'),
        },
        ikmKey,
        128
      )
    );
    const nonce = new Uint8Array(
      await crypto.subtle.deriveBits(
        {
          name: 'HKDF',
          hash: 'SHA-256',
          salt,
          info: enc.encode('Content-Encoding: nonce\0'),
        },
        ikmKey,
        96
      )
    );

    const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, [
      'encrypt',
    ]);
    const plaintext = concatBytes(enc.encode(JSON.stringify(payloadObj)), new Uint8Array([2]));
    const ciphertext = new Uint8Array(
      await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, plaintext as BufferSource)
    );

    const recordSize = new Uint8Array(4);
    new DataView(recordSize.buffer).setUint32(0, 4096, false);
    const body = concatBytes(
      salt,
      recordSize,
      new Uint8Array([ephemeralPubRaw.length]),
      ephemeralPubRaw,
      ciphertext
    );

    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`,
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: '86400',
      },
      body: body as BodyInit,
    });

    if (res.status === 404 || res.status === 410) {
      await env.DB.prepare('DELETE FROM kw_push_subscriptions WHERE id = ?').bind(sub.id).run();
    }
    return res.ok;
  } catch {
    return false;
  }
}

async function sendPushToUser(
  env: Env,
  userId: string,
  payload: { title: string; body: string; tag?: string; url?: string }
): Promise<boolean> {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return false;
  const { results } = await env.DB.prepare(
    'SELECT id, endpoint, p256dh, auth FROM kw_push_subscriptions WHERE user_id = ?'
  )
    .bind(userId)
    .all<{ id: string; endpoint: string; p256dh: string; auth: string }>();

  let anySent = false;
  for (const sub of results) {
    const ok = await sendWebPushNotification(env, sub, payload);
    if (ok) anySent = true;
  }
  return anySent;
}

async function processScheduledEmailNotifications(env: Env): Promise<void> {
  await ensureSchema(env.DB);
  const hasEmail = Boolean(
    env.BREVO_API_KEY || (env.MAILJET_API_KEY && env.MAILJET_API_SECRET)
  );
  const hasPush = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
  if (!hasEmail && !hasPush) {
    return;
  }

  const now = new Date();
  const eightHoursMs = 8 * 60 * 60 * 1000;
  const appOrigin = env.APP_ORIGIN || 'http://localhost:8787';

  const { results } = await env.DB.prepare(
    `SELECT d.user_id, d.portfolios_json, d.active_portfolio_id, d.accounts_json, u.name, u.email
     FROM kw_user_data d
     JOIN kw_users u ON u.id = d.user_id`
  ).all<{
    user_id: string;
    portfolios_json: string;
    active_portfolio_id: string;
    accounts_json: string;
    name: string;
    email: string;
  }>();

  for (const row of results) {
    try {
      const portfolios = JSON.parse(row.portfolios_json || '[]') as Array<{
        id: string;
        currency?: string;
      }>;
      const activePortfolio =
        portfolios.find((p) => p.id === row.active_portfolio_id) ?? portfolios[0];
      const currency = activePortfolio?.currency ?? '$';

      const accounts = JSON.parse(row.accounts_json || '{}') as {
        timeframe?: string;
        assets?: WorkerAccountEntry[];
        liabilities?: WorkerAccountEntry[];
        transactions?: Array<{
          id: string;
          entryId: string;
          kind: 'credit' | 'debit';
          name: string;
          icon: string;
          amount: number;
          timestamp: string;
        }>;
      };

      const assets = Array.isArray(accounts.assets) ? accounts.assets : [];
      const liabilities = Array.isArray(accounts.liabilities) ? accounts.liabilities : [];
      const transactions = Array.isArray(accounts.transactions) ? accounts.transactions : [];
      let stateMutated = false;

      const processList = async (
        list: WorkerAccountEntry[],
        kind: 'credit' | 'debit'
      ) => {
        for (const entry of list) {
          if (!entry.emailNotifications || entry.frequency === 'once') continue;

          // 1. Check due occurrences <= now
          const anchor = new Date(entry.lastProcessedAt ?? entry.createdAt ?? now.toISOString());
          let cursor = Number.isNaN(anchor.getTime()) ? new Date(now) : anchor;
          const dueIsos: string[] = [];

          for (let i = 0; i < 64; i++) {
            const next = getNextOccurrenceUtc(entry, cursor);
            if (!next || next > now) break;
            dueIsos.push(next.toISOString());
            cursor = next;
          }

          if (dueIsos.length > 0) {
            for (const occIso of dueIsos) {
              transactions.unshift({
                id: `tx_${Date.now()}_${entry.id}_${Math.random().toString(36).slice(2, 6)}`,
                entryId: entry.id,
                kind,
                name: entry.name,
                icon: entry.icon,
                amount: entry.amount,
                timestamp: occIso,
              });
            }
            entry.lastProcessedAt = dueIsos[dueIsos.length - 1];
            entry.occurrencesCount = (entry.occurrencesCount ?? 0) + dueIsos.length;
            stateMutated = true;

            const latestIso = dueIsos[dueIsos.length - 1];
            if (!(await hasEmailLog(env, row.user_id, entry.id, 'confirmed', latestIso))) {
              const { subject, html, text } = buildScheduleEmail({
                appOrigin,
                userName: row.name,
                kind,
                phase: 'confirmed',
                entryName: entry.name,
                amountText: `${currency}${Number(entry.amount).toFixed(2)}`,
                whenText: entry.schedule?.time ?? 'Scheduled time',
              });
              const emailSent = await sendTransactionalEmail(
                env,
                row.email,
                row.name,
                subject,
                html,
                text
              );
              const pushSent = await sendPushToUser(env, row.user_id, {
                title:
                  kind === 'credit'
                    ? `Asset Credited: ${entry.name}`
                    : `Liability Debited: ${entry.name}`,
                body: `${kind === 'credit' ? '+' : '-'}${currency}${Number(entry.amount).toFixed(2)} processed in Accounts & Wallet.`,
                tag: `kw_confirmed_${entry.id}_${latestIso}`,
                url: '/accounts',
              });
              if (emailSent || pushSent) {
                await recordEmailLog(env, row.user_id, entry.id, 'confirmed', latestIso);
              }
            }
          }

          // 2. Check upcoming occurrence within the next 8 hours
          const upcoming = getNextOccurrenceUtc(entry, now);
          if (upcoming) {
            const diffMs = upcoming.getTime() - now.getTime();
            if (diffMs > 0 && diffMs <= eightHoursMs) {
              const upcomingIso = upcoming.toISOString();
              if (!(await hasEmailLog(env, row.user_id, entry.id, 'reminder_8h', upcomingIso))) {
                const { subject, html, text } = buildScheduleEmail({
                  appOrigin,
                  userName: row.name,
                  kind,
                  phase: 'reminder_8h',
                  entryName: entry.name,
                  amountText: `${currency}${Number(entry.amount).toFixed(2)}`,
                  whenText: entry.schedule?.time ?? 'Scheduled time',
                });
                const emailSent = await sendTransactionalEmail(
                  env,
                  row.email,
                  row.name,
                  subject,
                  html,
                  text
                );
                const pushSent = await sendPushToUser(env, row.user_id, {
                  title:
                    kind === 'credit'
                      ? `Upcoming Credit in ~8h: ${entry.name}`
                      : `Upcoming Debit in ~8h: ${entry.name}`,
                  body: `${currency}${Number(entry.amount).toFixed(2)} scheduled at ${entry.schedule?.time ?? 'scheduled time'}.`,
                  tag: `kw_rem8h_${entry.id}_${upcomingIso}`,
                  url: '/accounts',
                });
                if (emailSent || pushSent) {
                  await recordEmailLog(env, row.user_id, entry.id, 'reminder_8h', upcomingIso);
                }
              }
            }
          }
        }
      };

      await processList(assets, 'credit');
      await processList(liabilities, 'debit');

      if (stateMutated) {
        await env.DB.prepare(
          'UPDATE kw_user_data SET accounts_json = ?, updated_at = ? WHERE user_id = ?'
        )
          .bind(
            JSON.stringify({
              ...accounts,
              assets,
              liabilities,
              transactions: transactions.slice(0, 500),
            }),
            now.toISOString(),
            row.user_id
          )
          .run();
      }
    } catch {
      // Continue processing remaining users even if one row fails.
    }
  }
}
