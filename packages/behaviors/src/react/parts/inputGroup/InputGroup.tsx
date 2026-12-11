// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Upstream `react/src/input.tsx`'s group and clear. Ours: `dataSlot` instead of `render`.
import type { ReactElement } from 'react';
import {
  type InputGroupOptions,
  inputGroup,
} from '../../../primitives/inputGroup/inputGroupPrimitive';
import { createParts, type PartProps, usePart } from '../../createParts';
import { usePrimitive } from '../../usePrimitive';

const parts = createParts(inputGroup, { group: 'div', clear: 'button' });

/**
 * The props of `InputGroup`: its options and every `<div>` attribute.
 * @stable
 */
export type InputGroupProps = PartProps<'div'> &
  InputGroupOptions & {
    /** Replaces its `data-slot` (`input-group`), like a composite's own name. */
    dataSlot?: string | undefined;
  };

/**
 * Holds an input or a textarea with icons, text and buttons around it. Presses on its text and
 * icons focus the field; published from `./react` as `InputGroup`.
 * @stable
 */
export function InputGroup({
  clearOnEscape,
  dataSlot,
  ...props
}: InputGroupProps): ReactElement | null {
  const options = { clearOnEscape };
  const handle = usePrimitive(inputGroup, options);
  return usePart(handle, 'group', {}, props, 'div', dataSlot, options);
}
InputGroup.displayName = 'InputGroup';

/**
 * Empties the field in its group and focuses it. Shown while there's text to clear; with
 * `keepMounted="inert"` it keeps its space instead; published from `./react` as `InputClear`.
 * @stable
 */
export const InputClear = parts.Clear;

/**
 * `select(state, api)` of the enclosing InputGroup (its `filled`, `disabled`, `readOnly`).
 * @stable
 */
export const useInputGroupState = parts.useRoot;
