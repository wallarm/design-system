import { describe, expect, it, rs } from '@rstest/core';
import { act, renderHook } from '@testing-library/react';

import { useNestedValueMenuState } from '../FilterInputMenu/FilterInputValueMenu/useNestedValueMenuState';
import { useValueMenuState } from '../FilterInputMenu/FilterInputValueMenu/useValueMenuState';
import { buildValueMenuSections } from '../lib/buildValueMenuSections';

const values = [
  { value: '4XX', label: '4XX' },
  { value: '5XX', label: '5XX' },
];

describe('useValueMenuState', () => {
  it('commits a check made right before the commit, with no render in between', () => {
    const onCommit = rs.fn();
    const { result } = renderHook(() =>
      useValueMenuState({
        values,
        open: true,
        multiSelect: true,
        initialValues: [],
        onSelect: () => {},
        onCommit,
      }),
    );

    // A fast outside click lands before React renders the last toggle: the commit reads the
    // checked values in the same task as the toggles.
    act(() => {
      result.current.handleItemSelect({ id: '4XX', label: '4XX', value: '4XX' });
      result.current.handleItemSelect({ id: '5XX', label: '5XX', value: '5XX' });
      result.current.commitChecked();
    });

    expect(onCommit).toHaveBeenCalledExactlyOnceWith(['4XX', '5XX']);
    expect(result.current.checkedValues).toEqual(['4XX', '5XX']);
  });

  it('drops a value unchecked right before the commit', () => {
    const onCommit = rs.fn();
    const { result } = renderHook(() =>
      useValueMenuState({
        values,
        open: true,
        multiSelect: true,
        initialValues: ['4XX', '5XX'],
        onSelect: () => {},
        onCommit,
      }),
    );

    act(() => {
      result.current.handleItemSelect({ id: '5XX', label: '5XX', value: '5XX' });
      result.current.commitChecked();
    });

    expect(onCommit).toHaveBeenCalledExactlyOnceWith(['4XX']);
  });
});

describe('useNestedValueMenuState', () => {
  it('commits leaf and group checks made right before the commit', () => {
    const allValues = [
      { value: 'api', label: 'API' },
      {
        label: 'Web',
        children: [
          { value: 'web-1', label: 'Web 1' },
          { value: 'web-2', label: 'Web 2' },
        ],
      },
    ];
    const sections = buildValueMenuSections(allValues, '', true);
    const rows = sections.flatMap(section => section.rows);
    const leafRow = rows.find(row => !row.isGroup);
    const groupRow = rows.find(row => row.isSelectAll);
    if (!leafRow || !groupRow) throw new Error('fixture rows missing');
    const onCommit = rs.fn();
    const { result } = renderHook(() =>
      useNestedValueMenuState({
        sections,
        allValues,
        open: true,
        multiSelect: true,
        initialValues: [],
        onSelect: () => {},
        onCommit,
      }),
    );

    act(() => {
      result.current.selectRow(leafRow, false);
      result.current.selectRow(groupRow, false);
      result.current.commitChecked();
    });

    expect(onCommit).toHaveBeenCalledExactlyOnceWith(['api', 'web-1', 'web-2']);
  });
});
