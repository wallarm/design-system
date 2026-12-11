import { fieldSet } from '../../../primitives/field/fieldPrimitive';
import { createParts } from '../../createParts';

const set = createParts(fieldSet, {
  root: 'fieldset',
  legend: 'legend',
  description: 'p',
  error: 'div',
});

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
