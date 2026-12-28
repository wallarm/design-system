import { type ChangeEvent, type FC, type MouseEvent, useRef } from 'react';

import { Button, type ButtonProps } from '../../../components/Button';
import { isSameFile } from '../../../components/FileUpload/lib/setInputFiles';
import { RefreshCcw } from '../../../icons';
import { useTestId } from '../../../utils/testId';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { useFileUploadRootContext } from './FileUploadContext';
import { useRequiredFileUploadItemContext } from './FileUploadItemContext';
import { checkFile } from './lib/checkFile';

/** DS Button's props without its `as`: `asChild` is the one polymorphism prop (R223). */
export type FileUploadItemReplaceTriggerProps = Omit<ButtonProps, 'as'>;

/**
 * Refresh — swap this file for another. Single mode reopens the picker (the new file
 * replaces the old). Multiple mode replaces just this row, in place; an invalid
 * replacement — or a copy of another listed file ("Already added") — keeps the original
 * and shows the rejection. An edited file with the same name, size and type is taken.
 *
 * Needs a `FileUpload` and renders nothing without one (a standalone stored-file row).
 * In multiple mode it also renders nothing on a stored `{ name }` row, which is not in the
 * accepted list and so has nothing to swap. Hidden while read-only or while the row is loading.
 */
export const FileUploadItemReplaceTrigger: FC<FileUploadItemReplaceTriggerProps> = ({
  children,
  onClick,
  disabled,
  'aria-label': ariaLabel,
  'data-testid': testIdProp,
  ...props
}) => {
  const root = useFileUploadRootContext();
  const item = useRequiredFileUploadItemContext('FileUploadItemReplaceTrigger');
  const inputRef = useRef<HTMLInputElement>(null);
  const testId = useTestId('item-replace-trigger', testIdProp);
  const inputTestId = useTestId('item-replace-input');

  if (!root || root.readOnly || item.loading) return null;
  const current = item.file;
  if (!root.single && !(current instanceof File)) return null;
  const isDisabled = Boolean(disabled || root.disabled);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (root.single) root.api.open();
    else inputRef.current?.click();
  };

  // Multiple mode: validate first — the file input's rules run on pick and drop only, so
  // Replace checks the one file and keeps the original if the replacement fails.
  const handleReplace = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!picked || !(current instanceof File)) return;
    // The very same file again: nothing to swap.
    if (isSameFile(picked, current) && picked.lastModified === current.lastModified) return;
    const reasons = checkFile(picked, {
      acceptList: root.limits.acceptList,
      maxFileSize: root.limits.maxFileSize,
      minFileSize: root.limits.minFileSize,
      validate: root.validate,
    });
    // Two equal files in the list: Zag would drop one of them, the DS says "Already added".
    if (root.files.some(file => file !== current && isSameFile(file, picked))) {
      reasons.push('file-exists');
    }
    if (reasons.length) {
      root.reportRejections([{ file: picked, reasons }], event.nativeEvent);
      return;
    }
    root.commitFiles(root.files.map(file => (file === current ? picked : file)));
  };

  return (
    <>
      <Tooltip positioning={{ placement: 'top' }} disabled={isDisabled}>
        <TooltipTrigger asChild data-testid={testId}>
          <Button
            variant='ghost'
            color='neutral'
            size='small'
            aria-label={ariaLabel ?? `Replace ${item.file.name}`}
            {...props}
            data-slot='file-upload-item-replace-trigger'
            data-testid={testId}
            disabled={isDisabled}
            onClick={handleClick}
          >
            {children ?? <RefreshCcw />}
          </Button>
        </TooltipTrigger>
        <TooltipContent data-testid={testId ? `${testId}--tooltip` : undefined}>
          Replace
        </TooltipContent>
      </Tooltip>
      {root.single ? null : (
        <input
          ref={inputRef}
          type='file'
          accept={root.accept}
          hidden
          tabIndex={-1}
          aria-hidden
          data-slot='file-upload-item-replace-input'
          data-testid={inputTestId}
          onChange={handleReplace}
        />
      )}
    </>
  );
};

FileUploadItemReplaceTrigger.displayName = 'FileUploadItemReplaceTrigger';
