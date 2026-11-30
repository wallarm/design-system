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
      if (own.top < outer.top) box.scrollTop -= outer.top - own.top;
      else if (own.bottom > outer.bottom) box.scrollTop += own.bottom - outer.bottom;
      return;
    }
    if (box === content) return;
  }
}
