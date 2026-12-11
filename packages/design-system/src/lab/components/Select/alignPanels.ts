// Its own module, so FilterCascade takes it without SelectLevels.

/** The panels' first row padding plus border: a next panel's top sits this far above its opener. */
const PANEL_INSET = 9;

/** The positioner's default overflow padding (`position`): how close to the window's edge it goes. */
const VIEWPORT_PADDING = 8;

const PANELS = ':scope > :is([data-slot=select-level-panel], [data-slot=select-content-level])';

/**
 * @internal Lines each next panel's first row up with its opener in the previous panel, as that
 * panel is scrolled now, but no lower than keeps the panel inside the window. FilterCascade doesn't
 * clamp: an opener near the bottom pushed its panel off screen and gave the page a scrollbar.
 * `panels` selects the row's panels (the lab FilterCascade's are `filter-cascade-level`).
 */
export function alignPanels(row: HTMLElement | null, panels: string = PANELS) {
  const list = row?.querySelectorAll<HTMLElement>(panels);
  if (!row || !list) return;
  // No layout (jsdom) reads a 0 high window: nothing to keep inside.
  const height = row.ownerDocument.documentElement.clientHeight;
  const room = height ? height - VIEWPORT_PADDING - row.getBoundingClientRect().top : Infinity;
  let offset = 0;
  list.forEach((panel, depth) => {
    if (depth === 0) {
      panel.style.marginTop = '';
      return;
    }
    const previous = list[depth - 1] as HTMLElement;
    const opener = previous.querySelector<HTMLElement>('[role=treeitem][aria-expanded=true]');
    if (opener)
      offset +=
        opener.getBoundingClientRect().top - previous.getBoundingClientRect().top - PANEL_INSET;
    offset = Math.max(0, Math.min(offset, room - panel.offsetHeight));
    panel.style.marginTop = `${offset}px`;
  });
}
