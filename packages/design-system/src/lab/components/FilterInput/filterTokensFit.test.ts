import { describe, expect, test } from '@rstest/core';
import { type FilterField, filterToken, filterTokenParts } from '@wallarm-org/behaviors';

import type { Condition, FieldMetadata } from '../../../components/FilterInput/types';

const FIELDS: FieldMetadata[] = [
  {
    name: 'status',
    label: 'Status',
    type: 'enum',
    options: ['active', 'blocked'],
    operators: ['=', '!='],
  },
  { name: 'code', label: 'Code', type: 'integer' },
];

describe('filter tokens fit', () => {
  test('DS FilterInput conditions map onto filter tokens and back', () => {
    // The type-level half of the fit: a DS FieldMetadata is a FilterField.
    const fields: readonly FilterField[] = FIELDS;
    const conditions = [
      { type: 'condition', field: 'status', operator: '=', value: 'active' },
      { type: 'condition', field: 'status', operator: '!=', value: 'blocked' },
    ] satisfies Condition[];
    for (const c of conditions) {
      const token = filterToken(
        { field: c.field, operator: c.operator, value: String(c.value) },
        fields,
      );
      expect(filterTokenParts(token)).toEqual({
        field: c.field,
        operator: c.operator,
        value: c.value,
      });
      expect(token.status).toBeUndefined();
    }
  });
});
