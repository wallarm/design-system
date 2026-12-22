/** One measured bundle: an entry of the package and its gzipped bytes. */
export interface SizeRow {
  name: string;
  size: number;
  /** How far over its budget it may go, when not the default. */
  tolerance?: number;
}

/**
 * What `scripts/size.ts` (X-10) fails on: an entry more than `tolerance` over its budget, one
 * without a budget, and a budget whose entry is gone.
 */
export function sizeProblems(
  rows: SizeRow[],
  budgets: Record<string, number>,
  tolerance = 0.03,
): string[] {
  const names = new Set(rows.map(row => row.name));
  return [
    ...rows.flatMap(({ name, size, tolerance: own = tolerance }) => {
      const budget = budgets[name];
      if (budget === undefined) return [`${name}: no budget; run size --update`];
      return size > budget * (1 + own)
        ? [`${name}: ${size} B is over its budget of ${budget} B`]
        : [];
    }),
    ...Object.keys(budgets)
      .filter(name => !names.has(name))
      .map(name => `${name}: budget for no entry; run size --update`),
  ];
}
