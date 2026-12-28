import type { FC, ReactNode, Ref } from 'react';

import { Loader } from '../../../components/Loader';
import { Check, Pencil } from '../../../icons';
import { useTestId } from '../../../utils/testId';
import { useInlineEdit } from './InlineEditContext';

export interface InlineEditPreviewIconProps {
  ref?: Ref<HTMLSpanElement>;
  /** Idle-state icon shown on hover/focus while the value is editable. Defaults to a pencil. */
  children?: ReactNode;
}

/**
 * Trailing icon area of `InlineEditPreview`: while a commit is in flight it
 * shows a spinner, right after a successful commit a success check, and
 * otherwise the idle icon (only while the field is actually editable).
 */
export const InlineEditPreviewIcon: FC<InlineEditPreviewIconProps> = ({ ref, children }) => {
  const testId = useTestId('preview-icon');
  const { status, disabled, readOnly, activationMode } = useInlineEdit();

  const isLoading = status === 'loading';
  // Mirrors InlineEditPreview's own `activatable` computation — duplicated
  // intentionally (one boolean expression) to avoid a circular import
  // between the root and this part.
  const activatable = !disabled && !readOnly && !isLoading && activationMode !== 'none';

  if (isLoading) {
    return (
      <span
        ref={ref}
        data-testid={testId}
        data-slot='inline-edit-preview-icon'
        className='inline-flex items-center'
      >
        <Loader type='circle' size='md' />
      </span>
    );
  }
  if (status === 'saved') {
    return (
      <span
        ref={ref}
        data-testid={testId}
        data-slot='inline-edit-preview-icon'
        className='inline-flex items-center'
      >
        <Check
          size='md'
          className='text-icon-success transition-opacity duration-fade motion-reduce:transition-none starting:opacity-0'
        />
      </span>
    );
  }
  if (!activatable) return null;

  return (
    <span
      ref={ref}
      data-testid={testId}
      data-slot='inline-edit-preview-icon'
      className='inline-flex items-center text-icon-secondary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100'
    >
      {children ?? <Pencil size='md' />}
    </span>
  );
};

InlineEditPreviewIcon.displayName = 'InlineEditPreviewIcon';
