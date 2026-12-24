import path from 'path';

import { describe, expect, it } from '@rstest/core';

import { parseCompositions } from '../parse-compositions.js';

const SRC = path.resolve(import.meta.dirname, '../../../src');

describe('parseCompositions', () => {
  const compositions = parseCompositions(SRC);
  const byName = (name: string) => compositions.find(c => c.name === name);

  it('reads each composition of the lab with its description', () => {
    expect(compositions.map(c => c.name)).toEqual([
      'AttackLog',
      'DataTable',
      'FilterBuilder',
      'IncidentTimeline',
      'RuleTable',
    ]);
    expect(byName('AttackLog')?.description).toMatch(/^Use for a stream that keeps growing/);
  });

  it('the code has what the story needs: public imports and its own declarations', () => {
    const code = byName('AttackLog')?.code ?? '';
    const file = (name: string) =>
      byName('AttackLog')?.files.find(f => f.path === name)?.code ?? '';
    expect(code).toContain("from '@wallarm-org/design-system/icons';");
    expect(code).toContain("from './index';");
    expect(file('classes.ts')).toContain("from '@wallarm-org/design-system/recipes';");
    expect(file('AttackLogViewport.tsx')).toContain("from '@wallarm-org/behaviors/react';");
    expect(code).toContain('const eventAt = ');
    expect(code).toContain('// Stands in for');
    expect(code).toContain('export const AttackLog = () => {');
    for (const c of compositions) {
      for (const text of [c.code, ...c.files.map(f => f.code)]) {
        expect(text).not.toMatch(/from '\.\.|StoryFn|\bmeta\b|storybook|Behaviors\//);
        // The files ship beside the code: nothing to supply.
        expect(text).not.toContain('Story-local import');
      }
    }
  });

  it('keeps a comment written above a declaration', () => {
    expect(byName('FilterBuilder')?.code).toContain('// The menu asks for the operator');
  });

  it('ships the files beside the story', () => {
    expect(byName('AttackLog')?.files.map(f => f.path)).toContain('AttackLogViewport.tsx');
    expect(byName('RuleTable')?.code).toContain("from './index';");
    const file = byName('RuleTable')?.files.find(f => f.path === 'ruleTable.primitive.ts');
    expect(file?.code).toContain('export const ruleTable = definePrimitive({');
    expect(file?.code).toContain("from '@wallarm-org/behaviors';");
  });
});
