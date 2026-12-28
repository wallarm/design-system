/**
 * Zag `scrollIntoView(item, { block: 'nearest', rootEl: content })`: scrolls the nearest scroller
 * between the item and the content, never the page. DS Select never scrolls (its content is not
 * the scroller): an oracle bug, not copied.
 */
export function scrollToItem(item: HTMLElement, content: HTMLElement): void {
  for (let box = item.parentElement; box; box = box.parentElement) {
    const scrolls = /auto|scroll|overlay/.test(getComputedStyle(box).overflowY);
    if (scrolls && box.scrollHeight > box.clientHeight) {
      const outer = box.getBoundingClientRect();
      const own = item.getBoundingClientRect();
      // After UI SDK cb87d505: a transform around the list, like a popup's scale as it opens, scales
      // the boxes and not the scroll position, so the offset is scaled back. The layout size is
      // rounded, so a size within its rounding isn't scaled.
      const layout = box.offsetHeight;
      const scale =
        layout > 0 && outer.height > 0 && Math.abs(layout - outer.height) > 0.5
          ? layout / outer.height
          : 1;
      if (own.top < outer.top) box.scrollTop -= (outer.top - own.top) * scale;
      else if (own.bottom > outer.bottom) box.scrollTop += (own.bottom - outer.bottom) * scale;
      return;
    }
    if (box === content) return;
  }
}
