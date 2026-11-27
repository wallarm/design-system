// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.

/**
 * The elements a field label names: a native control, or an element with a control role. Narrowed
 * from UI SDK's to the controls this package renders (no `data-slot` hooks, no single radio: a
 * radio group's label names the group).
 */
export const controlSelector =
  'input:not([type="hidden"]),select,textarea,[role="checkbox"],[role="switch"],' +
  '[role="radiogroup"],[role="combobox"],[role="slider"],[role="spinbutton"],[role="textbox"],' +
  '[role="listbox"]';

/**
 * The control at or inside `root` that a label names: `root` itself when it is one, else its first
 * control. `accepts` skips controls that belong to something else, like a nested field.
 */
export function findControl(
  root: HTMLElement,
  accepts: (el: HTMLElement) => boolean = () => true,
): HTMLElement | undefined {
  if (root.matches(controlSelector)) return root;
  for (const el of root.querySelectorAll<HTMLElement>(controlSelector)) {
    if (accepts(el)) return el;
  }
  return undefined;
}
