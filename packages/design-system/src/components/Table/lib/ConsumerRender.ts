import type { ReactNode } from 'react';

interface ConsumerRenderProps<A> {
  render: (arg: A) => ReactNode;
  arg: A;
  /**
   * Not read: an input of the host's element, so the compiled host creates a
   * new element — and re-renders this one — whenever it changes. Pass
   * `table.state` (a new object on every table state change), which covers the
   * row / column / cell getters the callback may read.
   */
  rev: unknown;
}

/**
 * Renders a consumer callback (`header`, `meta.renderMenuAction`,
 * `renderExpandedRow`) as its own element, so the hooks it calls live in a
 * fiber of their own and its context reads update by themselves.
 *
 * It returns no JSX and calls no hooks, so the React Compiler does not take it
 * for a component and leaves it as written: `render(arg)` runs on every render
 * of this fiber — a parent update, the callback's own state or a context it
 * reads. Compiled, the call would be cached against unchanged props and the
 * callback's hooks skipped ("Rendered fewer hooks than expected"). Keep it this
 * way; `Table.reactivity.test.tsx` covers it.
 */
export const ConsumerRender = <A>({ render, arg }: ConsumerRenderProps<A>): ReactNode =>
  render(arg);
