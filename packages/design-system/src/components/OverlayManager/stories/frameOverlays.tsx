import type { FC } from 'react';
import { Dialog, DialogContent, DialogSkeleton } from '../../Dialog';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerSkeleton,
  DrawerTitle,
} from '../../Drawer';
import { Skeleton } from '../../Skeleton';
import { defineOverlay } from '../defineOverlay';
import type { OverlayFrameProps } from '../types';
// Types only: the panels' code stays out of this module, which ships with the opener.
import type { EditUserFormProps } from './EditUserForm';
import type { WholeEditUserPanelProps } from './WholeEditUserPanel';
import type { WholeInviteUserPanelProps } from './WholeInviteUserPanel';

/** The overlay's one root: the panel, or the skeleton while its code loads, fills the content. */
const WholeEditUserFrame: FC<OverlayFrameProps<WholeEditUserPanelProps>> = ({
  controller,
  children,
}) => (
  <Drawer {...controller.rootProps} data-testid='whole-edit-user'>
    <DrawerContent>{children}</DrawerContent>
  </Drawer>
);

WholeEditUserFrame.displayName = 'WholeEditUserFrame';

/**
 * The panel's header as text, two field rows, and its footer: Delete user left, Save changes
 * right.
 */
const WholeEditUserSkeleton: FC<WholeEditUserPanelProps> = ({ userName }) => (
  <DrawerSkeleton
    title='Edit user'
    description={userName}
    footer={
      <>
        <Skeleton width='108px' height='36px' rounded={8} className='mr-auto' />
        <Skeleton width='122px' height='36px' rounded={8} />
      </>
    }
  />
);

WholeEditUserSkeleton.displayName = 'WholeEditUserSkeleton';

/** The edit drawer behind a slow network: its first load takes 1.5 s, like a heavy chunk. */
export const WholeEditUserOverlay = defineOverlay(
  async () => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    const { WholeEditUserPanel } = await import('./WholeEditUserPanel');
    return WholeEditUserPanel;
  },
  { frame: WholeEditUserFrame, skeleton: WholeEditUserSkeleton },
);

/** The overlay's one root: the panel, or the skeleton while its code loads, fills the content. */
const WholeInviteUserFrame: FC<OverlayFrameProps<WholeInviteUserPanelProps>> = ({
  controller,
  children,
}) => (
  <Dialog {...controller.rootProps} data-testid='whole-invite-user'>
    <DialogContent>{children}</DialogContent>
  </Dialog>
);

WholeInviteUserFrame.displayName = 'WholeInviteUserFrame';

/** The default two field rows stand for Email and Name; the footer mirrors Cancel and Invite. */
const WholeInviteUserSkeleton: FC<WholeInviteUserPanelProps> = ({ teamName }) => (
  <DialogSkeleton
    title='Invite user'
    description={teamName}
    footer={
      <>
        <Skeleton width='80px' height='36px' rounded={8} />
        <Skeleton width='68px' height='36px' rounded={8} />
      </>
    }
  />
);

WholeInviteUserSkeleton.displayName = 'WholeInviteUserSkeleton';

/** The invite dialog behind a slow network: its first load takes 1.5 s, like a heavy chunk. */
export const WholeInviteUserOverlay = defineOverlay(
  async () => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    const { WholeInviteUserPanel } = await import('./WholeInviteUserPanel');
    return WholeInviteUserPanel;
  },
  { frame: WholeInviteUserFrame, skeleton: WholeInviteUserSkeleton },
);

/** Shaped like the form, footer included, so nothing moves when the form arrives. */
const EditUserFormSkeleton: FC = () => (
  <>
    <DrawerBody>
      <div className='flex flex-col gap-4'>
        <Skeleton width='40px' height='19px' rounded={4} />
        <Skeleton width='100%' height='36px' rounded={8} />
      </div>
    </DrawerBody>
    <DrawerFooter>
      <Skeleton width='108px' height='36px' rounded={8} className='mr-auto' />
      <Skeleton width='122px' height='36px' rounded={8} />
    </DrawerFooter>
  </>
);

EditUserFormSkeleton.displayName = 'EditUserFormSkeleton';

/**
 * The header-first frame of the edit drawer: the root, the content and the header render at
 * once, and the form below the header loads in `children`, behind its skeleton.
 */
const SplitEditUserFrame: FC<OverlayFrameProps<EditUserFormProps>> = ({
  userName,
  controller,
  children,
}) => (
  <Drawer {...controller.rootProps} data-testid='edit-user'>
    <DrawerContent>
      <DrawerHeader>
        <DrawerTitle>Edit user</DrawerTitle>
        <DrawerDescription>{userName}</DrawerDescription>
      </DrawerHeader>
      {children}
    </DrawerContent>
  </Drawer>
);

SplitEditUserFrame.displayName = 'SplitEditUserFrame';

/** The form behind a slow network: its first load takes 1.5 s, like a heavy chunk. */
export const SplitEditUserOverlay = defineOverlay(
  async () => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    const { EditUserForm } = await import('./EditUserForm');
    return EditUserForm;
  },
  { frame: SplitEditUserFrame, skeleton: EditUserFormSkeleton },
);
