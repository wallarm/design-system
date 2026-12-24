import { type ComponentPropsWithoutRef, type FC, type ReactNode, type Ref, useId } from 'react';

import { FileInputDropzone } from '@wallarm-org/behaviors/react';

import { fileUploadDropzoneVariants } from '../../../components/FileUpload/classes';
import { Share } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useField } from '../Field/FieldContext';
import { useRequiredFileUploadRootContext } from './FileUploadContext';

export interface FileUploadDropzoneProps extends ComponentPropsWithoutRef<'div'>, TestableProps {
  /** Replaces the default upload icon. */
  icon?: ReactNode;
  /** Replaces the default text ("Drag and drop files or click to select"). */
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_TEXT = 'Drag and drop files or click to select';

/**
 * Dashed drop Area — drop files on it, or click / Enter / Space to open the picker.
 * Stays visible once a file is chosen; hidden only when read-only; inert while disabled,
 * while a row is uploading, and at `maxFiles`.
 */
export const FileUploadDropzone: FC<FileUploadDropzoneProps> = ({
  icon,
  children,
  className,
  ref,
  'data-testid': testIdProp,
  'aria-describedby': describedByProp,
  ...props
}) => {
  const ctx = useRequiredFileUploadRootContext('FileUploadDropzone');
  const field = useField();
  const testId = useTestId('dropzone', testIdProp);
  const textId = useId();

  if (ctx.pickerHidden) return null;

  const blocked = ctx.pickerBlocked;
  const hasRejections = ctx.rejections.length > 0;
  // Name the zone by the Field label + the visible text — unless the consumer names it
  // (`aria-label` / `aria-labelledby`). The label id only while a FieldLabel is mounted (R59).
  const ownName = props['aria-label'] !== undefined || props['aria-labelledby'] !== undefined;
  const labelledBy = ownName
    ? undefined
    : [field?.ariaLabelledby, textId].filter(Boolean).join(' ');
  // A consumer hint is kept; the error link is added to it, never replaced.
  const describedBy =
    [describedByProp, hasRejections ? ctx.errorId : undefined].filter(Boolean).join(' ') ||
    undefined;

  return (
    <FileInputDropzone
      // Ark's translation, kept for the oracle DOM; the labelledby above names the zone.
      aria-label='dropzone'
      aria-labelledby={labelledBy}
      {...props}
      aria-describedby={describedBy}
      ref={ref}
      // No Tab stop and no picker while blocked; the kernel keeps the button role.
      disableClick={blocked}
      aria-disabled={blocked || undefined}
      data-disabled={blocked ? '' : undefined}
      data-invalid={ctx.invalid || hasRejections ? '' : undefined}
      data-testid={testId}
      className={cn(fileUploadDropzoneVariants(), className)}
    >
      {icon ?? <Share size='md' />}
      <span id={textId}>{children ?? DEFAULT_TEXT}</span>
    </FileInputDropzone>
  );
};

FileUploadDropzone.displayName = 'FileUploadDropzone';
