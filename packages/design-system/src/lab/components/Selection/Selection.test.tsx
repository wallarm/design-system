// The lab Selection against DS: the same props, look (lookParity on the DS stories) and Shift
// ranges that take the pressed item's new state (createKeySelection `toggle`, K7).
import { useState } from 'react';

import { describe, expect, it } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type * as Ds from '../../../components/Selection';
import * as DsStories from '../../../components/Selection/Selection.stories';
import { ofType } from '../../testing/dom';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import type * as Lab from './index';
import { Selection, SelectionAll, SelectionItem } from './index';
import * as LabStories from './Selection.stories';

const items = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id }));
const NONE: string[] = [];

function Harness({ initial = NONE, locked = '' }: { initial?: string[]; locked?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <Selection items={items} getItemId={item => item.id} value={value} onChange={setValue}>
      <SelectionAll />
      {items.map(item => (
        <SelectionItem key={item.id} itemId={item.id} disabled={item.id === locked}>
          {item.id}
        </SelectionItem>
      ))}
    </Selection>
  );
}

const box = (name: string) => ofType(screen.getByRole('checkbox', { name }), HTMLInputElement);
const shiftClick = (name: string) =>
  fireEvent.click(ofType(box(name).closest('label'), HTMLElement), { shiftKey: true });

describe('Selection on createKeySelection', () => {
  it('keeps the DS props', () => {
    const same: [
      Equals<Lab.SelectionItemProps, Ds.SelectionItemProps>,
      Equals<Lab.SelectionAllProps, Ds.SelectionAllProps>,
      Equals<Lab.SelectionActionBarProps, Ds.SelectionActionBarProps>,
    ] = [true, true, true];
    expect(same).toEqual([true, true, true]);
  });

  it('a Shift-click on a selected item clears the range from the last pressed one', async () => {
    render(<Harness />);
    await userEvent.click(box('a'));
    shiftClick('d');
    expect(['a', 'b', 'c', 'd'].map(name => box(name).checked)).toEqual([true, true, true, true]);
    shiftClick('b');
    expect(['b', 'c', 'd'].map(name => box(name).checked)).toEqual([false, false, false]);
    expect(box('a')).toBeChecked();
  });

  it('a range skips a disabled item, and select-all counts only enabled ones', async () => {
    render(<Harness locked='c' />);
    await userEvent.click(box('a'));
    shiftClick('e');
    expect(box('c')).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toBeChecked();
  });

  it('names each checkbox by its item', () => {
    render(<Harness />);
    expect(screen.getAllByRole('checkbox')).toHaveLength(6);
    expect(box('e')).toBeInTheDocument();
  });
});

describe('Selection look parity', () => {
  it.each(['Default', 'WithSelectAll', 'WithDisabled', 'Grid'])('%s looks as in DS', async name => {
    const Story = storyComponent(LabStories, name);
    const DsStory = storyComponent(DsStories, name);
    const prepare = async () => {
      const first = screen.getAllByTestId('selection--item')[0]?.querySelector('input');
      if (first) await userEvent.click(first);
    };
    // The lab story shows its DS half too: compare its `lab` half.
    const result = await lookParity(labStory(Story), <DsStory />, {
      prepare,
      // The lab Checkbox's and Button's looks have their own parity tests. `selection-all` lands on
      // the lab Checkbox's input, not its label (the kernel's slot wins there); no CSS reads it.
      ignoreSlots: [
        'checkbox',
        'checkbox-control',
        'checkbox-indicator',
        'checkbox-input',
        'checkmark',
        'button',
        'selection-all',
      ],
    });
    expect(result).toBe('');
  });
});
