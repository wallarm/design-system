import { type ChangeEvent, type FC, useState } from 'react';
import { Button } from '../../Button';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerFooterControls,
  DrawerHeader,
  DrawerTitle,
} from '../../Drawer';
import { Field, FieldLabel } from '../../Field';
import { Input } from '../../Input';
import type { OverlayProps } from '../types';
import { useOverlay } from '../useOverlay';
import { useOverlayGuard } from '../useOverlayGuard';
import { ConfirmDeleteOverlay, UnsavedChangesOverlay } from './overlays';

interface EditUserDrawerProps extends OverlayProps<string> {
  userName: string;
}

/**
 * Story-only overlay that closes with the saved name. It opens two more from inside: the delete
 * confirm, and the unsaved-changes guard that `useOverlayGuard` runs before a dirty form closes.
 * Both stack above it in the same provider.
 */
export const EditUserDrawer: FC<EditUserDrawerProps> = ({ userName, controller }) => {
  const confirmDelete = useOverlay(ConfirmDeleteOverlay);
  const unsavedChanges = useOverlay(UnsavedChangesOverlay);
  const [name, setName] = useState(userName);
  const [saving, setSaving] = useState(false);

  const isDirty = name !== userName;

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  };

  // Stands in for the app's save request: it takes 800 ms, then closes with the saved name.
  const handleSave = async () => {
    setSaving(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    controller.close(name);
  };

  // Keep editing dismisses the guard: the drawer stays open. Save changes runs the save, which
  // closes the drawer itself.
  const handleConfirmLeave = async () => {
    const choice = await unsavedChanges.open();
    if (choice === 'save') await handleSave();
    return choice === 'leave';
  };

  // Escape, an outside click and the close X ask while the form is dirty, and do nothing while the
  // save runs. The hook runs one confirm at a time, so a second Escape is ignored until it ends.
  useOverlayGuard({ block: isDirty || saving, confirm: saving ? undefined : handleConfirmLeave });

  const handleDelete = async () => {
    if (await confirmDelete.open({ userName })) controller.close();
  };

  return (
    <Drawer {...controller.rootProps} data-testid='edit-user'>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Edit user</DrawerTitle>
        </DrawerHeader>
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
          <Button
            disabled={!isDirty}
            loading={saving}
            onClick={handleSave}
            data-testid='edit-user-save'
          >
            Save changes
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

EditUserDrawer.displayName = 'EditUserDrawer';
