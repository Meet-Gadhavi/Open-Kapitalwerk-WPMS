const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

let activeInstallDir = path.join(
  process.env.LOCALAPPDATA || os.homedir(),
  'Open-KapitalWerk-WPMS'
);
let mainWindow = null;
let localServer = null;

function getBundledZipPath() {
  const candidates = [
    path.join(process.resourcesPath || '', 'repo-bundle.zip'),
    path.join(__dirname, 'resources', 'repo-bundle.zip'),
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || '';
}

function getIconPath() {
  const candidates = [
    path.join(process.resourcesPath || '', 'kapitalwerk.ico'),
    path.join(__dirname, '..', 'public', 'kapitalwerk.ico'),
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || undefined;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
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

function runShell(command, cwd) {
  return new Promise((resolve) => {
    const child = spawn(command, {
      cwd,
      shell: true,
      windowsHide: true,
      env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr?.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
    child.on('error', (err) => resolve({ code: 1, stdout, stderr: err.message }));
  });
}

async function handlePrepareRepo(req, res) {
  res.statusCode = 200;
  res.setHeader('content-type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('cache-control', 'no-cache');
  const emit = (obj) => res.write(JSON.stringify(obj) + '\n');

  try {
    const body = await readJsonBody(req);
    const installDir = (body.installDir || '').trim();
    const sourceMode = body.sourceMode === 'github' ? 'github' : 'bundled';
    const gitHubUrl = (body.gitHubUrl || '').trim();

    if (!installDir) {
      emit({ type: 'error', message: 'Please choose an installation folder.' });
      return res.end();
    }

    activeInstallDir = path.resolve(installDir);

    emit({ type: 'status', message: 'Checking Node.js & npm runtime...' });
    const nodeCheck = await runShell(
      process.platform === 'win32' ? 'where node && where npm' : 'which node && which npm',
      os.homedir()
    );
    if (nodeCheck.code !== 0) {
      emit({
        type: 'error',
        message:
          'Node.js (with npm) is required on this PC. Install Node.js LTS from https://nodejs.org and retry.',
      });
      return res.end();
    }

    fs.mkdirSync(activeInstallDir, { recursive: true });

    if (sourceMode === 'github') {
      const gitCheck = await runShell(
        process.platform === 'win32' ? 'where git' : 'which git',
        os.homedir()
      );
      if (gitCheck.code !== 0) {
        emit({
          type: 'error',
          message:
            'Git is not installed on this PC. Choose "Bundled Offline Package" or install Git first.',
        });
        return res.end();
      }
      if (!gitHubUrl) {
        emit({ type: 'error', message: 'Please enter a valid GitHub repository URL.' });
        return res.end();
      }
      if (fs.readdirSync(activeInstallDir).length > 0) {
        emit({
          type: 'error',
          message:
            'Target folder must be empty when cloning from GitHub. Pick a new subfolder or use Bundled Offline Package.',
        });
        return res.end();
      }

      emit({ type: 'status', message: `Cloning repository from ${gitHubUrl}...` });
      const cloneRes = await runShell(
        `git clone --depth 1 "${gitHubUrl.replace(/"/g, '')}" .`,
        activeInstallDir
      );
      if (cloneRes.code !== 0) {
        emit({
          type: 'error',
          message: cloneRes.stderr || cloneRes.stdout || 'Git clone failed.',
        });
        return res.end();
      }
    } else {
      const zipPath = getBundledZipPath();
      if (!zipPath) {
        emit({
          type: 'error',
          message: 'Bundled repository archive was not found inside this installer.',
        });
        return res.end();
      }

      emit({
        type: 'status',
        message: `Extracting Open-KapitalWerk | WPMS files into ${activeInstallDir}...`,
      });

      let extractRes = await runShell(
        `tar -xf "${zipPath}" -C "${activeInstallDir}"`,
        activeInstallDir
      );
      if (extractRes.code !== 0 && process.platform === 'win32') {
        const psCmd = `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${activeInstallDir.replace(/'/g, "''")}' -Force`;
        extractRes = await runShell(
          `powershell -NoProfile -Command "${psCmd.replace(/"/g, '\\"')}"`,
          activeInstallDir
        );
      }
      if (extractRes.code !== 0) {
        emit({
          type: 'error',
          message: extractRes.stderr || extractRes.stdout || 'Failed to extract bundled package.',
        });
        return res.end();
      }
    }

    emit({ type: 'status', message: 'Installing dependencies (npm install)...' });
    const installRes = await runShell('npm install', activeInstallDir);
    if (installRes.code !== 0) {
      emit({
        type: 'error',
        message: installRes.stderr || installRes.stdout || 'npm install failed.',
      });
      return res.end();
    }

    emit({ type: 'done', installDir: activeInstallDir });
    return res.end();
  } catch (err) {
    emit({
      type: 'error',
      message: err instanceof Error ? err.message : 'Failed to prepare repository.',
    });
    return res.end();
  }
}

async function startInstallerServer() {
  const setupEngineCandidates = [
    path.join(__dirname, 'scripts', 'setup-engine.mjs'),
    path.join(__dirname, '..', 'scripts', 'setup-engine.mjs'),
  ];
  const enginePath = setupEngineCandidates.find((p) => fs.existsSync(p));
  if (!enginePath) {
    throw new Error('setup-engine.mjs not found');
  }

  const { createSetupMiddleware } = await import(pathToFileURL(enginePath).href);
  const setupMiddleware = createSetupMiddleware(() => activeInstallDir, {
    electronMode: true,
  });

  const appDistDir = path.join(__dirname, 'app-dist');

  localServer = http.createServer((req, res) => {
    const cleanPath = (req.url || '/').split('?')[0];

    if (cleanPath === '/api/setup/prepare-repo' && req.method === 'POST') {
      void handlePrepareRepo(req, res);
      return;
    }

    setupMiddleware(req, res, () => {
      let decodedPath = cleanPath;
      try {
        decodedPath = decodeURIComponent(cleanPath);
      } catch {
        decodedPath = cleanPath;
      }
      const rel = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
      let target = path.join(appDistDir, rel);
      if (!target.startsWith(appDistDir) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        target = path.join(appDistDir, 'index.html');
      }
      const ext = path.extname(target).toLowerCase();
      res.statusCode = 200;
      res.setHeader('content-type', MIME_TYPES[ext] || 'application/octet-stream');
      fs.createReadStream(target).pipe(res);
    });
  });

  await new Promise((resolve) => localServer.listen(0, '127.0.0.1', resolve));
  const addr = localServer.address();
  return `http://127.0.0.1:${addr.port}/`;
}

function registerIpc() {
  ipcMain.handle('kw:get-defaults', () => ({
    defaultInstallDir: activeInstallDir,
    hasBundledRepo: Boolean(getBundledZipPath()),
  }));

  ipcMain.handle('kw:pick-folder', async (_event, currentPath) => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Open-KapitalWerk | WPMS Installation Folder',
      defaultPath: currentPath && fs.existsSync(currentPath) ? currentPath : os.homedir(),
      properties: ['openDirectory', 'createDirectory'],
    });
    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return null;
    }
    const chosen = result.filePaths[0];
    const leaf = path.basename(chosen);
    if (
      leaf.toLowerCase() !== 'open-kapitalwerk-wpms' &&
      fs.existsSync(chosen) &&
      fs.readdirSync(chosen).length > 0
    ) {
      return path.join(chosen, 'Open-KapitalWerk-WPMS');
    }
    return chosen;
  });

  ipcMain.handle('kw:open-external', (_event, url) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      return shell.openExternal(url);
    }
    return Promise.resolve();
  });

  ipcMain.handle('kw:close-window', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.close();
    }
  });
}

app.whenReady().then(async () => {
  registerIpc();
  const url = await startInstallerServer();

  mainWindow = new BrowserWindow({
    title: 'Open-KapitalWerk | WPMS Installer',
    width: 980,
    height: 760,
    minWidth: 740,
    minHeight: 620,
    backgroundColor: '#F8F6FF',
    autoHideMenuBar: true,
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (/^https?:\/\//i.test(targetUrl)) {
      void shell.openExternal(targetUrl);
    }
    return { action: 'deny' };
  });

  await mainWindow.loadURL(url);
});

app.on('window-all-closed', () => {
  if (localServer) {
    localServer.close();
    localServer = null;
  }
  app.quit();
});
