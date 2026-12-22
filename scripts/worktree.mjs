import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const git = (args, cwd = process.cwd()) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const mainCheckout = () =>
  path.dirname(git(['rev-parse', '--path-format=absolute', '--git-common-dir']));

const IGNORED_ASSETS = ['public/canvaskit.wasm', 'assets/fonts/licensed'];

const samePath = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();

const setup = () => {
  const root = git(['rev-parse', '--show-toplevel']);
  const main = mainCheckout();
  if (samePath(root, main)) {
    console.log('This is the main checkout; setup is for a worktree.');
    return;
  }
  const link = path.join(root, 'node_modules');
  if (!fs.existsSync(link)) {
    fs.symlinkSync(path.join(main, 'node_modules'), link, 'junction');
    console.log(`node_modules -> ${path.join(main, 'node_modules')}`);
  }
  for (const ignored of IGNORED_ASSETS) {
    const from = path.join(main, ignored);
    const to = path.join(root, ignored);
    if (fs.existsSync(from) && !fs.existsSync(to)) {
      fs.cpSync(from, to, { recursive: true });
      console.log(`copied ${ignored}`);
    }
  }
};

const worktreesDir = () => path.join(mainCheckout(), '.claude', 'worktrees');

const registered = () => {
  const entries = [];
  let current = null;
  for (const line of git(['worktree', 'list', '--porcelain']).split('\n')) {
    if (line.startsWith('worktree ')) {
      current = { dir: path.resolve(line.slice(9)) };
      entries.push(current);
    } else if (line.startsWith('branch ') && current) {
      current.branch = line.slice(7).replace('refs/heads/', '');
    }
  }
  return entries;
};

const stopProcessesIn = (dir) => {
  if (process.platform === 'win32') {
    const needle = dir.replace(/'/g, "''");
    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine.Contains('${needle}') -and $_.ProcessId -ne $PID } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`,
      ],
      { stdio: 'ignore' },
    );
  } else {
    try {
      execFileSync('pkill', ['-f', dir], { stdio: 'ignore' });
    } catch {}
  }
};

const unlinkTopLevelLinks = (dir) => {
  for (const name of fs.readdirSync(dir)) {
    const entry = path.join(dir, name);
    if (fs.lstatSync(entry).isSymbolicLink()) fs.unlinkSync(entry);
  }
};

const isDirty = (dir) => git(['status', '--porcelain'], dir).length > 0;

const landedOnMain = (branch) =>
  !git(['cherry', 'main', branch])
    .split('\n')
    .some((line) => line.startsWith('+'));

const clean = (names, force) => {
  const base = worktreesDir();
  if (!fs.existsSync(base)) return;
  const byDir = new Map(registered().map((entry) => [entry.dir.toLowerCase(), entry]));
  const targets = names.length > 0 ? names : fs.readdirSync(base);
  for (const name of targets) {
    const dir = path.join(base, name);
    if (!fs.existsSync(dir)) {
      console.log(`${name}: not found`);
      continue;
    }
    const entry = byDir.get(path.resolve(dir).toLowerCase());
    if (entry && !force && isDirty(dir)) {
      console.log(`${name}: kept, it has uncommitted changes (--force removes it)`);
      continue;
    }
    stopProcessesIn(dir);
    unlinkTopLevelLinks(dir);
    if (entry) {
      try {
        git(['worktree', 'remove', '--force', dir]);
      } catch {}
    }
    let gone = 'removed';
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    } catch {
      gone =
        'unregistered, but its folder is still in use (a shell or editor in it); rerun clean later';
    }
    if (entry?.branch && landedOnMain(entry.branch)) {
      git(['branch', '-D', entry.branch]);
      console.log(`${name}: ${gone}; branch ${entry.branch} deleted`);
    } else if (entry?.branch) {
      console.log(`${name}: ${gone}; branch ${entry.branch} kept (not on main yet)`);
    } else {
      console.log(`${name}: ${gone}`);
    }
  }
  git(['worktree', 'prune']);
};

const [command, ...rest] = process.argv.slice(2);
const force = rest.includes('--force');
const names = rest.filter((arg) => !arg.startsWith('--'));

if (command === 'setup') setup();
else if (command === 'clean' && (names.length > 0 || rest.includes('--all'))) clean(names, force);
else {
  console.log('npm run worktree -- setup              link node_modules into this worktree');
  console.log('npm run worktree -- clean <name>|--all [--force]');
  process.exitCode = 1;
}
