// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import type { ComponentProps } from 'react';

import { toggle } from '../../../primitives/toggle/togglePrimitive';
import { createParts } from '../../createParts';
import { useToolbarScope } from '../../RovingScopeContext';

const parts = createParts(toggle, { root: 'button', icon: 'span' });
const RootPart = parts.Root;

/**
 * Unstyled Toggle parts on the behaviors kernel; published from `./react` as `ToggleRoot` (a
 * `<button aria-pressed>` that never submits) and `ToggleIcon` (an icon inside it, hidden from
 * screen readers; `mirror` flips it in right-to-left text; an icon-only toggle needs an `aria-label`).
 * @stable
 */
export const { Icon } = parts;

/**
 * The toggle button. Inside a `ToolbarRoot` it joins the toolbar's one tab stop and arrows on its
 * own (UI SDK); `scope={null}` keeps it out, and a `scope` of your own replaces the toolbar's.
 * @stable
 */
export function Root(props: ComponentProps<typeof RootPart>) {
  const around = useToolbarScope();
  return <RootPart {...props} scope={props.scope === undefined ? around : props.scope} />;
}
Root.displayName = 'ToggleRoot';
/**
 * `select(state, api)` of the enclosing Toggle Root (e.g. its `pressed`, for a pressed look).
 * @stable
 */
export const useToggleState = parts.useRoot;
