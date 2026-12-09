// Gate (X-02 part 2): every lab twin has a look-parity test, a story, an analytics test and a
// data-testid locator — or a TWIN_EXEMPTIONS entry saying why not — and every scenario of its DS
// e2e specs (L3-06), or a SCENARIO_EXEMPTIONS entry. Exemptions are shrink-only: one the twin no
// longer needs fails the gate until it is removed. Every DS component with a Storybook page, but
// Charts and Table, has a twin whose story shows the lab above the DS — or a PENDING_TWINS entry.

import { describe, expect, it } from '@rstest/core';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RENAMED } from '../../scripts/dsFolder';
import { dsScenarios } from '../../scripts/e2eScenarios';
import { BROWSER_SCENARIOS } from '../../scripts/lab-a11y/scenarios';
import { type CoverageCheck, SCENARIO_EXEMPTIONS, TWIN_EXEMPTIONS } from './coverageExemptions';

const LAB = __dirname;
const NOT_TWINS = new Set(['lib', 'testing', 'primitives']);

const twins = readdirSync(LAB, { withFileTypes: true })
  .filter(
    entry =>
      entry.isDirectory() &&
      !NOT_TWINS.has(entry.name) &&
      existsSync(join(LAB, entry.name, 'index.ts')),
  )
  .map(entry => entry.name)
  .sort();

const files = (twin: string): string[] =>
  (readdirSync(join(LAB, twin), { recursive: true }) as string[]).map(path =>
    join(LAB, twin, path),
  );

const tests = (twin: string): string[] =>
  files(twin)
    .filter(path => /\.test\.tsx?$/.test(path))
    .map(path => readFileSync(path, 'utf8'));

const CHECKS: Record<CoverageCheck, (twin: string) => boolean> = {
  look: twin => tests(twin).some(source => /\blookParity\(/.test(source)),
  story: twin => files(twin).some(path => path.endsWith('.stories.tsx')),
  analytics: twin => tests(twin).some(source => source.includes('data-analytics-id')),
  testid: twin => tests(twin).some(source => /getByTestId|data-testid/.test(source)),
};

const exempt = (twin: string, check: CoverageCheck): boolean =>
  (TWIN_EXEMPTIONS[twin] ?? []).some(entry => entry.check === check);

/** Whether `title` fits `pattern`, where `*` is any text. */
const fits = (pattern: string, title: string): boolean => {
  const source = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*');
  return new RegExp(`^${source}$`).test(title);
};

/** The DS scenarios no test of the twin has the title of. */
const missingScenarios = (twin: string): string[] => {
  const titles = files(twin)
    .filter(path => path.endsWith('.scenarios.test.tsx'))
    .flatMap(path => [
      ...readFileSync(path, 'utf8').matchAll(/\bit(?:\.each\([\s\S]*?\))?\(\s*(['"`])(.+?)\1,/g),
    ])
    .map(match => (match[2] ?? '').replaceAll('%s', '*'));
  return dsScenarios(twin).filter(
    scenario => !titles.some(title => fits(title, scenario) || fits(scenario, title)),
  );
};

const exemptScenarios = (twin: string) => SCENARIO_EXEMPTIONS[twin] ?? [];

const COMPONENTS = join(LAB, '../components');
const storySources = (root: string): string[] =>
  (readdirSync(root, { recursive: true }) as string[])
    .filter(path => path.endsWith('.stories.tsx'))
    .map(path => readFileSync(join(root, path), 'utf8'));

/** DS components with a Storybook page that get no twin (Charts leave by their story title). */
const NO_TWIN = new Set(['Table']);
/** DS pages whose twin is not built yet. Shrink-only: remove a name once its twin lands. */
const PENDING_TWINS = new Set<string>([
  'AgentAvatar',
  'AgentGlyph',
  'AgentLookBuilder',
  'Alert',
  'AnimatedBackground',
  'ApprovalCard',
  'AppShell',
  'AssistantMessage',
  'Badge',
  'Banner',
  'Breadcrumbs',
  'Card',
  'Chat',
  'ChatInput',
  'ChatPermissions',
  'Code',
  'CodeEditor',
  'Conversation',
  'Country',
  'EmptyState',
  'FilterDropdown',
  'Flex',
  'FormatDuration',
  'FormatNumber',
  'Heading',
  'HttpMethod',
  'Indicator',
  'Kbd',
  'List',
  'Loader',
  'Logo',
  'MessageActions',
  'NotificationCenter',
  'NumericBadge',
  'Overlay',
  'Page',
  'PasswordComplexity',
  'RemoteShell',
  'ResponseCode',
  'Selection',
  'Skeleton',
  'SplitButton',
  'Stack',
  'TableOfContents',
  'Tag',
  'Text',
  'UserMessage',
  'UtilityPage',
  'WallyAssistant',
  'WallyIcon',
  'WallySkeleton',
]);
/** Twins that compare with the DS, but not lab above DS on one page. */
const COMPARISON_EXEMPTIONS: Record<string, string> = {
  FeedbackPulse: 'the lab and DS pulses pin to the same corner, so the story opens them in turn',
};

const dsPages = readdirSync(COMPONENTS).filter(folder => {
  if (NO_TWIN.has(folder) || !existsSync(join(COMPONENTS, folder, 'index.ts'))) return false;
  const stories = storySources(join(COMPONENTS, folder));
  return stories.length > 0 && !stories.some(source => /title: 'Charts\//.test(source));
});
const twinFor = (folder: string): string =>
  Object.entries(RENAMED).find(([, ds]) => ds === folder)?.[0] ?? folder;
/** Whether the twin of `folder` has a story showing the lab above the DS. */
const compares = (folder: string): boolean => {
  const twin = twinFor(folder);
  if (!twins.includes(twin)) return false;
  if (twin in COMPARISON_EXEMPTIONS) return true;
  return storySources(join(LAB, twin)).some(
    source =>
      source.includes(`components/${folder}`) &&
      />DS<|data-testid='(ds|ark)'|withDs\(/.test(source),
  );
};

describe('lab coverage matrix', () => {
  it('finds the twins', () => {
    expect(twins).toContain('Dialog');
    expect(twins).toContain('FilterInput');
  });

  it.each(twins)('%s is covered', twin => {
    const missing = (Object.keys(CHECKS) as CoverageCheck[]).filter(
      check => !exempt(twin, check) && !CHECKS[check](twin),
    );
    expect(missing).toEqual([]);
  });

  it('every exemption is still needed (shrink-only)', () => {
    const stale = Object.entries(TWIN_EXEMPTIONS).flatMap(([twin, entries]) =>
      entries
        .filter(entry => !twins.includes(twin) || CHECKS[entry.check](twin))
        .map(entry => `${twin}: ${entry.check}`),
    );
    expect(stale).toEqual([]);
  });

  it.each(twins)('%s has the DS scenarios', twin => {
    const missing = missingScenarios(twin).filter(
      scenario => !exemptScenarios(twin).some(({ title }) => fits(title, scenario)),
    );
    expect(missing).toEqual([]);
  });

  it('every scenario exemption is still needed (shrink-only)', () => {
    const stale = Object.entries(SCENARIO_EXEMPTIONS).flatMap(([twin, entries]) => {
      const missing = twins.includes(twin) ? missingScenarios(twin) : [];
      return entries
        .filter(({ title }) => !missing.some(scenario => fits(title, scenario)))
        .map(({ title }) => `${twin}: ${title}`);
    });
    expect(stale).toEqual([]);
  });

  it.each(dsPages)('%s has a twin with a lab-above-DS story', folder => {
    if (!PENDING_TWINS.has(twinFor(folder))) expect(compares(folder)).toBe(true);
  });

  it('every pending twin is still pending (shrink-only)', () => {
    const done = dsPages.filter(folder => PENDING_TWINS.has(twinFor(folder)) && compares(folder));
    const unknown = [...PENDING_TWINS].filter(name => !dsPages.map(twinFor).includes(name));
    expect([...done, ...unknown]).toEqual([]);
  });

  it('lab:a11y runs the scenarios exempt as browser, and no others', () => {
    const exemptInBrowser = twins.flatMap(twin =>
      exemptScenarios(twin)
        .filter(({ why }) => why === 'browser')
        .map(({ title }) => `${twin}: ${title}`),
    );
    const run = Object.entries(BROWSER_SCENARIOS).flatMap(([twin, scenarios]) =>
      Object.keys(scenarios).map(title => `${twin}: ${title}`),
    );
    expect(run.sort()).toEqual(exemptInBrowser.sort());
  });
});
