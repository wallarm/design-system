/**
 * The spotlight's gap around the target, as the DS Tour sets it.
 * @experimental
 */
export const SPOTLIGHT_OFFSET = 8;
/** @experimental */
export const SPOTLIGHT_RADIUS = 8;

/**
 * The backdrop's clip path: the boundary rectangle, then the spotlight's rounded rectangle drawn the
 * other way round, so the nonzero rule cuts it out as a hole (and presses in it reach the page).
 * @experimental
 */
export function spotlightPath(
  rect: { x: number; y: number; width: number; height: number },
  size: { width: number; height: number },
  radius: number,
): string {
  const { x, y, width, height } = rect;
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const arc = (dx: number, dy: number) => `a${r},${r},0,0,0,${dx},${dy}`;
  return (
    `M${size.width},${size.height} H0 V0 H${size.width} V${size.height} Z ` +
    `M${x + r},${y} ${arc(-r, r)} V${y + height - r} ${arc(r, r)} ` +
    `H${x + width - r} ${arc(r, -r)} V${y + r} ${arc(-r, -r)} Z`
  );
}
