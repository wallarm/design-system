import { createContext, type Ref, type RefCallback, useContext, useLayoutEffect } from 'react';
import { type Attrs, fieldControlAttrs } from '@wallarm-org/behaviors';
import { useFieldSetState, useFieldState, useMergedRef } from '@wallarm-org/behaviors/react';

/** Ark's `useFieldContext()` shape, so a ported DS reader maps 1:1. */
export interface FieldContextValue {
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
  required: boolean;
  ids: { root: string; control: string; label: string; helperText: string; errorText: string };
  /** The description id while a `FieldDescription` is mounted (Ark: helper text only). */
  ariaDescribedby?: string;
  /** The label id while a `FieldLabel` is mounted; Ark has none, and its `ids.label` can dangle. */
  ariaLabelledby?: string;
}

/** The enclosing Field's state and ids; `undefined` outside a Field (and in a fieldset-mode one). */
export const useField = (): FieldContextValue | undefined =>
  useFieldState(
    (state, _api, id): FieldContextValue => ({
      disabled: state.disabled,
      invalid: state.invalid,
      readOnly: state.readOnly,
      required: state.required,
      ids: {
        root: id('root'),
        control: id('control'),
        label: id('label'),
        helperText: id('description'),
        errorText: id('error'),
      },
      ariaDescribedby: state.described ? id('description') : undefined,
      ariaLabelledby: state.labelled ? id('label') : undefined,
    }),
  );

/** `null` fences a control from the enclosing Field: it takes no control id or description (R64). */
export const FieldControlScope = createContext<null | undefined>(undefined);

export interface FieldControl {
  /** Ark `getControlProps`; the control spreads it under its own props (R56). */
  attrs: Attrs;
  /** Registers the control part, so the Field writes nothing to the DOM and its label follows the id. */
  ref: RefCallback<HTMLElement>;
}

/** What a lab control renders inside a Field; `undefined` outside one or under `FieldControlScope value={null}`. */
export const useFieldControl = (): FieldControl | undefined => {
  const fenced = useContext(FieldControlScope) === null;
  const control = useFieldState(
    (state, api, id): FieldControl => ({
      // This render's ids: `api.id` reads the committed ones, a render behind a consumer part id.
      attrs: fieldControlAttrs(state, id),
      // The api's own function: stable, so React never re-runs it (a new one would re-adopt).
      ref: api.adopt,
    }),
  );
  return fenced ? undefined : control;
};

export interface FieldSetContextValue {
  disabled: boolean;
  invalid: boolean;
  ids: { legend: string; helperText: string; errorText: string };
  /** The legend id while a `FieldLegend` is mounted; Ark always names it, and it dangles (R59). */
  ariaLabelledby?: string;
}

/** Set by a fieldset-mode Field (one holding a CheckboxGroup); the legend flag comes from the kernel. */
export const FieldSetContext = createContext<
  (Omit<FieldSetContextValue, 'ariaLabelledby'> & { setPartId: SetPartId }) | undefined
>(undefined);

export type FieldPartSlot = 'label' | 'description' | 'error' | 'legend';
/** Sets (or, with `undefined`, clears) the id a Field gives one of its parts. */
export type SetPartId = (slot: FieldPartSlot, id: string | undefined) => void;

/** Set by a div-mode Field. */
export const FieldPartIds = createContext<SetPartId | undefined>(undefined);

/**
 * A consumer `id` on a part becomes the Field's id for that slot, so every reference to the part
 * (`for`, `aria-labelledby`, `aria-describedby`, `aria-errormessage`) names it. The kernel part
 * never takes the id itself (it throws in DEV: the references would dangle). Before paint, from
 * the second render on: the first render has the generated id.
 */
export const useConsumerPartId = (
  set: SetPartId | undefined,
  slot: FieldPartSlot,
  id: string | undefined,
) => {
  useLayoutEffect(() => {
    if (!set || id === undefined) return;
    set(slot, id);
    return () => set(slot, undefined);
  }, [set, slot, id]);
};

/** The enclosing fieldset-mode Field; `undefined` outside one. */
export const useFieldSet = (): FieldSetContextValue | undefined => {
  const set = useContext(FieldSetContext);
  const legended = useFieldSetState(state => state.legended) ?? false;
  if (!set) return undefined;
  const { setPartId: _, ...value } = set;
  return { ...value, ariaLabelledby: legended ? set.ids.legend : undefined };
};

/**
 * What a checkbox or switch hidden input takes from `useFieldControl()`: the control id and the
 * references (Ark: id and describedby). Its state goes to the primitive, which draws the parts.
 */
export const fieldInputAttrs = (control: FieldControl | undefined) => ({
  id: controlAttr(control, 'id'),
  'aria-describedby': controlAttr(control, 'aria-describedby'),
  'aria-errormessage': controlAttr(control, 'aria-errormessage'),
});

/** One of the control's id references (`id`, `aria-describedby`, `aria-errormessage`), if set. */
export const controlAttr = (
  control: FieldControl | undefined,
  name: 'id' | 'aria-describedby' | 'aria-errormessage',
): string | undefined => {
  const value = control?.attrs[name];
  return typeof value === 'string' ? value : undefined;
};

export interface FieldGroupProps {
  id?: string;
  'aria-labelledby'?: string;
  disabled?: boolean;
  invalid?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A CheckboxGroup's or RadioGroup's own props over its Field's, key by key (R56). A fieldset-mode
 * Field gives `disabled` and `invalid` (R58). In a `div` Field the group takes nothing but stands
 * as the control part, so the Field writes nothing to it or its first input: it gets the control
 * id (the label's `for`) and is named by the `FieldLabel` while one is mounted.
 */
export const useFieldGroup = (own: FieldGroupProps) => {
  const fieldset = useFieldSet();
  const field = useField();
  const control = useFieldControl();
  const ref = useMergedRef<HTMLDivElement>(control?.ref, own.ref);
  return {
    fieldset,
    props: {
      id: own.id ?? controlAttr(control, 'id'),
      'aria-labelledby': own['aria-labelledby'] ?? (control && field?.ariaLabelledby),
      disabled: own.disabled ?? fieldset?.disabled,
      invalid: own.invalid ?? fieldset?.invalid,
      ref,
    },
  };
};

/**
 * A control's own props without the `undefined` ones, to spread over the field's attrs: Ark spreads
 * `{...field, ...props}`, so `id={undefined}` erases the field's id; here it never does (R56).
 */
export const definedProps = <P extends object>(props: P): Partial<P> => {
  const defined: Partial<P> = { ...props };
  for (const key of Object.keys(defined)) {
    const value: unknown = Reflect.get(defined, key);
    if (value === undefined) Reflect.deleteProperty(defined, key);
  }
  return defined;
};
