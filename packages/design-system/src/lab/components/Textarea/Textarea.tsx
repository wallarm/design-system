import type { FC, InputEvent, Ref, TextareaHTMLAttributes } from 'react';

import { TextareaRoot, useMergedRef } from '@wallarm-org/behaviors/react';
import type { VariantProps } from 'class-variance-authority';

import { inputVariants } from '../../../components/Input/classes';
import {
  textareaHeightVariants,
  textareaPaddingVariants,
} from '../../../components/Textarea/classes';
import { useAutoResize } from '../../../components/Textarea/useAutoResize';
import { SvgIcon } from '../../../icons/SvgIcon';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { definedProps, useField, useFieldControl } from '../Field/FieldContext';

// The primitive's value is text; a native `<textarea>` takes a number too and shows it as text.
const text = (value: TextareaHTMLAttributes<HTMLTextAreaElement>['value']) =>
  value === undefined ? undefined : String(value);

// A boolean attr of the field's control; the field writes no other kind there.
const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);

export type TextareaSize = NonNullable<VariantProps<typeof textareaPaddingVariants>['size']>;

// DS drops `className` and `children` too: the box's classes are fixed and the value is a prop.
export interface TextareaProps
  extends
    Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className' | 'children'>,
    TestableProps {
  size?: TextareaSize;
  /** The danger look and `aria-invalid`; defaults to the enclosing Field's `invalid` (R56). */
  invalid?: boolean;
  minRows?: number;
  maxRows?: number;
  ref?: Ref<HTMLTextAreaElement>;
}

/**
 * DS Textarea on the behaviors `textarea` primitive and the lab Field: DS markup, `useAutoResize`
 * and the field's control attrs. The value stays native; the primitive adds the agent's
 * `setValue`/`clear`, a form reset back to `defaultValue` and data attributes no DS class reads.
 * The `<textarea>` is `data-slot="textarea-control"`: DS's `textarea` slot is the wrapper.
 */
export const Textarea: FC<TextareaProps> = ({
  invalid: invalidProp,
  disabled,
  size = 'default',
  minRows,
  maxRows,
  readOnly,
  required,
  value,
  defaultValue,
  // A `<textarea>` never fires `submit`; the primitive's `onSubmit` is its submit shortcut's.
  onSubmit: _submit,
  ref,
  ...props
}) => {
  // Explicit props win; otherwise the enclosing Field's state applies (R56).
  const field = useField();
  const control = useFieldControl();
  const invalid = invalidProp ?? field?.invalid ?? false;
  const isDisabled = disabled ?? field?.disabled ?? false;
  const attrs = control?.attrs;
  // The native states go to the primitive, which writes them with their data attributes.
  const isReadOnly = readOnly ?? flag(attrs?.readOnly);
  const isRequired = required ?? flag(attrs?.required);

  const autoResize = maxRows != null;
  const effectiveMinRows = minRows ?? (autoResize ? 1 : undefined);

  const { ref: autoResizeRef, adjustHeight } = useAutoResize(
    autoResize,
    effectiveMinRows ?? 1,
    maxRows ?? 1,
    value,
  );
  const mergedRef = useMergedRef<HTMLTextAreaElement>(
    autoResizeRef,
    useMergedRef<HTMLTextAreaElement>(control?.ref, ref),
  );

  const handleInput = (event: InputEvent<HTMLTextAreaElement>) => {
    adjustHeight();
    props.onInput?.(event);
  };

  return (
    <div className='relative' data-slot='textarea'>
      {/* DS's own `useAutoResize` keeps its row-based heights, so `autoResize` stays off. */}
      <TextareaRoot
        {...attrs}
        {...definedProps(props)}
        value={text(value)}
        defaultValue={text(defaultValue)}
        dataSlot='textarea-control'
        ref={mergedRef}
        disabled={isDisabled}
        readOnly={isReadOnly}
        required={isRequired}
        aria-invalid={invalid}
        aria-disabled={isDisabled}
        rows={effectiveMinRows}
        {...(autoResize && { onInput: handleInput })}
        className={cn(
          inputVariants({ error: invalid }),
          textareaPaddingVariants({ size }),
          '[scrollbar-width:thin]',
          !autoResize && textareaHeightVariants({ size }),
          autoResize && 'resize-none',
        )}
      />

      {!autoResize && (
        <SvgIcon
          className='pointer-events-none absolute right-0 bottom-0 h-12 w-12 text-icon-secondary'
          viewBox='0 0 12 12'
        >
          <path d='M6 8L8 6M8 3L3 8' stroke='currentColor' strokeLinecap='round' />
        </SvgIcon>
      )}
    </div>
  );
};

Textarea.displayName = 'Textarea';
