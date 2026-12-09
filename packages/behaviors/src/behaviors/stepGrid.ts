// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The step grid `createArea` and `createSpans` snap to, without floating point drift. Ours: the part
// of UI SDK's `number/steps.ts` they use, here because the slider's copy sits a layer up.

type StepRange = { min: number; max: number; step: number };

function decimalsOf(value: number) {
  if (!Number.isFinite(value) || Number.isInteger(value)) return 0;
  const [mantissa = '', exponent] = String(value).toLowerCase().split('e');
  return Math.max(0, (mantissa.split('.')[1] ?? '').length - Number(exponent ?? 0));
}

const roundTo = (value: number, decimals: number) => Number(value.toFixed(Math.min(decimals, 100)));

// A count of steps without floating point noise.
const stepCount = (distance: number, step: number) => Number((distance / step).toPrecision(15));

// The step grid starts at `min` when it's finite, like a native range input, and at 0 otherwise.
const stepBase = (range: StepRange) => (Number.isFinite(range.min) ? range.min : 0);

const precisionOf = (range: StepRange) =>
  Math.max(decimalsOf(range.step), decimalsOf(stepBase(range)));

function maxOnGrid(range: StepRange) {
  if (!Number.isFinite(range.max) || !(range.step > 0)) return range.max;
  const base = stepBase(range);
  const steps = Math.floor(stepCount(range.max - base, range.step));
  return roundTo(base + steps * range.step, precisionOf(range));
}

/** A value on the step grid, rounded with `round`, like `Math.floor` for where a drag starts; not bounded. */
function onGrid(value: number, range: StepRange, round: (steps: number) => number = Math.round) {
  if (!(range.step > 0)) return value;
  const base = stepBase(range);
  return roundTo(
    base + round(stepCount(value - base, range.step)) * range.step,
    precisionOf(range),
  );
}

/** The nearest value on the step grid, within the bounds. */
function snapToStep(value: number, range: StepRange) {
  const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);
  if (!(range.step > 0)) return clamp(value, range.min, range.max);
  return roundTo(clamp(onGrid(value, range), range.min, maxOnGrid(range)), precisionOf(range));
}

export { onGrid, snapToStep };
