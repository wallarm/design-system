import type { FC } from 'react';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '../../Drawer';
import { Skeleton } from '../../Skeleton';
import { defineOverlay } from '../defineOverlay';
import type { OverlayFrameProps } from '../types';
// A type only: the form's code stays out of this module, which ships with the opener.
import type { EditUserFormProps } from './EditUserForm';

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
 * Story-only header-first frame of the edit drawer: the root, the content and the header render at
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
