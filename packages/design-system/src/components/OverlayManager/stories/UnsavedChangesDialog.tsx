import type { FC } from 'react';
import { Button } from '../../Button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../Dialog';
import type { OverlayProps } from '../types';

/**
 * Story-only overlay: closes with `'leave'` or `'save'`; Keep editing, Escape and an outside click
 * dismiss.
 */
export const UnsavedChangesDialog: FC<OverlayProps<'leave' | 'save'>> = ({ controller }) => {
  const handleLeave = () => controller.close('leave');
  const handleSave = () => controller.close('save');

  return (
    <Dialog {...controller.rootProps} data-testid='unsaved-changes'>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Unsaved changes</DialogTitle>
          <DialogDescription>
            You have unsaved changes. Leaving will lose them unless you save.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant='ghost' color='neutral' data-testid='unsaved-changes-keep'>
              Keep editing
            </Button>
          </DialogClose>
          <Button
            variant='ghost'
            color='neutral'
            onClick={handleLeave}
            data-testid='unsaved-changes-leave'
          >
            Leave without saving
          </Button>
          <Button onClick={handleSave} data-testid='unsaved-changes-save'>
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

UnsavedChangesDialog.displayName = 'UnsavedChangesDialog';
