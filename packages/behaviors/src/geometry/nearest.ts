/**
 * The index of the value in `sorted` (ascending) nearest `x`, the lower one on a tie; -1 when
 * empty. A binary search: a pointer move over 10 000 points reads 14 of them.
 * @experimental
 */
export function nearestIndex(sorted: ArrayLike<number>, x: number): number {
  const n = sorted.length;
  if (!n) return -1;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((sorted[mid] as number) < x) lo = mid + 1;
    else hi = mid;
  }
  if (lo > 0 && x - (sorted[lo - 1] as number) <= (sorted[lo] as number) - x) return lo - 1;
  return lo;
}
