// The DS oracle: components/FilterInput/__tests__/parseFilterInputErrors.test.ts, unchanged but for the import lines, run on the lab twin.
import { describe, expect, it } from '@rstest/core';

import type { Condition, FieldMetadata } from '../../../../components/FilterInput/types';
import { parseFilterInputErrors } from '../FilterInputErrors/parseFilterInputErrors';

const staticField: FieldMetadata = {
  name: 'status',
  label: 'Status',
  type: 'enum',
  values: [
    { value: 'active', label: 'Active' },
    { value: 'pending', label: 'Pending' },
  ],
};

const dynamicField: FieldMetadata = {
  name: 'code',
  label: 'Status code',
  type: 'integer',
  getSuggestions: () => [{ value: '200', label: '200 OK' }],
};

const nestedField: FieldMetadata = {
  name: 'attack_type',
  label: 'Attack type',
  type: 'enum',
  values: [
    {
      label: 'Input-based attacks',
      children: [
        { value: 'xss', label: 'XSS' },
        {
          label: 'SQL injection',
          children: [
            { value: 'sqli_union', label: 'Union-based SQLi' },
            { value: 'sqli_time', label: 'Time-based blind SQLi' },
          ],
        },
      ],
    },
  ],
};

describe('parseFilterInputErrors', () => {
  it('returns empty array when no conditions have errors', () => {
    const conditions: Condition[] = [
      { type: 'condition', field: 'status', operator: '=', value: 'active' },
    ];
    expect(parseFilterInputErrors(conditions, [staticField])).toEqual([]);
  });

  it('reports unknown field for attribute error', () => {
    const conditions: Condition[] = [
      { type: 'condition', field: 'unknown', operator: '=', value: 'x', error: 'attribute' },
    ];
    expect(parseFilterInputErrors(conditions, [staticField])).toEqual(['Unknown field unknown']);
  });

  // A red incomplete chip must always have a banner entry (AS-1179).
  it('reports an incomplete non-paired chip with a value-bearing operator but no value', () => {
    const conditions: Condition[] = [
      { type: 'condition', field: 'status', operator: '=', value: null },
    ];
    expect(parseFilterInputErrors(conditions, [staticField])).toEqual(['Status is incomplete']);
  });

  it('reports an incomplete non-paired chip with no operator', () => {
    const conditions: Condition[] = [{ type: 'condition', field: 'status', value: null }];
    expect(parseFilterInputErrors(conditions, [staticField])).toEqual(['Status is incomplete']);
  });

  it('does not report a no-value operator chip as incomplete', () => {
    const conditions: Condition[] = [
      { type: 'condition', field: 'status', operator: 'is_null', value: null },
    ];
    expect(parseFilterInputErrors(conditions, [staticField])).toEqual([]);
  });

  it('lists invalid values for static-allowlist field', () => {
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'status',
        operator: 'in',
        value: ['active', 'bogus'],
        error: 'value',
      },
    ];
    expect(parseFilterInputErrors(conditions, [staticField])).toEqual([
      'Invalid value for Status: bogus',
    ]);
  });

  it('treats nested leaf values as valid, flagging only the truly unknown one (WDS-156)', () => {
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'attack_type',
        operator: 'in',
        value: ['sqli_union', 'sqli_time', 'bogus'],
        error: 'value',
      },
    ];
    // The nested SQLi leaves live under `children`; before the leaf-flatten fix
    // they were absent from the top-level list and wrongly reported invalid.
    expect(parseFilterInputErrors(conditions, [nestedField])).toEqual([
      'Invalid value for Attack type: bogus',
    ]);
  });

  it('emits generic message for dynamic (getSuggestions) field — no specific list', () => {
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'code',
        operator: 'in',
        value: ['bogus'],
        error: 'value',
      },
    ];
    expect(parseFilterInputErrors(conditions, [dynamicField])).toEqual([
      'Invalid value for Status code',
    ]);
  });

  it('emits generic message for dynamic field even when static values are present', () => {
    // hasStaticAllowlist returns false because getSuggestions wins; no specific list is emitted.
    const mixed: FieldMetadata = {
      ...dynamicField,
      values: [{ value: '200', label: '200 OK' }],
    };
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'code',
        operator: 'in',
        value: ['bogus'],
        error: 'value',
      },
    ];
    expect(parseFilterInputErrors(conditions, [mixed])).toEqual(['Invalid value for Status code']);
  });

  it('falls back to generic message when value is not an array', () => {
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'status',
        operator: '=',
        value: 'bogus',
        error: 'value',
      },
    ];
    expect(parseFilterInputErrors(conditions, [staticField])).toEqual(['Invalid value for Status']);
  });

  it('lists multiple invalid values joined by comma', () => {
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'status',
        operator: 'in',
        value: ['active', 'bogus', 'nope'],
        error: 'value',
      },
    ];
    expect(parseFilterInputErrors(conditions, [staticField])).toEqual([
      'Invalid value for Status: bogus, nope',
    ]);
  });

  describe('paired field (AS-1160)', () => {
    const pairedField: FieldMetadata = { name: 'ctx_value', label: 'Value', type: 'string' };
    const ctxField: FieldMetadata = {
      name: 'ctx_param',
      label: 'Context Param',
      type: 'string',
      pairedField,
    };

    it('requires the second value when pair is missing', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'ctx_param', operator: '=', value: 'xxx' },
      ];
      expect(parseFilterInputErrors(conditions, [ctxField])).toEqual(['Value is required']);
    });

    it('requires the second value when pair value is empty', () => {
      const conditions: Condition[] = [
        {
          type: 'condition',
          field: 'ctx_param',
          operator: '=',
          value: 'xxx',
          pair: { operator: '=', value: '' },
        },
      ];
      expect(parseFilterInputErrors(conditions, [ctxField])).toEqual(['Value is required']);
    });

    it('passes when both values are present', () => {
      const conditions: Condition[] = [
        {
          type: 'condition',
          field: 'ctx_param',
          operator: '=',
          value: 'xxx',
          pair: { operator: '=', value: 'yyy' },
        },
      ];
      expect(parseFilterInputErrors(conditions, [ctxField])).toEqual([]);
    });

    it('does not require the second value when the base operator is "is not set"', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'ctx_param', operator: 'is_not_null', value: null },
      ];
      expect(parseFilterInputErrors(conditions, [ctxField])).toEqual([]);
    });
  });
});
