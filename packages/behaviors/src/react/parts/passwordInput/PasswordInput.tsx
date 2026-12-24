// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Upstream `react/src/password-input.tsx`. Ours: no Field wiring (pass `controlId` and the Field's
// states as options), no `render`; `dataSlot` on the control.
import { createContext, type ReactElement, type ReactNode, useContext } from 'react';

import {
  type PasswordInputOptions,
  type PasswordInputState,
  passwordInput,
  publicState,
} from '../../../primitives/passwordInput/passwordInputPrimitive';
import { createPartSet, type PartProps, usePart } from '../../createParts';

const { parts, raw } = createPartSet(passwordInput, {
  root: 'div',
  control: 'input',
  toggle: 'button',
});
// The root as it runs: its `controller` is the option's (a `PasswordInputController`), where the
// generated Root's type wants the whole api.
const RootPart = raw.root;

// What the control renders from the root: the value React keeps.
const ControlValue = createContext<{
  value?: string | undefined;
  defaultValue?: string | undefined;
}>({});

// React warns about a `value` without `onChange`. `onValueChange` is the change handler here.
const ignore = () => undefined;

/**
 * The props of `PasswordInputRoot`: the `passwordInput` options and every `<div>` attribute.
 * @stable
 */
export type PasswordInputRootProps = Omit<
  PartProps<'div'>,
  'defaultValue' | 'onChange' | 'onSelect' | 'children' | keyof PasswordInputOptions
> &
  PasswordInputOptions & {
    /** The parts, or a function of the field's state (UI SDK), for a hint like Caps Lock. */
    children?: ReactNode | ((state: PasswordInputState) => ReactNode);
  };

// Renders the root's function children inside it, where its state is.
function StateChildren({ render }: { render: (state: PasswordInputState) => ReactNode }) {
  const state = parts.useRoot(publicState);
  return state ? render(state) : null;
}

/**
 * Holds the field and its toggle. Presses on its own text and icons focus the field; published
 * from `./react` as `PasswordInputRoot`.
 * @stable
 */
export function PasswordInputRoot({ children, ...props }: PasswordInputRootProps): ReactElement {
  const { value, defaultValue } = props;
  if (!RootPart) throw new Error('No PasswordInput root');
  return (
    <ControlValue value={{ value, defaultValue }}>
      <RootPart {...props}>
        {typeof children === 'function' ? <StateChildren render={children} /> : children}
      </RootPart>
    </ControlValue>
  );
}
PasswordInputRoot.displayName = 'PasswordInputRoot';

/**
 * The props of `PasswordInputControl`: every `<input>` attribute but those the root's options set.
 * `dataSlot` replaces its `data-slot` (`password-input-control`).
 * @stable
 */
export type PasswordInputControlProps = Omit<
  PartProps<'input'>,
  | 'value'
  | 'defaultValue'
  | 'children'
  | 'type'
  | 'name'
  | 'form'
  | 'required'
  | 'disabled'
  | 'readOnly'
  | 'autoComplete'
> & { dataSlot?: string | undefined };

/**
 * The native `<input>`. Its type follows whether the password is shown, and form attributes come
 * from the root; published from `./react` as `PasswordInputControl`.
 * @stable
 */
export function PasswordInputControl({
  dataSlot,
  ...props
}: PasswordInputControlProps): ReactElement | null {
  const { value, defaultValue } = useContext(ControlValue);
  // The value stays React's, so the field is a native controlled or uncontrolled input: a
  // controlled one's `defaultValue` stays off it, and a form reset reads it from the options.
  const element = {
    ...props,
    value,
    defaultValue: value === undefined ? defaultValue : undefined,
    onChange: props.onChange ?? (value === undefined ? undefined : ignore),
  };
  return usePart(passwordInput, 'control', {}, element, 'input', dataSlot);
}
PasswordInputControl.displayName = 'PasswordInputControl';

/**
 * Shows and hides the password. Name it by what it does, like "Show password": it's a toggle
 * button, and `aria-pressed` says whether the password is shown; published from `./react` as
 * `PasswordInputToggle`.
 * @stable
 */
export const PasswordInputToggle = parts.Toggle;

/**
 * `select(state, api)` of the enclosing PasswordInputRoot (its `visible`, `capsLock`, `disabled`).
 * @stable
 */
export const usePasswordInputState = parts.useRoot;
