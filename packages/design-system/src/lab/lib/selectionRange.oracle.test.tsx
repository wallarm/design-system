// Differential oracle (K7): behaviors `createKeySelection` with `toggle` ranges against the DS
// `useSelectionState`, which DS Selection and BulkBar select with (Table's selection column
// applies the same rule). A twin of either selects through this mode.

import { useState } from 'react';
import { describe, expect, it } from '@rstest/core';
import { act, renderHook } from '@testing-library/react';
import { createKeySelection } from '@wallarm-org/behaviors';
import { useSelectionState } from '../../components/Selection/useSelectionState';

const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const DISABLED = new Set(['c', 'f']);
const why = { reason: 'item-press' };

function useDs() {
  const [value, setValue] = useState<string[]>([]);
  return useSelectionState({
    items: IDS,
    getItemId: id => id,
    value,
    onChange: setValue,
    disabledIds: DISABLED,
  });
}

function ours() {
  let keys: string[] = [];
  const model = createKeySelection<string>({
    keys: () => keys,
    set: next => {
      keys = next;
      return true;
    },
    order: () => IDS,
    selectable: key => !DISABLED.has(key),
  });
  return {
    // The twin's press: a disabled row does nothing, as DS's `toggleItem`.
    press(id: string, shift: boolean) {
      if (DISABLED.has(id)) return;
      if (shift) model.extend(id, { from: null, additive: false, toggle: true }, why);
      else model.toggle(id, why);
    },
    keys: () => [...keys].sort(),
  };
}

describe('toggle ranges against DS useSelectionState', () => {
  it('every press and Shift-press of a long sequence selects the same rows', () => {
    const ds = renderHook(useDs);
    const twin = ours();
    // A fixed pseudo-random sequence, so a failure replays.
    let seed = 7;
    const next = () => {
      seed = (seed * 48271) % 2147483647;
      return seed;
    };
    for (let step = 0; step < 300; step++) {
      const id = IDS[next() % IDS.length] as string;
      const shift = next() % 3 !== 0;
      act(() => ds.result.current.toggleItem(id, { shiftKey: shift }));
      twin.press(id, shift);
      expect({ step, id, shift, keys: twin.keys() }).toEqual({
        step,
        id,
        shift,
        keys: [...ds.result.current.selectedIds].sort(),
      });
    }
  });
});
