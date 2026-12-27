import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, data, status = 200) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(data));
}

function runProcess(command, { cwd, env, stdinText, onLine } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, {
      cwd,
      env: { ...process.env, ...(env || {}), WRANGLER_HIDE_BANNER: 'true' },
      shell: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout?.on('data', (chunk) => {
      const text = chunk.toString();
      stdout += text;
      if (onLine) {
        text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .forEach(onLine);
      }
    });

    child.stderr?.on('data', (chunk) => {
      const text = chunk.toString();
      stderr += text;
      if (onLine) {
        text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .forEach(onLine);
      }
    });

    if (stdinText && child.stdin) {
      child.stdin.write(stdinText);
      child.stdin.end();
    } else if (child.stdin) {
      child.stdin.end();
    }

    child.on('close', (code) => {
      resolve({ code: code ?? 1, stdout, stderr });
    });

    child.on('error', (err) => {
      resolve({ code: 1, stdout, stderr: err.message });
    });
  });
}

function generateVapidPair() {
  const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = privateKey.export({ format: 'jwk' });
  const rawPub = Buffer.concat([
    Buffer.from([4]),
    Buffer.from(jwk.x, 'base64url'),
    Buffer.from(jwk.y, 'base64url'),
  ]).toString('base64url');
  const privJwk = JSON.stringify({
    kty: jwk.kty,
    crv: jwk.crv,
    x: jwk.x,
    y: jwk.y,
    d: jwk.d,
  });
  return { publicKey: rawPub, privateKey: privJwk };
}

function writeWranglerToml(
  projectRoot,
  { workerName, appOrigin, vapidPublicKey, dbName, dbId, includeD1 }
) {
  const lines = [
    `name = "${workerName}"`,
    `main = "worker/index.ts"`,
    `compatibility_date = "2025-02-04"`,
    ``,
    `[assets]`,
    `directory = "./dist"`,
    `binding = "ASSETS"`,
    `not_found_handling = "single-page-application"`,
    `run_worker_first = true`,
    ``,
  ];

  if (includeD1) {
    lines.push(
      `[[d1_databases]]`,
      `binding = "DB"`,
      `database_name = "${dbName}"`,
      `database_id = "${dbId}"`,
      `migrations_dir = "migrations"`,
      ``
    );
  }

  lines.push(
    `[vars]`,
    `APP_NAME = "KapitalWerk"`,
    `APP_ORIGIN = "${appOrigin}"`,
    `VAPID_PUBLIC_KEY = "${vapidPublicKey}"`,
    ``,
    `[triggers]`,
    `crons = ["*/15 * * * *"]`,
    ``
  );

  fs.writeFileSync(path.join(projectRoot, 'wrangler.toml'), lines.join('\n'), 'utf8');
}

function readState(projectRoot) {
  const statePath = path.join(projectRoot, '.setup-state.json');
  try {
    if (fs.existsSync(statePath)) {
      return JSON.parse(fs.readFileSync(statePath, 'utf8'));
    }
  } catch {
    // ignore corrupt state
  }
  return {
    completed: false,
    mode: null,
    workerName: 'kapitalwerk-wpms',
    liveUrl: '',
    localUrl: 'http://localhost:8787',
    databaseName: 'kapitalwerk-pms-db',
    databaseId: '',
    shortcutPath: '',
    generalConfigured: false,
    emailConfigured: false,
  };
}

function writeState(projectRoot, patch) {
  const next = { ...readState(projectRoot), ...patch };
  fs.writeFileSync(
    path.join(projectRoot, '.setup-state.json'),
    JSON.stringify(next, null, 2),
    'utf8'
  );
  return next;
}

function readSecrets(projectRoot) {
  const secPath = path.join(projectRoot, '.setup-secrets.json');
  try {
    if (fs.existsSync(secPath)) {
      return JSON.parse(fs.readFileSync(secPath, 'utf8'));
    }
  } catch {
    // ignore
  }
  return {};
}

function writeLocalLaunchers(projectRoot) {
  const batContent = [
    `@echo off`,
    `title KapitalWerk - WPMS Local Server`,
    `cd /d "%~dp0"`,
    `powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8787/api/health' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }"`,
    `if %errorlevel%==0 (`,
    `  echo KapitalWerk WPMS is already running. Opening browser...`,
    `  start "" "http://localhost:8787"`,
    `  exit /b 0`,
    `)`,
    `echo Starting KapitalWerk WPMS locally at http://localhost:8787 ...`,
    `start "" /b powershell -NoProfile -WindowStyle Hidden -Command "$deadline = (Get-Date).AddSeconds(45); while ((Get-Date) -lt $deadline) { try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8787/api/health' -TimeoutSec 1; if ($r.StatusCode -eq 200) { Start-Process 'http://localhost:8787'; exit 0 } } catch {}; Start-Sleep -Milliseconds 500 }"`,
    `npx --yes wrangler dev --local --port 8787`,
    ``,
  ].join('\r\n');
  fs.writeFileSync(path.join(projectRoot, 'start-local.bat'), batContent, 'utf8');

  const shContent = [
    `#!/usr/bin/env bash`,
    `cd "$(dirname "$0")"`,
    `if curl -sf "http://127.0.0.1:8787/api/health" >/dev/null 2>&1; then`,
    `  (xdg-open "http://localhost:8787" 2>/dev/null || open "http://localhost:8787" 2>/dev/null || true)`,
    `  exit 0`,
    `fi`,
    `(for _ in $(seq 1 60); do if curl -sf "http://127.0.0.1:8787/api/health" >/dev/null 2>&1; then (xdg-open "http://localhost:8787" 2>/dev/null || open "http://localhost:8787" 2>/dev/null || true); break; fi; sleep 0.5; done) &`,
    `npx --yes wrangler dev --local --port 8787`,
    ``,
  ].join('\n');
  const shPath = path.join(projectRoot, 'start-local.sh');
  fs.writeFileSync(shPath, shContent, 'utf8');
  try {
    fs.chmodSync(shPath, 0o755);
  } catch {
    // ignore on Windows
  }
}

async function createDesktopShortcut(projectRoot) {
  if (process.platform === 'win32') {
    const targetBat = path.join(projectRoot, 'start-local.bat');
    const uninstallBat = path.join(projectRoot, 'Uninstall-KapitalWerk.bat');
    const iconPath = path.join(projectRoot, 'public', 'kapitalwerk.ico');
    const esc = (v) => v.replace(/'/g, "''");

    const psLines = [
      `$ErrorActionPreference = 'Stop'`,
      `$desktopDir = [Environment]::GetFolderPath('Desktop')`,
      `if (-not $desktopDir -or -not (Test-Path $desktopDir)) { $desktopDir = Join-Path $env:USERPROFILE 'Desktop' }`,
      `if (-not (Test-Path $desktopDir)) { New-Item -ItemType Directory -Path $desktopDir -Force | Out-Null }`,
      `$lnkPath = Join-Path $desktopDir 'KapitalWerk WPMS.lnk'`,
      `$ws = New-Object -ComObject WScript.Shell`,
      `$sc = $ws.CreateShortcut($lnkPath)`,
      `$sc.TargetPath = '${esc(targetBat)}'`,
      `$sc.WorkingDirectory = '${esc(projectRoot)}'`,
      `$sc.Description = 'Launch Open-KapitalWerk | WPMS Local App'`,
      `$sc.WindowStyle = 7`,
      fs.existsSync(iconPath) ? `$sc.IconLocation = '${esc(iconPath)}'` : '',
      `$sc.Save()`,
      `$regPath = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\OpenKapitalWerkWPMS'`,
      `New-Item -Path $regPath -Force | Out-Null`,
      `Set-ItemProperty -Path $regPath -Name 'DisplayName' -Value 'Open-KapitalWerk | WPMS'`,
      `Set-ItemProperty -Path $regPath -Name 'Publisher' -Value 'appByme Developers'`,
      `Set-ItemProperty -Path $regPath -Name 'DisplayVersion' -Value '1.0.0'`,
      `Set-ItemProperty -Path $regPath -Name 'InstallLocation' -Value '${esc(projectRoot)}'`,
      `Set-ItemProperty -Path $regPath -Name 'UninstallString' -Value ('"' + '${esc(uninstallBat)}' + '"')`,
      `Set-ItemProperty -Path $regPath -Name 'NoModify' -Type DWord -Value 1`,
      `Set-ItemProperty -Path $regPath -Name 'NoRepair' -Type DWord -Value 1`,
      fs.existsSync(iconPath)
        ? `Set-ItemProperty -Path $regPath -Name 'DisplayIcon' -Value '${esc(iconPath)}'`
        : '',
      `Write-Output $lnkPath`,
    ]
      .filter(Boolean)
      .join('\n');

    const encoded = Buffer.from(psLines, 'utf16le').toString('base64');
    const res = await runProcess(`powershell -NoProfile -EncodedCommand ${encoded}`, {
      cwd: projectRoot,
    });
    const createdPath = res.stdout
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .pop();

    return createdPath || path.join(os.homedir(), 'Desktop', 'KapitalWerk WPMS.lnk');
  }

  const desktopDir = path.join(os.homedir(), 'Desktop');
  const cmdPath = path.join(desktopDir, 'KapitalWerk WPMS.command');
  try {
    fs.copyFileSync(path.join(projectRoot, 'start-local.sh'), cmdPath);
    fs.chmodSync(cmdPath, 0o755);
  } catch {
    // ignore if Desktop unavailable
  }
  return cmdPath;
}

async function waitForHealth(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // still booting
    }
    await new Promise((r) => setTimeout(r, 700));
  }
  return false;
}

async function forwardApiToLocalWorker(req, res) {
  try {
    const method = req.method || 'GET';
    const hasBody = method !== 'GET' && method !== 'HEAD';
    const chunks = [];
    if (hasBody) {
      for await (const chunk of req) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
      }
    }
    const headers = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (!v || k.toLowerCase() === 'host' || k.toLowerCase() === 'connection') continue;
      headers[k] = Array.isArray(v) ? v.join(', ') : v;
    }

    const upstream = await fetch(`http://127.0.0.1:8787${req.url}`, {
      method,
      headers,
      body: hasBody && chunks.length > 0 ? Buffer.concat(chunks) : undefined,
    });

    res.statusCode = upstream.status;
    upstream.headers.forEach((value, key) => {
      if (key.toLowerCase() === 'transfer-encoding') return;
      res.setHeader(key, value);
    });
    const setCookies =
      typeof upstream.headers.getSetCookie === 'function'
        ? upstream.headers.getSetCookie()
        : [];
    if (setCookies.length > 0) {
      res.setHeader('set-cookie', setCookies);
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.end(buf);
  } catch {
    return sendJson(
      res,
      {
        error:
          'Local WPMS backend server (port 8787) is not running. Launch it via your Desktop shortcut or open http://localhost:8787 after running setup.',
      },
      503
    );
  }
}

export function createSetupMiddleware(projectRootOrGetter, options = {}) {
  let electronSetupCompleted = false;

  return async (req, res, next) => {
    const projectRoot =
      typeof projectRootOrGetter === 'function' ? projectRootOrGetter() : projectRootOrGetter;
    const urlPath = (req.url || '').split('?')[0];

    if (options.electronMode) {
      if (urlPath === '/api/auth/me') {
        return sendJson(res, { user: null });
      }
      if (urlPath === '/api/notifications/status') {
        return sendJson(res, { emailAlertsConfigured: false, pushConfigured: false });
      }
    }

    if (urlPath.startsWith('/api/') && !urlPath.startsWith('/api/setup/')) {
      return forwardApiToLocalWorker(req, res);
    }
    if (!urlPath.startsWith('/api/setup/')) {
      return next();
    }

    if (urlPath === '/api/setup/status' && req.method === 'GET') {
      if (options.electronMode) {
        return sendJson(res, {
          inSetupServer: true,
          isElectron: true,
          completed: electronSetupCompleted,
        });
      }
      const st = readState(projectRoot);
      return sendJson(res, { inSetupServer: true, isElectron: false, ...st });
    }

    if (urlPath === '/api/setup/general' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const generated = generateVapidPair();
        const vapidPublicKey = (body.vapidPublicKey || '').trim() || generated.publicKey;
        const vapidPrivateKey = (body.vapidPrivateKey || '').trim() || generated.privateKey;
        const vapidSubject = (body.vapidSubject || '').trim() || 'mailto:admin@localhost';
        const brevoApiKey = (body.brevoApiKey || '').trim();
        const mailjetApiKey = (body.mailjetApiKey || '').trim();
        const mailjetApiSecret = (body.mailjetApiSecret || '').trim();
        const emailFrom = (body.emailFrom || '').trim();

        const secrets = {
          BREVO_API_KEY: brevoApiKey,
          MAILJET_API_KEY: mailjetApiKey,
          MAILJET_API_SECRET: mailjetApiSecret,
          EMAIL_FROM: emailFrom,
          VAPID_PUBLIC_KEY: vapidPublicKey,
          VAPID_PRIVATE_KEY: vapidPrivateKey,
          VAPID_SUBJECT: vapidSubject,
        };
        fs.writeFileSync(
          path.join(projectRoot, '.setup-secrets.json'),
          JSON.stringify(secrets, null, 2),
          'utf8'
        );

        const devVarsLines = Object.entries(secrets)
          .filter(([, v]) => Boolean(v))
          .map(([k, v]) => `${k}=${JSON.stringify(v)}`);
        fs.writeFileSync(path.join(projectRoot, '.dev.vars'), devVarsLines.join('\n') + '\n', 'utf8');

        const st = readState(projectRoot);
        writeWranglerToml(projectRoot, {
          workerName: st.workerName || 'kapitalwerk-wpms',
          appOrigin: st.liveUrl || st.localUrl || 'http://localhost:8787',
          vapidPublicKey,
          dbName: st.databaseName || 'kapitalwerk-pms-db',
          dbId: st.databaseId || 'local-dev-db',
          includeD1: true,
        });

        const emailConfigured = Boolean(
          brevoApiKey || (mailjetApiKey && mailjetApiSecret)
        );
        writeState(projectRoot, {
          generalConfigured: !body.skipped,
          emailConfigured,
        });
        return sendJson(res, { ok: true, vapidPublicKey, emailConfigured });
      } catch (err) {
        return sendJson(
          { error: err instanceof Error ? err.message : 'Failed to save general credentials' },
          500
        );
      }
    }

    if (urlPath === '/api/setup/hosting' && req.method === 'POST') {
      res.statusCode = 200;
      res.setHeader('content-type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('cache-control', 'no-cache');
      const emit = (obj) => res.write(JSON.stringify(obj) + '\n');

      try {
        const body = await readJsonBody(req);
        const secrets = readSecrets(projectRoot);
        const vapidPub = secrets.VAPID_PUBLIC_KEY || generateVapidPair().publicKey;

        if (body.skip) {
          emit({ type: 'status', message: 'Configuring local KapitalWerk WPMS environment...' });
          writeWranglerToml(projectRoot, {
            workerName: 'kapitalwerk-wpms',
            appOrigin: 'http://localhost:8787',
            vapidPublicKey: vapidPub,
            dbName: 'kapitalwerk-pms-db',
            dbId: 'local-dev-db',
            includeD1: true,
          });

          emit({ type: 'status', message: 'Preparing local startup launcher scripts...' });
          writeLocalLaunchers(projectRoot);

          emit({ type: 'status', message: 'Building WPMS client assets (tsc + vite build)...' });
          const buildRes = await runProcess('npm run build', { cwd: projectRoot });
          if (buildRes.code !== 0) {
            emit({ type: 'error', message: buildRes.stderr || buildRes.stdout || 'Build failed' });
            return res.end();
          }

          writeState(projectRoot, {
            mode: 'local',
            localUrl: 'http://localhost:8787',
          });
          emit({ type: 'done', mode: 'local', localUrl: 'http://localhost:8787' });
          return res.end();
        }

        const accountId = (body.accountId || '').trim();
        const apiToken = (body.apiToken || '').trim();
        const workerName =
          (body.workerName || 'kapitalwerk-wpms')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, '-')
            .replace(/^-+|-+$/g, '') || 'kapitalwerk-wpms';

        if (!accountId || !apiToken) {
          emit({ type: 'error', message: 'Cloudflare Account ID and API Token are required.' });
          return res.end();
        }

        const cfEnv = {
          CLOUDFLARE_ACCOUNT_ID: accountId,
          CLOUDFLARE_API_TOKEN: apiToken,
        };

        emit({ type: 'status', message: `Writing Wrangler config for "${workerName}"...` });
        writeWranglerToml(projectRoot, {
          workerName,
          appOrigin: '',
          vapidPublicKey: vapidPub,
          dbName: 'kapitalwerk-pms-db',
          dbId: '',
          includeD1: false,
        });

        emit({ type: 'status', message: 'Building production bundle (tsc + vite build)...' });
        const buildRes = await runProcess('npm run build', { cwd: projectRoot });
        if (buildRes.code !== 0) {
          emit({ type: 'error', message: buildRes.stderr || buildRes.stdout || 'Build failed' });
          return res.end();
        }

        emit({ type: 'status', message: 'Deploying Worker to Cloudflare Workers...' });
        const depRes = await runProcess('npx --yes wrangler deploy', {
          cwd: projectRoot,
          env: cfEnv,
        });
        if (depRes.code !== 0) {
          emit({
            type: 'error',
            message: depRes.stderr || depRes.stdout || 'Cloudflare Worker deploy failed.',
          });
          return res.end();
        }

        const urlMatch = `${depRes.stdout}\n${depRes.stderr}`.match(
          /https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/i
        );
        const liveUrl = urlMatch ? urlMatch[0] : `https://${workerName}.workers.dev`;

        emit({ type: 'status', message: `Worker live at ${liveUrl}` });
        writeState(projectRoot, {
          mode: 'cloudflare',
          workerName,
          liveUrl,
        });
        emit({ type: 'done', mode: 'cloudflare', liveUrl, workerName });
        return res.end();
      } catch (err) {
        emit({
          type: 'error',
          message: err instanceof Error ? err.message : 'Unexpected hosting setup error',
        });
        return res.end();
      }
    }

    if (urlPath === '/api/setup/database' && req.method === 'POST') {
      res.statusCode = 200;
      res.setHeader('content-type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('cache-control', 'no-cache');
      const emit = (obj) => res.write(JSON.stringify(obj) + '\n');

      try {
        const body = await readJsonBody(req);
        const st = readState(projectRoot);
        const secrets = readSecrets(projectRoot);
        const vapidPub = secrets.VAPID_PUBLIC_KEY || generateVapidPair().publicKey;

        if (body.skip) {
          emit({ type: 'status', message: 'Configuring local SQLite / D1 database...' });
          writeWranglerToml(projectRoot, {
            workerName: st.workerName || 'kapitalwerk-wpms',
            appOrigin: 'http://localhost:8787',
            vapidPublicKey: vapidPub,
            dbName: 'kapitalwerk-pms-db',
            dbId: 'local-dev-db',
            includeD1: true,
          });
          writeLocalLaunchers(projectRoot);

          emit({ type: 'status', message: 'Applying D1 database migrations locally...' });
          const migRes = await runProcess(
            'npx --yes wrangler d1 migrations apply kapitalwerk-pms-db --local',
            { cwd: projectRoot, stdinText: 'y\n' }
          );
          if (migRes.code !== 0) {
            emit({
              type: 'error',
              message: migRes.stderr || migRes.stdout || 'Failed to apply local D1 migrations.',
            });
            return res.end();
          }

          emit({ type: 'status', message: 'Creating Desktop shortcut with KapitalWerk icon...' });
          const shortcutPath = await createDesktopShortcut(projectRoot);

          emit({ type: 'status', message: 'Starting local WPMS server at http://localhost:8787...' });
          const alreadyUp = await waitForHealth('http://127.0.0.1:8787/api/health', 1000);
          if (!alreadyUp) {
            const serverProc = spawn('npx --yes wrangler dev --local --port 8787', {
              cwd: projectRoot,
              shell: true,
              detached: true,
              stdio: 'ignore',
            });
            serverProc.unref();
            await waitForHealth('http://127.0.0.1:8787/api/health', 25000);
          }

          writeState(projectRoot, {
            completed: true,
            mode: 'local',
            localUrl: 'http://localhost:8787',
            shortcutPath,
          });
          electronSetupCompleted = true;
          emit({
            type: 'done',
            mode: 'local',
            localUrl: 'http://localhost:8787',
            shortcutPath,
          });
          return res.end();
        }

        const accountId = (body.accountId || '').trim();
        const apiToken = (body.apiToken || '').trim();
        const databaseName = (body.databaseName || 'kapitalwerk-pms-db').trim();
        let databaseId = (body.databaseId || '').trim();

        if (!accountId || !apiToken) {
          emit({ type: 'error', message: 'Cloudflare Account ID and API Token are required.' });
          return res.end();
        }

        const cfEnv = {
          CLOUDFLARE_ACCOUNT_ID: accountId,
          CLOUDFLARE_API_TOKEN: apiToken,
        };

        if (!databaseId) {
          emit({ type: 'status', message: `Creating Cloudflare D1 database "${databaseName}"...` });
          const createRes = await runProcess(
            `npx --yes wrangler d1 create ${databaseName}`,
            { cwd: projectRoot, env: cfEnv }
          );
          const idMatch = `${createRes.stdout}\n${createRes.stderr}`.match(
            /database_id\s*=\s*"([0-9a-f-]{36})"/i
          );
          if (idMatch) {
            databaseId = idMatch[1];
          } else {
            const infoRes = await runProcess(
              `npx --yes wrangler d1 info ${databaseName} --json`,
              { cwd: projectRoot, env: cfEnv }
            );
            try {
              const info = JSON.parse(infoRes.stdout);
              databaseId = info.uuid || info.database_id || '';
            } catch {
              // handled below
            }
          }
          if (!databaseId) {
            emit({
              type: 'error',
              message:
                createRes.stderr ||
                createRes.stdout ||
                'Could not create or resolve D1 database_id. Enter your D1 Database ID manually.',
            });
            return res.end();
          }
        }

        const liveUrl = st.liveUrl || `https://${st.workerName || 'kapitalwerk-wpms'}.workers.dev`;

        emit({ type: 'status', message: 'Binding D1 database & origin in wrangler.toml...' });
        writeWranglerToml(projectRoot, {
          workerName: st.workerName || 'kapitalwerk-wpms',
          appOrigin: liveUrl,
          vapidPublicKey: vapidPub,
          dbName: databaseName,
          dbId: databaseId,
          includeD1: true,
        });

        emit({ type: 'status', message: 'Applying D1 database migrations (--remote)...' });
        const migRes = await runProcess(
          `npx --yes wrangler d1 migrations apply ${databaseName} --remote`,
          { cwd: projectRoot, env: cfEnv, stdinText: 'y\n' }
        );
        if (migRes.code !== 0) {
          emit({
            type: 'error',
            message: migRes.stderr || migRes.stdout || 'Remote D1 migration failed.',
          });
          return res.end();
        }

        emit({ type: 'status', message: 'Uploading secrets (VAPID & Email) to Worker...' });
        for (const key of [
          'BREVO_API_KEY',
          'MAILJET_API_KEY',
          'MAILJET_API_SECRET',
          'EMAIL_FROM',
          'VAPID_PRIVATE_KEY',
          'VAPID_SUBJECT',
        ]) {
          if (secrets[key]) {
            await runProcess(`npx --yes wrangler secret put ${key}`, {
              cwd: projectRoot,
              env: cfEnv,
              stdinText: `${secrets[key]}\n`,
            });
          }
        }

        emit({ type: 'status', message: 'Publishing updated Worker with D1 & secrets...' });
        const depRes = await runProcess('npx --yes wrangler deploy', {
          cwd: projectRoot,
          env: cfEnv,
        });
        if (depRes.code !== 0) {
          emit({
            type: 'error',
            message: depRes.stderr || depRes.stdout || 'Worker update deploy failed.',
          });
          return res.end();
        }

        const updatedUrlMatch = `${depRes.stdout}\n${depRes.stderr}`.match(
          /https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/i
        );
        const finalUrl = updatedUrlMatch ? updatedUrlMatch[0] : liveUrl;

        writeState(projectRoot, {
          completed: true,
          mode: 'cloudflare',
          liveUrl: finalUrl,
          databaseName,
          databaseId,
        });
        electronSetupCompleted = true;
        emit({
          type: 'done',
          mode: 'cloudflare',
          liveUrl: finalUrl,
          databaseName,
          databaseId,
        });
        return res.end();
      } catch (err) {
        emit({
          type: 'error',
          message: err instanceof Error ? err.message : 'Unexpected database setup error',
        });
        return res.end();
      }
    }

    return next();
  };
}
