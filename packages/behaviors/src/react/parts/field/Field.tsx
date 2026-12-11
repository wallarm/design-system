import { field } from '../../../primitives/field/fieldPrimitive';
import { createParts } from '../../createParts';

const single = createParts(field, {
  root: 'div',
  label: 'label',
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

// In its own module, so a Field alone leaves the FieldSet parts out of a bundle.
export {
  SetDescription,
  SetError,
  SetLegend,
  SetRoot,
  useFieldSetState,
} from './FieldSet';
