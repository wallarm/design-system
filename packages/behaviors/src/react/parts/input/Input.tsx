// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Upstream `react/src/input.tsx` and `textarea.tsx`. Ours: no Field wiring (a Field passes its
// control attributes as props), no `render`; `asChild` and `dataSlot` instead.
import type { ReactElement } from 'react';
import {
  type InputGroupOptions,
  type InputOptions,
  type InputProps,
  input,
  inputGroup,
  type TextareaOptions,
  textarea,
} from '../../../primitives/input/inputPrimitive';
import { createParts, type PartProps, usePart } from '../../createParts';
import { usePrimitive } from '../../usePrimitive';

// React warns about a `value` without `onChange`. `onValueChange` is the change handler here.
const ignore = () => undefined;

/**
 * What a text control passes to its element: the value React keeps, so it stays a native
 * controlled or uncontrolled field, and an `onChange` React needs beside a `value`.
 */
function elementProps<P extends { onChange?: unknown }>(
  props: P,
  value: string | undefined,
  defaultValue: string | undefined,
) {
  return {
    ...props,
    value,
    defaultValue,
    onChange: props.onChange ?? (value === undefined ? undefined : ignore),
  };
}

/**
 * The props of `InputRoot`: the `input` options, its native states and every `<input>` attribute.
 * `dataSlot` replaces its `data-slot` (`input`).
 * @stable
 */
export type InputRootProps = Omit<PartProps<'input'>, 'value' | 'defaultValue' | keyof InputProps> &
  InputOptions &
  InputProps & { dataSlot?: string | undefined };

/**
 * A native `<input>` on the `input` primitive; published from `./react` as `InputRoot`.
 * @stable
 */
export function InputRoot({
  value,
  defaultValue,
  onValueChange,
  controller,
  disabled,
  readOnly,
  required,
  dataSlot,
  ...props
}: InputRootProps): ReactElement | null {
  const options = { value, defaultValue, onValueChange, controller };
  const handle = usePrimitive(input, options);
  return usePart(
    handle,
    'root',
    { disabled, readOnly, required },
    elementProps(props, value, defaultValue) as PartProps<'input'>,
    'input',
    dataSlot,
    options,
  );
}
InputRoot.displayName = 'InputRoot';

/**
 * The props of `TextareaRoot`: the `textarea` options, its native states and every `<textarea>`
 * attribute. `onSubmit` is the submit shortcut's, not a form's.
 * @stable
 */
export type TextareaRootProps = Omit<
  PartProps<'textarea'>,
  'value' | 'defaultValue' | 'onSubmit' | keyof InputProps
> &
  TextareaOptions &
  InputProps & { dataSlot?: string | undefined };

/**
 * A native `<textarea>` on the `textarea` primitive, which can grow with its text and submit on a
 * shortcut; published from `./react` as `TextareaRoot`.
 * @stable
 */
export function TextareaRoot({
  value,
  defaultValue,
  onValueChange,
  controller,
  autoResize,
  onSubmit,
  submitShortcut,
  disabled,
  readOnly,
  required,
  dataSlot,
  ...props
}: TextareaRootProps): ReactElement | null {
  const options = {
    value,
    defaultValue,
    onValueChange,
    controller,
    autoResize,
    onSubmit,
    submitShortcut,
  };
  const handle = usePrimitive(textarea, options);
  return usePart(
    handle,
    'root',
    { disabled, readOnly, required },
    elementProps(props, value, defaultValue) as PartProps<'textarea'>,
    'textarea',
    dataSlot,
    options,
  );
}
TextareaRoot.displayName = 'TextareaRoot';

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
