// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// `Group`, `Link`, `Input` and `useToolbarScope` are packages/react/src/toolbar.tsx's and
// toolbar-context.ts's; the group's disabled reaches the items as a prop (`groupDisabled`).
import {
  type ComponentProps,
  cloneElement,
  createContext,
  isValidElement,
  type ReactNode,
  useContext,
  useId,
} from 'react';

import { toolbar } from '../../../primitives/toolbar/toolbarPrimitive';
import { createParts } from '../../createParts';
import { RovingScopeContext } from '../../RovingScopeContext';

const parts = createParts(toolbar, {
  root: 'div',
  item: 'button',
  link: 'a',
  input: 'input',
  group: 'div',
  separator: 'div',
});
const ItemPart = parts.Item;
const LinkPart = parts.Link;
const InputPart = parts.Input;
const GroupPart = parts.Group;
const RootPart = parts.Root;

// Whether the toolbar group an item or a member sits in is disabled.
const GroupDisabledContext = createContext(false);

/**
 * Unstyled Toolbar parts on the behaviors kernel; published from `./react` as `Toolbar<Part>`.
 * @stable
 */
export const { Separator } = parts;

// Hands the toolbar's scope (a group's, disabled or not) to the toggles inside.
function ScopeProvider({
  disabled = false,
  children,
}: {
  disabled?: boolean;
  children: ReactNode;
}) {
  const scope = parts.useRoot((_state, api) => api.scopeIn(disabled));
  return <RovingScopeContext value={scope}>{children}</RovingScopeContext>;
}

// Puts `wrap` around the children: the element's own children under `asChild`, so the slot still
// merges onto that element.
function inside(
  props: { asChild?: boolean; children?: ReactNode },
  wrap: (node: ReactNode) => ReactNode,
) {
  const child = props.children;
  if (props.asChild && isValidElement<Record<string, unknown>>(child)) {
    const own = child.props.children;
    return isNode(own) ? cloneElement(child, undefined, wrap(own)) : child;
  }
  return wrap(child);
}

// Whether React can render `value`: an element's children, read from its untyped props.
const isNode = (value: unknown): value is ReactNode =>
  value == null ||
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'bigint' ||
  typeof value === 'boolean' ||
  isValidElement(value) ||
  (Array.isArray(value) && value.every(isNode));

/**
 * The toolbar: one tab stop and arrows for its items. `ToggleRoot`s, `ToggleGroupRoot`s and
 * `RadioGroupRoot`s inside join it (its scope, `useToolbarScope()`), with no `ToolbarItem` around
 * them.
 * @stable
 */
export function Root(props: ComponentProps<typeof RootPart>) {
  return (
    <RootPart {...props}>
      {inside(props, node => (
        <ScopeProvider>{node}</ScopeProvider>
      ))}
    </RootPart>
  );
}
Root.displayName = 'ToolbarRoot';

/**
 * A toolbar control (a `button`, or any focusable element through `asChild`). Its roving key is
 * `value` when given (a wrapped toggle item passes its own), else an id of its own.
 * @stable
 */
export function Item(props: ComponentProps<typeof ItemPart>) {
  const own = useId();
  const groupDisabled = useContext(GroupDisabledContext);
  // A toggle wrapped in an item is that item, so it doesn't join the scope a second time.
  return (
    <RovingScopeContext value={undefined}>
      <ItemPart {...props} value={props.value ?? own} groupDisabled={groupDisabled} />
    </RovingScopeContext>
  );
}
Item.displayName = 'ToolbarItem';

/**
 * A link in the toolbar. Disabled (its own `disabled`, its group's or the toolbar's), it keeps
 * focus with `aria-disabled` and doesn't navigate.
 * @experimental
 */
export function Link(props: ComponentProps<typeof LinkPart>) {
  const own = useId();
  const groupDisabled = useContext(GroupDisabledContext);
  return <LinkPart {...props} value={props.value ?? own} groupDisabled={groupDisabled} />;
}
Link.displayName = 'ToolbarLink';

/**
 * A text field in the toolbar; `value` is its text. Arrows move its caret, and leave it only from
 * the end they point at; disabled, it turns read-only and keeps focus (natively disabled with `focusableWhenDisabled`
 * false).
 * @experimental
 */
export function Input({ value, asChild, children, ...props }: ComponentProps<typeof InputPart>) {
  const own = useId();
  const groupDisabled = useContext(GroupDisabledContext);
  // `value` is the field's text: the part's `value` (its roving key, never a DOM attr) is an id of
  // its own, and the text reaches the `<input>` through `asChild`.
  const field = asChild && isValidElement<Record<string, unknown>>(children) ? children : <input />;
  return (
    <InputPart {...props} value={own} groupDisabled={groupDisabled} asChild>
      {value === undefined ? field : cloneElement(field, { value })}
    </InputPart>
  );
}
Input.displayName = 'ToolbarInput';

/**
 * A `role="group"` of related items (give it an `aria-label`). `disabled` disables every item in
 * it, and the toggles, toggle groups and radio groups that join through `useToolbarScope()`.
 * @experimental
 */
export function Group(props: ComponentProps<typeof GroupPart>) {
  const disabled = useContext(GroupDisabledContext) || Boolean(props.disabled);
  return (
    <GroupDisabledContext value={disabled}>
      <GroupPart {...props}>
        {inside(props, node => (
          <ScopeProvider disabled={disabled}>{node}</ScopeProvider>
        ))}
      </GroupPart>
    </GroupDisabledContext>
  );
}
Group.displayName = 'ToolbarGroup';

/**
 * `select(state, api)` of the enclosing Toolbar Root (e.g. its `orientation`); `undefined` outside one.
 * @stable
 */
export const useToolbarState = parts.useRoot;

export { useToolbarScope } from '../../RovingScopeContext';
