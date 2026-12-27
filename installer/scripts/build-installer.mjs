import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const installerDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(installerDir, '..');
const outRoot = path.resolve(repoRoot, '..');

function copyCleanDir(src, dest, excludes = new Set()) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (excludes.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyCleanDir(srcPath, destPath, excludes);
    } else {
      if (entry.name.toLowerCase().endsWith('.exe')) continue;
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

console.log('1/5 Building Open-KapitalWerk | WPMS React UI...');
execSync('npm run build', { cwd: repoRoot, stdio: 'inherit' });

const appDistDir = path.join(installerDir, 'app-dist');
fs.rmSync(appDistDir, { recursive: true, force: true });
fs.cpSync(path.join(repoRoot, 'dist'), appDistDir, { recursive: true });

console.log('2/5 Copying setup-engine.mjs into installer...');
const instScriptsDir = path.join(installerDir, 'scripts');
fs.mkdirSync(instScriptsDir, { recursive: true });
fs.copyFileSync(
  path.join(repoRoot, 'scripts', 'setup-engine.mjs'),
  path.join(instScriptsDir, 'setup-engine.mjs')
);

console.log('3/5 Packing clean repository bundle (repo-bundle.zip)...');
const resourcesDir = path.join(installerDir, 'resources');
fs.mkdirSync(resourcesDir, { recursive: true });
const bundleZip = path.join(resourcesDir, 'repo-bundle.zip');
fs.rmSync(bundleZip, { force: true });

const stageDir = path.join(installerDir, '.stage-repo');
fs.rmSync(stageDir, { recursive: true, force: true });

const excludeRootNames = new Set([
  'node_modules',
  '.wrangler',
  'dist',
  '.git',
  '.dev.vars',
  '.setup-secrets.json',
  '.setup-state.json',
  'start-local.bat',
  'start-local.sh',
  'app-dist',
  'dist-exe',
  'resources',
  '.stage-repo',
]);

copyCleanDir(repoRoot, stageDir, excludeRootNames);

// Ensure installer/scripts/setup-engine.mjs duplicate or installer/node_modules aren't bundled
fs.rmSync(path.join(stageDir, 'installer', 'node_modules'), { recursive: true, force: true });

// Restore clean template wrangler.toml inside the bundle
const templateToml = path.join(repoRoot, 'wrangler.template.toml');
if (fs.existsSync(templateToml)) {
  fs.copyFileSync(templateToml, path.join(stageDir, 'wrangler.toml'));
}

if (process.platform === 'win32') {
  const psCmd = `Compress-Archive -Path '${stageDir.replace(/'/g, "''")}\\*' -DestinationPath '${bundleZip.replace(/'/g, "''")}' -Force`;
  execSync(`powershell -NoProfile -Command "${psCmd}"`, { stdio: 'inherit' });
} else {
  execSync(`zip -r "${bundleZip}" .`, { cwd: stageDir, stdio: 'inherit' });
}
fs.rmSync(stageDir, { recursive: true, force: true });

console.log('4/5 Packaging standalone Electron EXE via electron-builder...');
fs.rmSync(path.join(installerDir, 'dist-exe'), { recursive: true, force: true });
execSync('npx electron-builder --win portable --config.portable.artifactName=Open-KapitalWerk-WPMS-Setup.exe', {
  cwd: installerDir,
  stdio: 'inherit',
});

console.log('5/5 Copying finished installer EXE into Open-KW installer/v1.0.0...');
const builtExe = path.join(installerDir, 'dist-exe', 'Open-KapitalWerk-WPMS-Setup.exe');
const releaseDir = path.join(outRoot, 'Open-KW installer', 'v1.0.0');
const targetExe = path.join(releaseDir, 'Open-KapitalWerk-WPMS-Setup.exe');
try {
  fs.mkdirSync(releaseDir, { recursive: true });
  fs.copyFileSync(builtExe, targetExe);
  console.log(`SUCCESS: Standalone Electron installer built at ${targetExe}`);
} catch {
  console.log(`SUCCESS: Standalone Electron installer built at ${builtExe}`);
}
