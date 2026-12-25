/** Reveal within this viewport only; scrolling the page would move an off-screen row. */
export const revealItem = (viewport: HTMLElement, item: HTMLElement, behavior?: ScrollBehavior) => {
  const styles = getComputedStyle(viewport);
  const start = Number.parseFloat(styles.scrollPaddingInlineStart) || 0;
  const end = Number.parseFloat(styles.scrollPaddingInlineEnd) || 0;
  const rtl = styles.direction === 'rtl';
  const box = viewport.getBoundingClientRect();
  const target = item.getBoundingClientRect();
  const left = box.left + (rtl ? end : start);
  const right = box.right - (rtl ? start : end);
  let delta = 0;
  if (target.width > right - left) delta = rtl ? target.right - right : target.left - left;
  else if (target.left < left) delta = target.left - left;
  else if (target.right > right) delta = target.right - right;
  if (delta) viewport.scrollBy({ left: delta, ...(behavior ? { behavior } : {}) });
};
