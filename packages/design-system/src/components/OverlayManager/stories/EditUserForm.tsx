import { type ChangeEvent, type FC, useState } from 'react';
import { Button } from '../../Button';
import { DrawerBody, DrawerFooter, DrawerFooterControls } from '../../Drawer';
import { Field, FieldLabel } from '../../Field';
import { Input } from '../../Input';
import type { OverlayProps } from '../types';
import { useOverlay } from '../useOverlay';
import { useOverlayGuard } from '../useOverlayGuard';
import { ConfirmDeleteOverlay, UnsavedChangesOverlay } from './overlays';

export interface EditUserFormProps extends OverlayProps<boolean> {
  userName: string;
}

/**
 * Story-only panel of the header-first edit drawer, which closes with `true` once saved: its body,
 * its footer, the form state and the unsaved-changes guard. Its frame renders the root and the
 * header.
 */
export const EditUserForm: FC<EditUserFormProps> = ({ userName, controller }) => {
  const confirmDelete = useOverlay(ConfirmDeleteOverlay);
  const unsavedChanges = useOverlay(UnsavedChangesOverlay);
  const [name, setName] = useState(userName);

  const isDirty = name !== userName;

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  };

  // Stands in for the app's save request.
  const handleSave = () => controller.close(true);

  // Keep editing dismisses the guard: the drawer stays open.
  const handleConfirmLeave = async () => {
    const choice = await unsavedChanges.open();
    if (choice === 'save') handleSave();
    return choice === 'leave';
  };

  // Guards Escape, an outside click and the frame's close X while the name is edited.
  useOverlayGuard({ block: isDirty, confirm: handleConfirmLeave });

  const handleDelete = async () => {
    if (await confirmDelete.open({ userName })) controller.close();
  };

  return (
    <>
      <DrawerBody>
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input value={name} onChange={handleNameChange} data-testid='edit-user-name' />
        </Field>
      </DrawerBody>
      <DrawerFooter>
        <DrawerFooterControls placement='left'>
          <Button
            variant='outline'
            color='destructive'
            onClick={handleDelete}
            data-testid='edit-user-delete'
          >
            Delete user
          </Button>
        </DrawerFooterControls>
        <Button disabled={!isDirty} onClick={handleSave} data-testid='edit-user-save'>
          Save changes
        </Button>
      </DrawerFooter>
    </>
  );
};

EditUserForm.displayName = 'EditUserForm';
