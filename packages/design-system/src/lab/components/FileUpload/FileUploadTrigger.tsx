import type { FC } from 'react';

import { FileInputTrigger, useMergedRef } from '@wallarm-org/behaviors/react';

import { Button, type ButtonProps } from '../../../components/Button';
import { Share } from '../../../icons';
import { useTestId } from '../../../utils/testId';
import { useRequiredFileUploadRootContext } from './FileUploadContext';

/** DS Button's props without its `as`: `asChild` is the one polymorphism prop (R223). */
export type FileUploadTriggerProps = Omit<ButtonProps, 'as'>;

/**
 * "Select file" button — the compact picker for when space is tight. Takes every
 * `Button` prop (defaults: primary / brand / large). Hidden (read-only) and blocked like the Area.
 *
 * `asChild`: no Button is rendered. The single child element (e.g. `<Avatar asChild>` around a
 * `<button type='button'>`) becomes the trigger and receives `data-slot`, `data-testid`,
 * `aria-describedby`, `disabled` and the kernel trigger props. Button-only props (`variant`,
 * `color`, `size`, `loading`, `fullWidth`) are ignored; DS Button's `as` is not a prop (R223). Pass `disabled` / `aria-describedby` here, not on the child — a child value wins the merge.
 */
export const FileUploadTrigger: FC<FileUploadTriggerProps> = ({
  children,
  disabled,
  asChild = false,
  'data-testid': testIdProp,
  'aria-describedby': describedByProp,
  ...props
}) => {
  const ctx = useRequiredFileUploadRootContext('FileUploadTrigger');
  const testId = useTestId('trigger', testIdProp);
  // A callback of `HTMLElement` (Button's ref type), so it fits the button trigger.
  const asChildRef = useMergedRef<HTMLElement>(props.ref, undefined);

  if (ctx.pickerHidden) return null;

  // A consumer hint is kept; the error link is added to it, never replaced.
  const describedBy =
    [describedByProp, ctx.rejections.length ? ctx.errorId : undefined].filter(Boolean).join(' ') ||
    undefined;

  const shared = {
    'aria-describedby': describedBy,
    'data-testid': testId,
    disabled: disabled || ctx.pickerBlocked,
  };

  if (asChild) {
    // Button-only props must not reach the DOM.
    const {
      variant: _variant,
      color: _color,
      size: _size,
      loading: _loading,
      fullWidth: _fullWidth,
      ref: _ref,
      value,
      ...rest
    } = props;
    return (
      <FileInputTrigger
        {...rest}
        {...shared}
        // A DOM `value` attribute is a string.
        value={value?.toString()}
        ref={asChildRef}
        asChild
      >
        {children}
      </FileInputTrigger>
    );
  }

  return (
    <FileInputTrigger asChild {...shared}>
      <Button variant='primary' color='brand' size='large' {...props} disabled={shared.disabled}>
        {children ?? (
          <>
            <Share />
            Select file
          </>
        )}
      </Button>
    </FileInputTrigger>
  );
};

FileUploadTrigger.displayName = 'FileUploadTrigger';
