// `pnpm check:component <path>`: a component's one-shot checks (tier 2, L4-01).
// Plain Node so it runs before any build: the owning package's tests that call
// `checkComponent(`, then `compiler:audit` when the package has it, then biome.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEST_FILE = /\.test\.[cm]?[jt]sx?$/;

export function planFor(target, root) {
  const abs = resolve(root, target);
  let pkgDir = statSync(abs).isDirectory() ? abs : dirname(abs);
  while (!existsSync(join(pkgDir, 'package.json'))) {
    if (pkgDir === dirname(pkgDir)) throw new Error(`no package.json above ${target}`);
    pkgDir = dirname(pkgDir);
  }
  const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
  const dir = statSync(abs).isDirectory() ? abs : dirname(abs);
  const tests = readdirSync(dir)
    .filter(name => TEST_FILE.test(name))
    .sort()
    .map(name => relative(pkgDir, join(dir, name)));
  const checking = tests.filter(test =>
    readFileSync(join(pkgDir, test), 'utf8').includes('checkComponent('),
  );
  const filter = ['pnpm', '--filter', pkg.name];
  return {
    pkgDir,
    pkgName: pkg.name,
    tests,
    steps: [
      checking.length
        ? { name: 'checkComponent', cmd: [...filter, 'exec', 'rstest', 'run', ...checking] }
        : { name: 'checkComponent', cmd: null, why: 'no test calls checkComponent' },
      pkg.scripts?.['compiler:audit']
        ? { name: 'compiler:audit', cmd: [...filter, 'compiler:audit'] }
        : { name: 'compiler:audit', cmd: null, why: `${pkg.name} has no compiler:audit script` },
      { name: 'biome', cmd: ['pnpm', 'exec', 'biome', 'check', relative(root, abs)] },
      { name: 'axe', cmd: null, why: 'axe runs from phase 4 (X-06)' },
    ],
  };
}

export function formatSummary(results) {
  const failed = results.filter(result => result.status === 'fail').length;
  return [
    ...results.map(
      ({ name, status, detail }) =>
        `${status.toUpperCase()} ${name}${detail ? ` - ${detail}` : ''}`,
    ),
    failed ? `check:component: ${failed} failed` : 'check:component: passed',
  ].join('\n');
}

function main(target) {
  if (!target) {
    process.stderr.write('usage: pnpm check:component <path>\n');
    return 1;
  }
  const root = fileURLToPath(new URL('../', import.meta.url));
  // `pnpm check:component` runs at the root; INIT_CWD keeps a path typed elsewhere.
  const plan = planFor(resolve(process.env.INIT_CWD ?? process.cwd(), target), root);
  const results = plan.steps.map(step => {
    if (!step.cmd) {
      const status = step.name === 'checkComponent' ? 'fail' : 'skip';
      return { name: step.name, status, detail: step.why };
    }
    process.stdout.write(`\n> ${step.cmd.join(' ')}\n`);
    const run = spawnSync(step.cmd[0], step.cmd.slice(1), { cwd: root, stdio: 'inherit' });
    const ok = run.status === 0;
    const detail = ok ? '' : (run.error?.message ?? `exit ${run.status}`);
    return { name: step.name, status: ok ? 'pass' : 'fail', detail };
  });
  process.stdout.write(`\n${formatSummary(results)}\n`);
  return results.some(result => result.status === 'fail') ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv[2]);
