import { createContext, useContext } from 'react';
import { type ResizableController, resizable } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';

// The DS Resizable's three parts on the behaviors `resizable` primitive, under the DS data-slots.
export const parts = createParts(resizable, {
  root: { as: 'div', slot: 'resizable-panel-group' },
  panel: { as: 'div', slot: 'resizable-panel' },
  handle: { as: 'div', slot: 'resizable-handle' },
});

/** A layout as react-resizable-panels (and so the DS) passes it: each panel's percent by its id. */
export type LayoutMap = { [panelId: string]: number };

interface ResizableContextValue {
  orientation: 'horizontal' | 'vertical';
  controller: ResizableController | undefined;
  /** The group's `defaultLayout`, which wins over a panel's own `defaultSize` (as rrp's). */
  defaultLayout: LayoutMap | undefined;
}

const ResizableContext = createContext<ResizableContextValue>({
  orientation: 'horizontal',
  controller: undefined,
  defaultLayout: undefined,
});

export const ResizableProvider = ResizableContext.Provider;

export const useResizableContext = (): ResizableContextValue => useContext(ResizableContext);

/** The DS's sizes: a number is pixels (rrp), a string keeps its unit, and no unit is percent. */
export const toSize = <T extends number | string | undefined>(size: T) =>
  (typeof size === 'number' ? `${size}px` : size) as T extends undefined
    ? undefined
    : `${number}px` | `${number}%`;

/** `layout` (percent, in panel order) as a map by panel id. */
export const toMap = (ids: readonly string[], layout: readonly number[]): LayoutMap =>
  Object.fromEntries(ids.map((id, index) => [id, layout[index] ?? 0]));
