// The DS oracle: components/FilterInput/__tests__/applyExternalErrors.test.ts, unchanged but for the import lines and its casts, run on the lab twin.
import { describe, expect, it } from '@rstest/core';

import type { Condition, FieldMetadata } from '../../../../components/FilterInput/types';
import { defined } from '../../../testing/dom';
import { applyExternalErrors } from '../hooks/useFilterInputExpression/applyExternalErrors';
import { buildChips } from '../hooks/useFilterInputExpression/buildChips';

const fields: FieldMetadata[] = [
  { name: 'host', label: 'Host', type: 'string' },
  { name: 'path', label: 'Path', type: 'string' },
  {
    name: 'status',
    label: 'Status',
    type: 'enum',
    values: [{ value: 'active', label: 'Active' }],
  },
];

const cond = (field: string, extra: Partial<Condition> = {}): Condition => ({
  type: 'condition',
  field,
  operator: '=',
  value: 'x',
  ...extra,
});

const chipsFor = (conditions: Condition[], connectors: Array<'and' | 'or'> = []) =>
  buildChips(conditions, connectors, fields, false);

describe('applyExternalErrors', () => {
  it('marks the chip of a matching condition with a value error', () => {
    const conditions = [cond('host'), cond('path')];
    const result = applyExternalErrors(chipsFor(conditions, ['and']), conditions, ['host']);
    expect(defined(result[0]).error).toBe('value');
    expect(defined(result[2]).error).toBeUndefined();
  });

  it('does not override an existing chip error', () => {
    const conditions = [cond('host', { error: 'attribute' })];
    const result = applyExternalErrors(chipsFor(conditions), conditions, ['host']);
    expect(defined(result[0]).error).toBe('attribute');
  });

  it('skips disabled chips', () => {
    const conditions = [cond('host', { disabled: true })];
    const result = applyExternalErrors(chipsFor(conditions), conditions, ['host']);
    expect(defined(result[0]).error).toBeUndefined();
  });

  it('returns the same array when no external errors', () => {
    const conditions = [cond('host')];
    const chips = chipsFor(conditions);
    expect(applyExternalErrors(chips, conditions, undefined)).toBe(chips);
    expect(applyExternalErrors(chips, conditions, [])).toBe(chips);
  });

  it('keeps positional mapping intact across connector chips', () => {
    const conditions = [cond('host'), cond('path')];
    // chips = [chip-0, connector, chip-1] — the connector must not shift the
    // chip→condition index correspondence.
    const result = applyExternalErrors(chipsFor(conditions, ['and']), conditions, ['path']);
    expect(defined(result[0]).variant).toBe('chip');
    expect(defined(result[0]).error).toBeUndefined();
    expect(defined(result[1]).variant).toBe('and');
    expect(defined(result[2]).variant).toBe('chip');
    expect(defined(result[2]).error).toBe('value');
  });

  it('overlays the error without disturbing the chip value (cross-field label preserved)', () => {
    // 'active' is foreign to the integer `count` field, so buildChips borrows
    // its label ('Active') from the status field (AS-1085/AS-1134). The
    // external-error overlay only sets the error flag — it never recomputes or
    // clobbers the value.
    const withCount: FieldMetadata[] = [
      ...fields,
      { name: 'count', label: 'Count', type: 'integer' },
    ];
    const conditions = [cond('count', { value: 'active' })];
    const result = applyExternalErrors(buildChips(conditions, [], withCount, false), conditions, [
      'count',
    ]);
    expect(defined(result[0]).error).toBe('value');
    expect(defined(result[0]).value).toBe('Active');
  });
});
