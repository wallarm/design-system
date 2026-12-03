import { type FC, useState } from 'react';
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
import { lazyOverlayBody } from '../lazyOverlayBody';
import type { OverlayProps } from '../types';
import { useOverlay } from '../useOverlay';
import { UnsavedChangesOverlay } from './overlays';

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
 * The form behind a slow network: its first load takes 1.5 s, like a heavy chunk. Below the
 * skeleton: the option's element is created when this module loads.
 */
const EditUserFormPart = lazyOverlayBody(
  async () => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    const { EditUserForm } = await import('./EditUserForm');
    return EditUserForm;
  },
  { fallback: <EditUserFormSkeleton /> },
);

interface SplitEditUserDrawerProps extends OverlayProps<boolean> {
  userName: string;
}

/**
 * Story-only light shell of the edit drawer, which closes with `true` once saved: the root with
 * its unsaved-changes guard and the save that the guard runs, the content and the header render at
 * once, and the form below the header loads behind its skeleton.
 */
export const SplitEditUserDrawer: FC<SplitEditUserDrawerProps> = ({ userName, controller }) => {
  const unsavedChanges = useOverlay(UnsavedChangesOverlay);
  const [isDirty, setIsDirty] = useState(false);
  const [guarding, setGuarding] = useState(false);

  // Stands in for the app's save request. In the shell, so the guard's Save changes runs the same
  // save as the form's.
  const handleSave = () => controller.close(true);

  // The guard lives in the shell, with the root's onOpenChange; the form reports its dirty flag.
  // Keep editing dismisses the guard: the drawer stays open.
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

  return (
    <Drawer {...controller.rootProps} onOpenChange={handleOpenChange} data-testid='edit-user'>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Edit user</DrawerTitle>
          <DrawerDescription>{userName}</DrawerDescription>
        </DrawerHeader>
        <EditUserFormPart
          userName={userName}
          controller={controller}
          onDirtyChange={setIsDirty}
          onSave={handleSave}
        />
      </DrawerContent>
    </Drawer>
  );
};

SplitEditUserDrawer.displayName = 'SplitEditUserDrawer';

/** Defined next to its shell, which it imports eagerly; its first open() or preload() also starts the form's load. */
export const SplitEditUserOverlay = defineOverlay(async () => {
  EditUserFormPart.preload();
  return SplitEditUserDrawer;
});
