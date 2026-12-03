import { type ChangeEvent, type FC, useState } from 'react';
import { Button } from '../../Button';
import {
  DrawerBody,
  DrawerDescription,
  DrawerFooter,
  DrawerFooterControls,
  DrawerHeader,
  DrawerTitle,
} from '../../Drawer';
import { Field, FieldGroup, FieldLabel } from '../../Field';
import { Input } from '../../Input';
import type { OverlayProps } from '../types';
import { useOverlay } from '../useOverlay';
import { useOverlayGuard } from '../useOverlayGuard';
import { ConfirmDeleteOverlay, UnsavedChangesOverlay } from './overlays';

export interface WholeEditUserPanelProps extends OverlayProps<boolean> {
  userName: string;
  userEmail: string;
}

/**
 * Story-only panel of the whole-skeleton edit drawer, which closes with `true` once saved: the
 * header, the body, the footer and the unsaved-changes guard. Its frame renders the root and the
 * content.
 */
export const WholeEditUserPanel: FC<WholeEditUserPanelProps> = ({
  userName,
  userEmail,
  controller,
}) => {
  const confirmDelete = useOverlay(ConfirmDeleteOverlay);
  const unsavedChanges = useOverlay(UnsavedChangesOverlay);
  const [name, setName] = useState(userName);
  const [email, setEmail] = useState(userEmail);

  const isDirty = name !== userName || email !== userEmail;

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  };

  const handleEmailChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
  };

  // Stands in for the app's save request.
  const handleSave = () => controller.close(true);

  // Keep editing dismisses the guard: the drawer stays open.
  const handleConfirmLeave = async () => {
    const choice = await unsavedChanges.open();
    if (choice === 'save') handleSave();
    return choice === 'leave';
  };

  // The panel renders no root, so the hook guards the frame's: Escape, an outside click and the
  // close X ask while the form is edited.
  useOverlayGuard({ block: isDirty, confirm: handleConfirmLeave });

  const handleDelete = async () => {
    if (await confirmDelete.open({ userName })) controller.close();
  };

  return (
    <>
      <DrawerHeader>
        <DrawerTitle>Edit user</DrawerTitle>
        <DrawerDescription>{userName}</DrawerDescription>
      </DrawerHeader>
      <DrawerBody>
        <FieldGroup>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input value={name} onChange={handleNameChange} data-testid='whole-edit-user-name' />
          </Field>
          <Field>
            <FieldLabel>Email</FieldLabel>
            <Input
              type='email'
              value={email}
              onChange={handleEmailChange}
              data-testid='whole-edit-user-email'
            />
          </Field>
        </FieldGroup>
      </DrawerBody>
      <DrawerFooter>
        <DrawerFooterControls placement='left'>
          <Button
            variant='outline'
            color='destructive'
            onClick={handleDelete}
            data-testid='whole-edit-user-delete'
          >
            Delete user
          </Button>
        </DrawerFooterControls>
        <Button disabled={!isDirty} onClick={handleSave} data-testid='whole-edit-user-save'>
          Save changes
        </Button>
      </DrawerFooter>
    </>
  );
};

WholeEditUserPanel.displayName = 'WholeEditUserPanel';
