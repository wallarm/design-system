import type { ComponentProps, ReactNode, Ref } from 'react';
import { field, fieldControlAttrs } from '../../../primitives/field/fieldPrimitive';
import { createParts } from '../../createParts';
import { useMergedRef } from '../../mergeProps';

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
/**
 * The field's error. Children can be a function of the browser's `message`, for the error a submit
 * revealed (with `match="any"`); published as `FieldError`.
 * @stable
 */
export function ErrorText({
  children,
  ...props
}: Omit<ComponentProps<typeof single.Error>, 'children'> & {
  children?: ReactNode | ((error: { message: string }) => ReactNode);
}) {
  const message = single.useRoot(state => state.validity?.message ?? '') ?? '';
  return (
    <single.Error {...props}>
      {typeof children === 'function' ? children({ message }) : children}
    </single.Error>
  );
}
ErrorText.displayName = 'FieldError';

/**
 * A native `<input>` as the field's control part: it renders `fieldControlAttrs` itself and
 * registers with the field (`adopt`), so the root writes nothing to it (UI SDK `FieldControl`).
 * Published as `FieldControl`.
 * @experimental
 */
export function Control({ ref, ...props }: ComponentProps<'input'>) {
  const control = single.useRoot((state, api, id) => ({
    attrs: fieldControlAttrs(state, id) as ComponentProps<'input'>,
    adopt: api.adopt as Ref<HTMLInputElement>,
  }));
  const merged = useMergedRef(control?.adopt, ref);
  return <input {...control?.attrs} {...props} ref={merged} />;
}
Control.displayName = 'FieldControl';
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
