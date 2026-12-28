import type { ComponentProps } from 'react';

import { radioGroup } from '../../../primitives/radioGroup/radioGroupPrimitive';
import { createParts } from '../../createParts';
import { useToolbarScope } from '../../RovingScopeContext';

const parts = createParts(radioGroup, {
  root: 'div',
  item: 'label',
  'item-control': 'div',
  'item-text': 'span',
  description: 'p',
  'item-input': 'input',
  indicator: 'div',
});

/**
 * Unstyled RadioGroup parts on the behaviors kernel; published from `./react` as
 * `RadioGroup<Part>` (see `react/primitives.ts`). Every part but Root takes its item's `value`
 * (and `disabled`).
 * @stable
 */
export const { Item, ItemControl, ItemText, Description, ItemInput, Indicator } = parts;
const RootPart = parts.Root;

/**
 * The radio group. Inside a `ToolbarRoot` its radios join the toolbar's one tab stop and arrows
 * on their own (UI SDK 2d80edd8); `scope={null}` keeps it out.
 * @stable
 */
export function Root(props: ComponentProps<typeof RootPart>) {
  const around = useToolbarScope();
  return <RootPart {...props} scope={props.scope === undefined ? around : props.scope} />;
}
Root.displayName = 'RadioGroupRoot';
/**
 * `select(state, api)` of the enclosing RadioGroup Root (e.g. its `value`, for an indicator).
 * @stable
 */
export const useRadioGroupState = parts.useRoot;
