import { describe, expect, it } from '@rstest/core';

import { parseFilterInputErrors } from '../FilterInputErrors/parseFilterInputErrors';
import { buildChips } from '../hooks/useFilterInputExpression/buildChips';
import { applyKnownFieldHelpers } from '../lib/applyKnownFieldHelpers';
import { createStatusCodeSuggestions } from '../lib/statusCode';
import type { Condition, FieldMetadata } from '../types';

// Mirrors the Default story: the backend sends sample options for both fields,
// and `status_code` samples include bare class digits labelled with themselves.
const fields: FieldMetadata[] = applyKnownFieldHelpers([
  {
    name: 'application_id',
    label: 'Application ID',
    type: 'integer',
    operators: ['=', '!=', 'in'],
    strictValues: false,
    values: [
      { value: '3', label: 'API Console' },
      { value: '42', label: 'GraphQL Demo' },
    ],
  },
  {
    name: 'status_code',
    label: 'Status Code',
    type: 'integer',
    operators: ['=', '!=', 'in'],
    strictValues: false,
    values: [
      { value: '3', label: '3' },
      { value: '404', label: '404' },
    ],
  },
]);

// `application_id in [API Console, GraphQL Demo]` after the field was changed
// to Status Code: the ids stay, but no longer fit the new field.
const switched: Condition[] = [
  { type: 'condition', field: 'status_code', operator: 'in', value: ['3', '42'], error: 'value' },
];

describe('FilterInput — values carried over a field change', () => {
  it('keeps the labels of the field the values came from on the chip', () => {
    const chip = buildChips(switched, [], fields, false).find(c => c.variant === 'chip');
    expect(chip?.value).toBe('API Console, GraphQL Demo');
  });

  it('keeps a genuine value of the new field raw', () => {
    const conditions: Condition[] = [
      { type: 'condition', field: 'status_code', operator: 'in', value: ['404'] },
    ];
    const chip = buildChips(conditions, [], fields, false).find(c => c.variant === 'chip');
    expect(chip?.value).toBe('404');
  });

  it('names the invalid values by their labels in the error message', () => {
    expect(parseFilterInputErrors(switched, fields)).toEqual([
      'Invalid value for Status Code: API Console, GraphQL Demo',
    ]);
  });

  it('does not throw for selected values that are not status codes', () => {
    const suggest = createStatusCodeSuggestions();
    expect(() => suggest('', { selectedValues: ['3', '42'] })).not.toThrow();
    expect(suggest('', { selectedValues: ['3', '42', '404'] }).map(o => o.value)).toEqual([
      '404',
      '0XX',
      '1XX',
      '2XX',
      '3XX',
      '4XX',
      '5XX',
    ]);
  });
});
