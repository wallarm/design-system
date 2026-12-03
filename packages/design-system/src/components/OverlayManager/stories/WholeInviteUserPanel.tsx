import type { FC } from 'react';
import { Button } from '../../Button';
import {
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../Dialog';
import { Field, FieldGroup, FieldLabel } from '../../Field';
import { Input } from '../../Input';
import type { OverlayProps } from '../types';

export interface WholeInviteUserPanelProps extends OverlayProps<boolean> {
  teamName: string;
}

/**
 * Story-only panel of the whole-skeleton invite dialog, which closes with `true` once the invite
 * is sent: the header, a form body and the footer. Its frame renders the root and the content.
 */
export const WholeInviteUserPanel: FC<WholeInviteUserPanelProps> = ({ teamName, controller }) => {
  // Stands in for the app's invite request.
  const handleInvite = () => controller.close(true);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Invite user</DialogTitle>
        <DialogDescription>{teamName}</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <FieldGroup>
          <Field>
            <FieldLabel>Email</FieldLabel>
            <Input type='email' data-testid='whole-invite-user-email' />
          </Field>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input data-testid='whole-invite-user-name' />
          </Field>
        </FieldGroup>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant='ghost' color='neutral' data-testid='whole-invite-user-cancel'>
            Cancel
          </Button>
        </DialogClose>
        <Button onClick={handleInvite} data-testid='whole-invite-user-submit'>
          Invite
        </Button>
      </DialogFooter>
    </>
  );
};

WholeInviteUserPanel.displayName = 'WholeInviteUserPanel';
