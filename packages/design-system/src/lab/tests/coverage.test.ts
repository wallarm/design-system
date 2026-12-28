// Gate (X-02 part 2): every lab twin has a look-parity test, a story, an analytics test and a
// data-testid locator — or a TWIN_EXEMPTIONS entry saying why not — and every scenario of its DS
// e2e specs (L3-06), or a SCENARIO_EXEMPTIONS entry. Exemptions are shrink-only: one the twin no
// longer needs, or one keyed by no twin, fails the gate until it is removed. Every DS component
// with a Storybook page, but Charts and Table, has a twin whose story shows the lab above the DS —
// or a PENDING_TWINS entry.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from '@rstest/core';

import { labTwins } from '../../../scripts/dsFolder';
import { dsScenarios } from '../../../scripts/e2eScenarios';
import { ACCEPTED } from '../../../scripts/lab-a11y/accepted';
import { BROWSER_SCENARIOS } from '../../../scripts/lab-a11y/scenarios';
import { type CoverageCheck, SCENARIO_EXEMPTIONS, TWIN_EXEMPTIONS } from './coverageExemptions';

// A twin sits at its DS path: `components/Radio`, `components/Table/EditableCell`.
const TWINS = resolve(__dirname, '../components');

const twins = labTwins(TWINS);

const files = (twin: string): string[] =>
  readdirSync(join(TWINS, twin), { recursive: true, encoding: 'utf8' }).map(path =>
    join(TWINS, twin, path),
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

const exempt = (twin: string, check: string): boolean =>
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

const COMPONENTS = resolve(__dirname, '../../components');
const storySources = (root: string): string[] =>
  readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter(path => path.endsWith('.stories.tsx'))
    .map(path => readFileSync(join(root, path), 'utf8'));

/** DS components with a Storybook page that get no twin (Charts leave by their story title). */
const NO_TWIN = new Set(['Table']);
/** DS pages whose twin is not built yet. Shrink-only: remove a name once its twin lands. */
const PENDING_TWINS = new Set<string>([
  // DS pages main added in #723; ToggleGroup and Toolbar have older lab components of that name.
  'ActionBar',
  'Marquee',
  'Prose',
  'Scroller',
  'Spoiler',
  'ToggleGroup',
  'Toolbar',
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
/** Whether the twin of `folder` has a story showing the lab above the DS. */
const compares = (folder: string): boolean => {
  if (!twins.includes(folder)) return false;
  if (folder in COMPARISON_EXEMPTIONS) return true;
  return storySources(join(TWINS, folder)).some(
    source => source.includes(`components/${folder}`) && />DS<|data-testid='ds'/.test(source),
  );
};

describe('lab coverage matrix', () => {
  it('finds the twins', () => {
    expect(twins).toContain('Dialog');
    expect(twins).toContain('FilterInput');
    expect(twins).toContain('Table/EditableCell');
    expect(twins).not.toContain('FilterInput/FilterInputContext');
    // A moved root would pass every check below on an empty list.
    expect(twins.length).toBeGreaterThanOrEqual(117);
  });

  it.each(twins)('%s is covered', twin => {
    const missing = Object.entries(CHECKS)
      .filter(([check, covered]) => !exempt(twin, check) && !covered(twin))
      .map(([check]) => check);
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
    if (!PENDING_TWINS.has(folder)) expect(compares(folder)).toBe(true);
  });

  it('every pending twin is still pending (shrink-only)', () => {
    const done = dsPages.filter(folder => PENDING_TWINS.has(folder) && compares(folder));
    const unknown = [...PENDING_TWINS].filter(name => !dsPages.includes(name));
    expect([...done, ...unknown]).toEqual([]);
  });

  it('every comparison exemption names a twin', () => {
    expect(Object.keys(COMPARISON_EXEMPTIONS).filter(twin => !twins.includes(twin))).toEqual([]);
  });

  it('every lab:a11y acceptance names a twin', () => {
    // `<Twin>/<Story>/<state>`, the twin a path (`Table/EditableCell`); lab:a11y itself fails an
    // entry that matches no difference.
    const unknown = Object.keys(ACCEPTED).filter(
      key => !twins.some(twin => key.startsWith(`${twin}/`)),
    );
    expect(unknown).toEqual([]);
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
