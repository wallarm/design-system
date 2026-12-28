/**
 * Paints `style()`, a `;`-separated style string like `left:4px;top:8px`, on `el` now and on each
 * `subscribe` notification, without a React render: the canvas behaviors' stand-in for UI SDK's
 * `live` style. It repaints only when the string changed, and first removes what it painted last,
 * so a property the new string drops is cleared. Returns the cleanup, which unsubscribes and removes
 * every property it painted.
 * @stable
 */
function paintStyle(
  el: ElementCSSInlineStyle,
  style: () => string | undefined,
  subscribe?: (listener: () => void) => () => void,
) {
  let painted: string | undefined;
  let names: string[] = [];
  const clear = () => {
    for (const name of names) el.style.removeProperty(name);
    names = [];
  };
  const paint = () => {
    const next = style() || undefined;
    if (next === painted) return;
    painted = next;
    clear();
    for (const declaration of next?.split(';') ?? []) {
      const colon = declaration.indexOf(':');
      if (colon < 0) continue;
      const name = declaration.slice(0, colon).trim();
      el.style.setProperty(name, declaration.slice(colon + 1).trim());
      names.push(name);
    }
  };
  paint();
  const unsubscribe = subscribe?.(paint);
  return () => {
    unsubscribe?.();
    clear();
    painted = undefined;
  };
}

export { paintStyle };
