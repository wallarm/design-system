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
import { ConfirmDeleteOverlay, UnsavedChangesOverlay } from './overlays';

interface EditUserDrawerProps extends OverlayProps<string> {
  userName: string;
}

/**
 * Story-only overlay that closes with the saved name. It opens two more from inside: the delete
 * confirm, and a guard that stands between a dirty form and `onOpenChange(false)`. Both stack above
 * it in the same provider.
 */
export const EditUserDrawer: FC<EditUserDrawerProps> = ({ userName, controller }) => {
  const confirmDelete = useOverlay(ConfirmDeleteOverlay);
  const unsavedChanges = useOverlay(UnsavedChangesOverlay);
  const [name, setName] = useState(userName);
  const [guarding, setGuarding] = useState(false);

  const isDirty = name !== userName;

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  };

  const handleSave = () => controller.close(name);

  // One handler covers Escape, an outside click and the close X. `guarding` keeps a fast second
  // Escape from opening the guard twice. Keep editing dismisses the guard: the drawer stays open.
  const handleOpenChange = async (open: boolean) => {
    if (open || !isDirty) {
      controller.rootProps.onOpenChange(open);
      return;
    }
    if (guarding) return;
    setGuarding(true);
    const choice = await unsavedChanges.open();
    setGuarding(false);
    if (choice === 'save') handleSave();
    if (choice === 'leave') controller.close();
  };

  const handleDelete = async () => {
    if (await confirmDelete.open({ userName })) controller.close();
  };

  return (
    <Drawer {...controller.rootProps} onOpenChange={handleOpenChange} data-testid='edit-user'>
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
          <Button disabled={!isDirty} onClick={handleSave} data-testid='edit-user-save'>
            Save changes
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

EditUserDrawer.displayName = 'EditUserDrawer';
