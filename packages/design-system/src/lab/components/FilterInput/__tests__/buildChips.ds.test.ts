// The DS oracle: components/FilterInput/__tests__/buildChips.test.ts, unchanged but for the import lines, run on the lab twin.
import { describe, expect, it } from '@rstest/core';

import type { Condition, FieldMetadata } from '../../../../components/FilterInput/types';
import { buildChips } from '../hooks/useFilterInputExpression/buildChips';

const fields: FieldMetadata[] = [
  {
    name: 'priority',
    label: 'Priority',
    type: 'integer',
    values: [
      { value: 1, label: 'Low' },
      { value: 5, label: 'Medium' },
      { value: 10, label: 'High' },
    ],
  },
  {
    name: 'tag',
    label: 'Tag',
    type: 'string',
    values: [
      { value: 'urgent', label: 'Urgent' },
      { value: 'review', label: 'Review' },
    ],
  },
];

const findChip = (chips: ReturnType<typeof buildChips>) => chips.find(c => c.variant === 'chip');

describe('buildChips — incomplete chips read as errored (AS-1179)', () => {
  it('flags a value-bearing operator with no value', () => {
    const conditions: Condition[] = [
      { type: 'condition', field: 'priority', operator: '=', value: null },
    ];
    expect(findChip(buildChips(conditions, [], fields, false))?.error).toBe('value');
  });

  it('flags a chip with no operator as a whole-chip error', () => {
    const conditions: Condition[] = [{ type: 'condition', field: 'priority', value: null }];
    expect(findChip(buildChips(conditions, [], fields, false))?.error).toBe(true);
  });

  it('does not flag a no-value operator (is set) as errored', () => {
    const conditions: Condition[] = [
      { type: 'condition', field: 'priority', operator: 'is_null', value: null },
    ];
    expect(findChip(buildChips(conditions, [], fields, false))?.error).toBeUndefined();
  });

  it('does not flag a complete chip', () => {
    const conditions: Condition[] = [
      { type: 'condition', field: 'priority', operator: '=', value: 5 },
    ];
    expect(findChip(buildChips(conditions, [], fields, false))?.error).toBeUndefined();
  });
});

describe('buildChips — attribute description for the chip tooltip (AS-1060)', () => {
  const describedFields: FieldMetadata[] = [
    {
      name: 'status_code',
      label: 'Status code',
      type: 'string',
      description: 'Filter by the HTTP response status code returned to the attacker.',
    },
    { name: 'host', label: 'Host', type: 'string' },
  ];

  it('carries the field description onto the chip as attributeDescription', () => {
    const conditions: Condition[] = [
      { type: 'condition', field: 'status_code', operator: '=', value: '200' },
    ];
    expect(findChip(buildChips(conditions, [], describedFields, false))?.attributeDescription).toBe(
      'Filter by the HTTP response status code returned to the attacker.',
    );
  });

  it('omits attributeDescription when the field has no description', () => {
    const conditions: Condition[] = [
      { type: 'condition', field: 'host', operator: '=', value: 'api.example.com' },
    ];
    expect(
      findChip(buildChips(conditions, [], describedFields, false))?.attributeDescription,
    ).toBeUndefined();
  });
});

describe('buildChips — loose-match label resolution (AS-882)', () => {
  describe('single-value condition', () => {
    it('resolves label when value is the canonical type (number)', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'priority', operator: '=', value: 5 },
      ];
      expect(findChip(buildChips(conditions, [], fields, false))?.value).toBe('Medium');
    });

    it('resolves label when value is a stringified number (post-parser round-trip)', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'priority', operator: '=', value: '5' },
      ];
      expect(findChip(buildChips(conditions, [], fields, false))?.value).toBe('Medium');
    });

    it('falls back to raw value when no option matches', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'priority', operator: '=', value: 999 },
      ];
      expect(findChip(buildChips(conditions, [], fields, false))?.value).toBe('999');
    });

    it('preserves canonical-type match for string fields', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'tag', operator: '=', value: 'urgent' },
      ];
      expect(findChip(buildChips(conditions, [], fields, false))?.value).toBe('Urgent');
    });
  });

  describe('multi-value condition', () => {
    it('resolves all labels when values are canonical numbers', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'priority', operator: 'in', value: [1, 5] },
      ];
      const chip = findChip(buildChips(conditions, [], fields, false));
      expect(chip?.value).toBe('Low, Medium');
      expect(chip?.valueParts).toEqual(['Low', 'Medium']);
    });

    it('resolves all labels when values are stringified numbers', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'priority', operator: 'in', value: ['1', '5'] },
      ];
      const chip = findChip(buildChips(conditions, [], fields, false));
      expect(chip?.value).toBe('Low, Medium');
      expect(chip?.valueParts).toEqual(['Low', 'Medium']);
    });

    it('mixes resolved labels and raw fallbacks for unknown values', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'priority', operator: 'in', value: ['1', '99'] },
      ];
      const chip = findChip(buildChips(conditions, [], fields, false));
      expect(chip?.valueParts).toEqual(['Low', '99']);
    });
  });

  // After a field change the value may no longer match the new field, but its
  // label still lives on the field it came from — an errored chip keeps showing
  // the label rather than reverting to the raw value (AS-1085).
  describe('cross-field label fallback for errored chip', () => {
    it('resolves a single value via another field when the current field lacks it', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'priority', operator: '=', value: 'urgent', error: 'value' },
      ];
      // 'urgent' is not a priority option, but Tag defines it as "Urgent".
      expect(findChip(buildChips(conditions, [], fields, false))?.value).toBe('Urgent');
    });

    it('resolves multi values via another field when the current field lacks them', () => {
      const conditions: Condition[] = [
        {
          type: 'condition',
          field: 'priority',
          operator: 'in',
          value: ['urgent', 'review'],
          error: 'value',
        },
      ];
      const chip = findChip(buildChips(conditions, [], fields, false));
      expect(chip?.valueParts).toEqual(['Urgent', 'Review']);
    });

    it('still falls back to the raw value when no field defines it', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'priority', operator: '=', value: 'mystery', error: 'value' },
      ];
      expect(findChip(buildChips(conditions, [], fields, false))?.value).toBe('mystery');
    });

    // A value that is *valid* for a freeform field is a genuine entry — it stays
    // raw even when it equals another field's option value. Borrowing only fires
    // for values foreign to the current field, so an application name is never
    // substituted into the freeform `total_requests` filter (AS-1171).
    it('keeps a valid freeform value raw even when another field defines it', () => {
      const withFreeform: FieldMetadata[] = [
        ...fields,
        { name: 'note', label: 'Note', type: 'string' }, // freeform, no options
      ];
      const conditions: Condition[] = [
        // 'review' is a valid string for the freeform field → genuine entry,
        // not relabelled from Tag's "Review" option.
        { type: 'condition', field: 'note', operator: '=', value: 'review' },
      ];
      expect(findChip(buildChips(conditions, [], withFreeform, false))?.value).toBe('review');
    });

    it('keeps the raw value when no field defines it', () => {
      const withFreeform: FieldMetadata[] = [
        ...fields,
        { name: 'note', label: 'Note', type: 'string' },
      ];
      const conditions: Condition[] = [
        { type: 'condition', field: 'note', operator: '=', value: 'freeform text' },
      ];
      expect(findChip(buildChips(conditions, [], withFreeform, false))?.value).toBe(
        'freeform text',
      );
    });

    it('borrows the label for a non-errored value when the current field has its own values', () => {
      const conditions: Condition[] = [
        // 'urgent' is not a Priority option, but Tag defines it as "Urgent".
        { type: 'condition', field: 'priority', operator: '=', value: 'urgent' },
      ];
      expect(findChip(buildChips(conditions, [], fields, false))?.value).toBe('Urgent');
    });

    it('borrows labels for non-errored multi values when the current field has its own values', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'priority', operator: 'in', value: ['urgent', 'review'] },
      ];
      expect(findChip(buildChips(conditions, [], fields, false))?.valueParts).toEqual([
        'Urgent',
        'Review',
      ]);
    });

    // AS-1171: a number entered into a freeform numeric filter (`total_requests`)
    // that coincides with an application id must show the number, not the
    // application's name borrowed from the applications filter.
    it('keeps a numeric value raw on a freeform field even when an id field defines it', () => {
      const withApps: FieldMetadata[] = [
        {
          name: 'application_id',
          label: 'Applications',
          type: 'integer',
          values: [
            { value: 1, label: 'API Console' },
            { value: 2, label: 'Auth Service' },
          ],
        },
        { name: 'total_requests', label: 'Total requests', type: 'string' },
      ];
      const conditions: Condition[] = [
        { type: 'condition', field: 'total_requests', operator: '=', value: '1' },
      ];
      expect(findChip(buildChips(conditions, [], withApps, false))?.value).toBe('1');
    });
  });

  // No-value operators (is_null / is_not_null) carry no real value, but the
  // chip must still render three segments — the value slot is filled by a
  // visual placeholder so building and committed chips look uniform.
  describe('no-value operator placeholder', () => {
    it('renders placeholder value for is_null', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'tag', operator: 'is_null', value: null },
      ];
      expect(findChip(buildChips(conditions, [], fields, false))?.value).toBe('—');
    });

    it('renders placeholder value for is_not_null', () => {
      const conditions: Condition[] = [
        { type: 'condition', field: 'tag', operator: 'is_not_null', value: null },
      ];
      expect(findChip(buildChips(conditions, [], fields, false))?.value).toBe('—');
    });
  });
});

describe('buildChips — paired field (AS-1160)', () => {
  const pairedField: FieldMetadata = { name: 'ctx_value', label: 'Value', type: 'string' };
  const pairedFields: FieldMetadata[] = [
    { name: 'ctx_param', label: 'Context Param', type: 'string', pairedField },
  ];

  it('emits a pair display triplet from condition.pair', () => {
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'ctx_param',
        operator: '=',
        value: 'xxx',
        pair: { operator: '=', value: 'yyy' },
      },
    ];
    const chip = findChip(buildChips(conditions, [], pairedFields, false));
    expect(chip?.attribute).toBe('Context Param');
    expect(chip?.value).toBe('xxx');
    expect(chip?.pair).toEqual({ attribute: 'Value', operator: 'is', value: 'yyy' });
  });

  it('renders a required (errored) Value for a base-complete chip with no pair (AS-1179)', () => {
    const conditions: Condition[] = [
      // Base key chosen, second triplet never started.
      { type: 'condition', field: 'ctx_param', operator: '=', value: 'xxx' },
    ];
    const chip = findChip(buildChips(conditions, [], pairedFields, false));
    // The chip surfaces a red Value segment so it matches the "Value is required"
    // banner instead of looking complete.
    expect(chip?.pair).toEqual({ attribute: 'Value', value: '', error: 'value' });
  });

  it('flags the paired value as errored when it is required but missing (AS-1179)', () => {
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'ctx_param',
        operator: '=',
        value: 'xxx',
        // Value operator chosen, but no value entered yet.
        pair: { operator: '=', value: null },
      },
    ];
    const chip = findChip(buildChips(conditions, [], pairedFields, false));
    // The pair carries a value error so the chip renders red, matching the
    // "Value is required" banner — even though condition.pair has no error flag.
    expect(chip?.pair?.error).toBe('value');
  });

  it('does not flag a paired no-value operator as errored', () => {
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'ctx_param',
        operator: '=',
        value: 'xxx',
        pair: { operator: 'is_null', value: null },
      },
    ];
    const chip = findChip(buildChips(conditions, [], pairedFields, false));
    expect(chip?.pair?.error).toBeUndefined();
  });

  it('renders the no-value placeholder for a paired "is set"/"is not set" operator', () => {
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'ctx_param',
        operator: '=',
        value: 'xxx',
        pair: { operator: 'is_null', value: null },
      },
    ];
    const chip = findChip(buildChips(conditions, [], pairedFields, false));
    expect(chip?.pair).toEqual({ attribute: 'Value', operator: 'is not set', value: '—' });
  });

  it('omits pair when the field has no pairedField', () => {
    const plainFields: FieldMetadata[] = [
      { name: 'ctx_param', label: 'Context Param', type: 'string' },
    ];
    const conditions: Condition[] = [
      {
        type: 'condition',
        field: 'ctx_param',
        operator: '=',
        value: 'xxx',
        pair: { operator: '=', value: 'yyy' },
      },
    ];
    expect(findChip(buildChips(conditions, [], plainFields, false))?.pair).toBeUndefined();
  });
});

describe('buildChips — nested value group display (WDS-156)', () => {
  const nestedFields: FieldMetadata[] = [
    {
      name: 'attack_type',
      label: 'Attack type',
      type: 'enum',
      operators: ['in', 'not_in', '=', '!='],
      values: [
        {
          label: 'Input-based attacks',
          children: [
            { value: 'xss', label: 'Cross-site scripting (XSS)' },
            { value: 'rce', label: 'Remote code execution (RCE)' },
            {
              label: 'SQL injection',
              children: [
                { value: 'sqli_boolean', label: 'Boolean-based blind SQLi' },
                { value: 'sqli_generic', label: 'Generic SQLi' },
                { value: 'sqli_time', label: 'Time-based blind SQLi' },
                { value: 'sqli_union', label: 'Union-based SQLi' },
              ],
            },
          ],
        },
      ],
    },
  ];

  const inChip = (values: Array<string | number>) =>
    findChip(
      buildChips(
        [{ type: 'condition', field: 'attack_type', operator: 'in', value: values }],
        [],
        nestedFields,
        false,
      ),
    );

  it('shows only the group name when every sub-value is selected', () => {
    const chip = inChip(['sqli_boolean', 'sqli_generic', 'sqli_time', 'sqli_union']);
    expect(chip?.value).toBe('SQL injection');
    // A single collapsed token is one part — no multi-part rendering.
    expect(chip?.valueParts).toBeUndefined();
  });

  it('shows the whole top-level section name when every leaf is selected', () => {
    const chip = inChip(['xss', 'rce', 'sqli_boolean', 'sqli_generic', 'sqli_time', 'sqli_union']);
    expect(chip?.value).toBe('Input-based attacks');
    expect(chip?.valueParts).toBeUndefined();
  });

  it('enumerates leaves (no count) when a group is partially selected', () => {
    const chip = inChip(['sqli_union', 'sqli_time']);
    expect(chip?.value).toBe('Time-based blind SQLi, Union-based SQLi');
    expect(chip?.valueParts).toEqual(['Time-based blind SQLi', 'Union-based SQLi']);
  });

  it('shows a single selected sub-value as its own label', () => {
    expect(inChip(['sqli_union'])?.value).toBe('Union-based SQLi');
  });

  it('renders section leaves individually, not as the section group', () => {
    const chip = inChip(['xss', 'rce']);
    expect(chip?.valueParts).toEqual(['Cross-site scripting (XSS)', 'Remote code execution (RCE)']);
  });

  it('mixes a section leaf with a partially-selected submenu group', () => {
    const chip = inChip(['xss', 'sqli_union']);
    expect(chip?.valueParts).toEqual(['Cross-site scripting (XSS)', 'Union-based SQLi']);
  });

  it('mixes a section leaf with a fully-selected submenu group', () => {
    const chip = inChip(['xss', 'sqli_boolean', 'sqli_generic', 'sqli_time', 'sqli_union']);
    expect(chip?.valueParts).toEqual(['Cross-site scripting (XSS)', 'SQL injection']);
  });
});
