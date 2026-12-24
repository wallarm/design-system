// `pnpm check:component <path>`: a component's one-shot checks (tier 2, L4-01).
// Plain Node so it runs before any build: the owning package's tests that call
// `checkComponent(`, then `compiler:audit` when the package has it, then oxlint and oxfmt,
// then axe on the component's stories when Storybook runs (`STORYBOOK_URL`, default :6007).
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
  const path = relative(root, abs);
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
      { name: 'oxlint', cmd: ['pnpm', 'exec', 'oxlint', '--type-aware', '--deny-warnings', path] },
      { name: 'oxfmt', cmd: ['pnpm', 'exec', 'oxfmt', '--check', path] },
      { name: 'axe', cmd: ['node', 'scripts/check-axe.mjs', path] },
    ],
  };
}

export function resultFor(step, run) {
  if (run.status === 0) return { name: step.name, status: 'pass', detail: '' };
  if (step.name === 'axe' && run.status === 3) {
    return { name: step.name, status: 'skip', detail: run.stderr.trim() };
  }
  return { name: step.name, status: 'fail', detail: run.error?.message ?? `exit ${run.status}` };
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
    const run = spawnSync(step.cmd[0], step.cmd.slice(1), {
      cwd: root,
      encoding: 'utf8',
      // axe says on stderr why it was skipped.
      stdio: ['inherit', 'inherit', step.name === 'axe' ? 'pipe' : 'inherit'],
    });
    const result = resultFor(step, run);
    if (result.status === 'fail' && run.stderr) process.stderr.write(run.stderr);
    return result;
  });
  process.stdout.write(`\n${formatSummary(results)}\n`);
  return results.some(result => result.status === 'fail') ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv[2]);
