import type { FC, HTMLAttributes, Ref } from 'react';
import { useInlineEdit } from '@wallarm-org/behaviors/react';
import {
  editableCellIcon,
  editableCellInput,
  editableCellValue,
  editableCellVariants,
} from '../../components/Table/EditableCell/classes';
import { Pencil } from '../../icons';
import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';

// The persistent root is a <div>, so consumer attrs (incl. data-analytics-*) and composed handlers
// are typed against it — the internal <input> is owned.
type NativeProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'>;

export interface EditableTextCellProps extends NativeProps, TestableProps {
  /** Current committed value. */
  value: string;
  /** Called with the new value on Enter / blur (only when it actually changed). */
  onCommit: (value: string) => void;
  ref?: Ref<HTMLDivElement>;
}

const ID = 'cell';

/**
 * DS `EditableTextCell` on the behaviors `createInlineEdit` (`useInlineEdit`): the behavior owns
 * the session (start keys, the input's keys, blur, focus return), the cell keeps the DS look.
 * Click, Enter, F2 or Space edits; typing a character edits starting with it. Enter or blur
 * commits, Escape reverts; after Enter or Escape focus goes back to the cell.
 */
export const EditableTextCell: FC<EditableTextCellProps> = ({
  value,
  onCommit,
  className,
  ref,
  'data-testid': testIdProp,
  'aria-label': ariaLabel,
  onClick,
  onKeyDown,
  ...rest
}) => {
  const testId = useTestId(undefined, testIdProp);
  const { editing, edit } = useInlineEdit({
    value: () => value,
    commit: (_id, next) => {
      onCommit(next);
      return true;
    },
    // DS: Tab moves focus natively and the blur commits.
    tab: 'native',
  });
  const isEditing = editing !== null;

  const bindInput = (el: HTMLInputElement | null) => (el ? edit.bindInput(el) : undefined);

  return (
    <div
      {...rest}
      ref={ref}
      data-slot='editable-text-cell'
      data-testid={testId}
      data-editing={isEditing || undefined}
      className={cn(editableCellVariants({ state: isEditing ? 'active' : 'idle' }), className)}
      role={isEditing ? undefined : 'button'}
      tabIndex={isEditing ? undefined : 0}
      aria-label={isEditing ? undefined : ariaLabel}
      // Compose with any consumer handler rather than replacing it.
      onClick={event => {
        onClick?.(event);
        if (!isEditing) edit.start(ID, { reason: 'imperative', event: event.nativeEvent });
      }}
      onKeyDown={event => {
        onKeyDown?.(event);
        if (isEditing || event.target !== event.currentTarget) return;
        // Space is the DS's; Enter, F2 and typing are the behavior's.
        if (event.key === ' ') {
          event.preventDefault();
          edit.start(ID, { reason: 'edit-key', event: event.nativeEvent });
        } else {
          edit.keydown(event.nativeEvent, ID);
        }
      }}
    >
      {isEditing ? (
        <input
          ref={bindInput}
          aria-label={ariaLabel}
          data-testid={testId ? `${testId}--input` : undefined}
          onBlur={event => edit.end('focus-out', event.nativeEvent)}
          onKeyDown={event => edit.inputKeydown(event.nativeEvent)}
          className={editableCellInput}
        />
      ) : (
        <>
          <span className={editableCellValue}>{value}</span>
          <Pencil
            className={cn(
              editableCellIcon,
              'opacity-0 transition-opacity group-hover/cell:opacity-100',
            )}
          />
        </>
      )}
    </div>
  );
};

EditableTextCell.displayName = 'EditableTextCell';
