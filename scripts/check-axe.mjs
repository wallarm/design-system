import { createRequire } from 'node:module';
import { dirname, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// `node scripts/check-axe.mjs <path> [--root <package>]`: axe in a real browser on every story under
// a path, the last step of `pnpm check:component` (X-06). `--root` is the Storybook's package
// (`packages/design-system` by default; `packages/behaviors` for the primitive Storybook). Needs a running Storybook (`STORYBOOK_URL`) and Chromium;
// exits 1 on a violation and 3, with one line on stderr, when there is nothing to run axe on.
import { chromium } from '@playwright/test';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
// These judge the page around a component, and a story has none.
const PAGE_RULES = ['region', 'landmark-one-main', 'page-has-heading-one'];
// A lab story shows the DS component below its twin, to compare.
const DS_COPY = ['[data-testid="ds"]'];

/** The stories of Storybook's `index.json` in the file or folder `path`, relative to the repo root. */
export function storiesUnder(index, path, root = 'packages/design-system') {
  return Object.values(index.entries).filter(({ type, importPath }) => {
    const file = posix.join(root, importPath);
    return type === 'story' && (file === path || file.startsWith(`${path}/`));
  });
}

/** A headless Chromium and the running Storybook's index. Throws one line when either is missing. */
export async function openStorybook() {
  const url = (process.env.STORYBOOK_URL ?? 'http://localhost:6007').replace(/\/+$/, '');
  let index;
  try {
    const response = await fetch(`${url}/index.json`, { signal: AbortSignal.timeout(30_000) });
    index = await response.json();
  } catch {
    // No index: reported next.
  }
  if (!index?.entries) throw new Error(`no Storybook at ${url}`);
  try {
    return { browser: await chromium.launch(), url, index };
  } catch (error) {
    throw new Error(`no Chromium: ${error.message.split('\n')[0]}`);
  }
}

/** The page's axe violations, one for each element, without a lab story's copy of DS. */
export async function axeViolations(page) {
  await page.addScriptTag({ path: AXE });
  const options = {
    rules: Object.fromEntries(PAGE_RULES.map(id => [id, { enabled: false }])),
    resultTypes: ['violations'],
  };
  return page.evaluate(
    async ([context, options]) => {
      const { violations } = await window.axe.run(context, options);
      return violations.flatMap(({ id, nodes }) =>
        nodes.map(({ target }) => ({ id, target: target.join(' ') })),
      );
    },
    [{ exclude: DS_COPY }, options],
  );
}

/** Opens a story and waits until it rendered and its `play` ended. Throws when it fails to. */
export async function openStory(page, url, id) {
  await page.goto(`${url}/iframe.html?viewMode=story&id=${id}`);
  const phase = await page.waitForFunction(() => {
    if (document.body.matches('.sb-show-errordisplay, .sb-show-nopreview')) return 'errored';
    const phase = window.__STORYBOOK_PREVIEW__?.currentRender?.phase;
    return ['finished', 'errored', 'aborted'].includes(phase) && phase;
  });
  if ((await phase.jsonValue()) !== 'finished') throw new Error('the story failed to render');
}

async function main(target, root) {
  if (!target) {
    process.stderr.write('usage: node scripts/check-axe.mjs <path> [--root <package>]\n');
    return 1;
  }
  const path = relative(fileURLToPath(new URL('../', import.meta.url)), resolve(target));
  let storybook;
  try {
    storybook = await openStorybook();
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return 3;
  }
  const { browser, url, index } = storybook;
  try {
    let stories = storiesUnder(index, path, root);
    // A component's own file has its stories beside it, as its tests.
    if (!stories.length && posix.extname(path)) stories = storiesUnder(index, dirname(path), root);
    if (!stories.length) {
      process.stderr.write(`no story under ${path}\n`);
      return 3;
    }
    let failed = 0;
    for (const { id } of stories) {
      const page = await browser.newPage();
      let problems;
      try {
        await openStory(page, url, id);
        problems = (await axeViolations(page)).map(found => `${found.id}: ${found.target}`);
      } catch (error) {
        problems = [error.message.split('\n')[0]];
      }
      await page.close();
      if (problems.length) failed++;
      const lines = [`${problems.length ? 'FAIL' : 'PASS'} ${id}`, ...problems];
      process.stdout.write(`${lines.join('\n  ')}\n`);
    }
    return failed ? 1 : 0;
  } finally {
    await browser.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [target, flag, root] = process.argv.slice(2);
  process.exitCode = await main(target, flag === '--root' ? root : undefined);
}
