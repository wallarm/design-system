import type { FC, InputEvent, Ref, TextareaHTMLAttributes } from 'react';
import type { VariantProps } from 'class-variance-authority';
import { useMergedRef, useNativeField } from '@wallarm-org/behaviors/react';
import { inputVariants } from '../../components/Input/classes';
import { textareaHeightVariants, textareaPaddingVariants } from '../../components/Textarea/classes';
import { useAutoResize } from '../../components/Textarea/useAutoResize';
import { SvgIcon } from '../../icons/SvgIcon';
import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { definedProps, useField, useFieldControl } from '../Field/FieldContext';

export type TextareaSize = NonNullable<VariantProps<typeof textareaPaddingVariants>['size']>;

// DS drops `className` and `children` too: the box's classes are fixed and the value is a prop.
export interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className' | 'children'>,
    TestableProps {
  size?: TextareaSize;
  /** The danger look and `aria-invalid`; defaults to the enclosing Field's `invalid` (R56). */
  invalid?: boolean;
  minRows?: number;
  maxRows?: number;
  ref?: Ref<HTMLTextAreaElement>;
}

/** DS Textarea on the lab Field: DS markup, `useAutoResize` and the field's control attrs. */
export const Textarea: FC<TextareaProps> = ({
  invalid: invalidProp,
  disabled,
  size = 'default',
  minRows,
  maxRows,
  ref,
  ...props
}) => {
  // Explicit props win; otherwise the enclosing Field's state applies (R56).
  const field = useField();
  const control = useFieldControl();
  const invalid = invalidProp ?? field?.invalid ?? false;
  const isDisabled = disabled ?? field?.disabled ?? false;

  const autoResize = maxRows != null;
  const effectiveMinRows = minRows ?? (autoResize ? 1 : undefined);

  const { ref: autoResizeRef, adjustHeight } = useAutoResize(
    autoResize,
    effectiveMinRows ?? 1,
    maxRows ?? 1,
    props.value,
  );
  const mergedRef = useMergedRef<HTMLTextAreaElement>(
    autoResizeRef,
    useMergedRef<HTMLTextAreaElement>(
      useNativeField(),
      useMergedRef<HTMLTextAreaElement>(control?.ref, ref),
    ),
  );

  const handleInput = (event: InputEvent<HTMLTextAreaElement>) => {
    adjustHeight();
    props.onInput?.(event);
  };

  return (
    <div className='relative' data-slot='textarea'>
      <textarea
        {...control?.attrs}
        {...definedProps(props)}
        ref={mergedRef}
        disabled={isDisabled}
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
          className='w-12 h-12 absolute bottom-0 right-0 text-icon-secondary pointer-events-none'
          viewBox='0 0 12 12'
        >
          <path d='M6 8L8 6M8 3L3 8' stroke='currentColor' strokeLinecap='round' />
        </SvgIcon>
      )}
    </div>
  );
};

Textarea.displayName = 'Textarea';
