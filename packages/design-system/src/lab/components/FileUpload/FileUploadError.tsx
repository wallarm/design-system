import type { ComponentPropsWithoutRef, FC, ReactNode, Ref } from 'react';

import { fileUploadErrorClassNames } from '../../../components/FileUpload/classes';
import { Text } from '../../../components/Text';
import { OctagonAlert } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import type { FileUploadRejection, FileUploadRejectionReason } from './FileUpload';
import { useRequiredFileUploadRootContext } from './FileUploadContext';
import { formatRejection } from './lib/formatRejection';

export interface FileUploadErrorProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children'>, TestableProps {
  /** Override a message: called once per (file, reason) pair. */
  children?: (rejection: FileUploadRejection, reason: FileUploadRejectionReason) => ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Inline rejection message — names the file and the rule it broke ("policy.txt — Not a
 * .wasm file"). Renders nothing until a pick, drop or replace is rejected; clears on the
 * next accepted file or on delete. Styled like `FieldError`; use `FieldError` itself for
 * form-level errors (e.g. "required"). Test id slot: `{base}--rejections`.
 */
export const FileUploadError: FC<FileUploadErrorProps> = ({
  children,
  className,
  ref,
  'data-testid': testIdProp,
  ...props
}) => {
  const ctx = useRequiredFileUploadRootContext('FileUploadError');
  // `rejections`, not `error`: under an inherited Field cascade `{field}--error` is FieldError's.
  const testId = useTestId('rejections', testIdProp);

  if (ctx.rejections.length === 0) return null;

  return (
    <div
      {...props}
      ref={ref}
      // Internal id: the pickers point `aria-describedby` at it.
      id={ctx.errorId}
      role='alert'
      data-slot='file-upload-error'
      data-testid={testId}
      className={cn(
        fileUploadErrorClassNames,
        'transition-opacity duration-fade motion-reduce:transition-none starting:opacity-0',
        className,
      )}
    >
      {ctx.rejections.flatMap((rejection, i) =>
        rejection.reasons.map(reason => (
          <div key={`${i}-${reason}`} className='flex gap-4'>
            <OctagonAlert size='md' className='my-2 shrink-0 self-start' />
            <Text size='sm' color='danger'>
              {children
                ? children(rejection, reason)
                : formatRejection(rejection.file.name, reason, ctx.limits, rejection.file.size)}
            </Text>
          </div>
        )),
      )}
    </div>
  );
};

FileUploadError.displayName = 'FileUploadError';
