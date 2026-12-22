// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.

/**
 * The elements a field label names: a native control, or an element with a control role. Narrowed
 * from UI SDK's to the controls this package renders (no single radio: a radio group's label names
 * the group). The one `data-slot` hook is a combobox's trigger (UI SDK 6eb12cca), which closes
 * itself to fields while an input sits beside it, so it's the control only when the input is in
 * the popup; a trigger given a slot of its own (`{ as, slot }`) isn't found. An `aria-hidden`
 * input, select or textarea (a custom control's form mirror) is never the control: its visible
 * part is.
 */
export const controlSelector =
  'input:not([type="hidden"]):not([aria-hidden="true"]),select:not([aria-hidden="true"]),textarea:not([aria-hidden="true"]),[role="checkbox"],[role="switch"],' +
  '[role="radiogroup"],[role="combobox"],[role="slider"],[role="spinbutton"],[role="textbox"],' +
  '[role="listbox"],[data-slot="combobox-trigger"],[data-slot="file-upload-trigger"]';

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

/** A hidden form input's style (Zag `visuallyHiddenStyle`): out of sight and layout, still in the form. */
export const VISUALLY_HIDDEN = {
  border: '0',
  clip: 'rect(0 0 0 0)',
  height: '1px',
  margin: '-1px',
  overflow: 'hidden',
  padding: '0',
  position: 'absolute',
  width: '1px',
  whiteSpace: 'nowrap',
  wordWrap: 'normal',
};
