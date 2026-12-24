// Gate: every lab comparison story shows its DS half as the DS story's own tree (DS.*), written by
// scripts/lab-ds-halves.ts. A marked half that no longer matches its DS story fails here: rerun
// `tsx scripts/lab-ds-halves.ts --write <file>`. No lab stories file renders a DS story.

import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

import { describe, expect, it } from '@rstest/core';

import { checkFile, labStoryFiles } from '../../../scripts/lab-ds-halves';
import { DS_HALF_SUBSTITUTIONS } from './dsHalvesExemptions';

const LAB = resolve(__dirname, '..');

/** A DS story rendered as a component, the old `ark` half, a DS stories import, `withDs`. */
const LEFTOVER = /\b(?:Ark|Ds|Cascade)\.[A-Z]|data-testid='ark'|from '[^']*\.stories'|\bwithDs\(/;

const files = labStoryFiles().map(file => ({ file, key: relative(LAB, file) }));

describe('lab DS halves', () => {
  it('finds the lab stories', () => {
    expect(files.length).toBeGreaterThanOrEqual(249);
  });

  it('every DS_HALF_SUBSTITUTIONS key names a lab stories file', () => {
    const keys = new Set(files.map(({ key }) => key));
    expect(
      Object.keys(DS_HALF_SUBSTITUTIONS).filter(key => !keys.has(`components/${key}`)),
    ).toEqual([]);
  });

  it('every marked DS half matches its DS story', () => {
    expect(files.flatMap(({ file }) => checkFile(file))).toEqual([]);
  }, 60_000);

  it('no lab stories file renders a DS story', () => {
    const left = files.filter(({ file }) => LEFTOVER.test(readFileSync(file, 'utf8')));
    expect(left.map(({ key }) => key)).toEqual([]);
  });
});
