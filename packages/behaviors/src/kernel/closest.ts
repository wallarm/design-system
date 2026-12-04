// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The "did you mean" hint, moved out of `dev.ts`: list data names a mistyped `type` in production
// too, so it can't live behind `#dev`.

// How many single-character edits turn `a` into `b`.
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        (row[j] as number) + 1,
        (next[j - 1] as number) + 1,
        (row[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    row = next;
  }
  return row[b.length] as number;
}

/** The first candidate within two edits of `name`, for a "did you mean" hint. */
export function closest(name: string, candidates: readonly string[]): string | undefined {
  return candidates.find(candidate => distance(name, candidate) <= 2);
}
