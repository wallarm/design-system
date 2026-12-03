import { field, fieldSet } from '../../../primitives/field/fieldPrimitive';
import { createParts } from '../../createParts';

const single = createParts(field, {
  root: 'div',
  label: 'label',
  description: 'p',
  error: 'div',
});
const set = createParts(fieldSet, {
  root: 'fieldset',
  legend: 'legend',
  description: 'p',
  error: 'div',
});

/**
 * Unstyled Field and FieldSet parts on the behaviors kernel; published from `./react` as
 * `Field<Part>` and `FieldSet<Part>` (see `react/primitives.ts`).
 * @stable
 */
export const { Root, Label, Description } = single;
/** @stable */
export const ErrorText = single.Error;
/**
 * `select(state, api)` of the enclosing field Root: a control part's attrs and `adopt`.
 * @stable
 */
export const useFieldState = single.useRoot;

/** @stable */
export const SetRoot = set.Root;
/** @stable */
export const SetLegend = set.Legend;
/** @stable */
export const SetDescription = set.Description;
/** @stable */
export const SetError = set.Error;
/** @stable */
export const useFieldSetState = set.useRoot;
