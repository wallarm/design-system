import type { MouseEvent, ReactNode } from 'react';
import { useRef } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import * as DSDialog from '../../../components/Dialog';
import { HStack, VStack } from '../../../components/Stack';
import * as DSToast from '../../../components/Toast';
import {
  Activity,
  CircleCheck,
  Info,
  LoaderCircle,
  OctagonAlert,
  TriangleAlert,
} from '../../../icons';
import * as DS from '../../../index';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../Dialog';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '../Drawer';
import { ToastActions, Toaster, type ToastType, useToast } from './index';

const DESCRIPTION = [
  'The lab Toast (behaviors `toastRegion` over the realm toast store) above, the DS `Toast` story below. Each lab story mounts the lab `Toaster` once; the DS half fires into the preview’s `SingletonToaster`. Probe them in separate loads.',
  'Look and behavior are meant to be the same: the bottom-centred stack of three, hover or focus expands and pauses with the time kept, Alt+T focuses the region, the X and Escape close, a `description` forces `extended`.',
  'What differs: `update(id, options)` and `dismiss(id)`, a smaller `toaster` (create, update, dismiss, isVisible), the region named “Notifications” with `aria-keyshortcuts`, real title and description ids, a hidden page pauses, Escape respects `closable`, toasts past three wait with timers stopped, the progress bar restarts with the timer, and a second `Toaster` renders nothing.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Toast',
  component: Toaster,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Toaster>;

export default meta;

type Story = StoryFn<typeof meta>;

const label = 'text-xs text-text-secondary mb-8';
const STATIC_DURATION = Number.MAX_SAFE_INTEGER;
const onToastAction = fn().mockName('onToastAction');

// `data-static` on a button fires the toast with the timer stopped.
const durationOf = (event: MouseEvent<HTMLElement>) =>
  event.currentTarget.dataset.static === undefined ? undefined : STATIC_DURATION;

const TYPES = [
  {
    label: 'Success',
    icon: <CircleCheck />,
    type: 'success',
    title: 'Success!',
    description: 'Your changes have been saved successfully.',
  },
  {
    label: 'Error',
    icon: <OctagonAlert />,
    type: 'error',
    title: 'Error occurred',
    description: 'Something went wrong. Please try again.',
  },
  {
    label: 'Warning',
    icon: <TriangleAlert />,
    type: 'warning',
    title: 'Warning',
    description: 'This action cannot be undone.',
  },
  {
    label: 'Info',
    icon: <Info />,
    type: 'info',
    title: 'New update available',
    description: 'Version 2.1.0 is now available for download.',
  },
  {
    label: 'Loading',
    icon: <LoaderCircle />,
    type: 'loading',
    title: 'Loading...',
    description: 'Please wait while we process your request.',
  },
  {
    label: 'Default',
    icon: null,
    type: 'default',
    title: 'Default toast',
    description: 'This is a default toast without an icon.',
  },
] as const satisfies readonly {
  label: string;
  icon: ReactNode;
  type: ToastType;
  title: string;
  description: string;
}[];

export const Basic: Story = () => {
  const toast = useToast();

  const fire = (event: MouseEvent<HTMLButtonElement>) => {
    const spec = TYPES.find(({ type }) => type === event.currentTarget.dataset.type);
    if (!spec) return;
    toast.create({
      title: spec.title,
      variant: 'extended',
      description: spec.description,
      type: spec.type,
      duration: durationOf(event),
    });
  };
  // DS: Basic (from components/Toast/Toast.stories.tsx)
  const dsToast = DSToast.useToast();
  const types = [
    {
      label: 'Success',
      icon: <CircleCheck />,
      type: 'success' as const,
      title: 'Success!',
      description: 'Your changes have been saved successfully.',
    },
    {
      label: 'Error',
      icon: <OctagonAlert />,
      type: 'error' as const,
      title: 'Error occurred',
      description: 'Something went wrong. Please try again.',
    },
    {
      label: 'Warning',
      icon: <TriangleAlert />,
      type: 'warning' as const,
      title: 'Warning',
      description: 'This action cannot be undone.',
    },
    {
      label: 'Info',
      icon: <Info />,
      type: 'info' as const,
      title: 'New update available',
      description: 'Version 2.1.0 is now available for download.',
    },
    {
      label: 'Loading',
      icon: <LoaderCircle />,
      type: 'loading' as const,
      title: 'Loading...',
      description: 'Please wait while we process your request.',
    },
    {
      label: 'Default',
      icon: null,
      type: 'default' as const,
      title: 'Default toast',
      description: 'This is a default toast without an icon.',
    },
  ];
  type ToastOptions = Pick<(typeof types)[number], 'title' | 'description' | 'type'>;
  const fireTimed = (options: ToastOptions) => () =>
    dsToast.create({ ...options, variant: 'extended' });
  const fireStatic = (options: ToastOptions) => () =>
    dsToast.create({ ...options, variant: 'extended', duration: STATIC_DURATION });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Toaster />
        <VStack gap={16} align='start'>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <HStack gap={8} wrap='wrap'>
              {TYPES.map(({ label: name, icon, type }) => (
                <Button
                  key={type}
                  variant='outline'
                  color='neutral'
                  data-type={type}
                  onClick={fire}
                >
                  {icon}
                  {name}
                </Button>
              ))}
            </HStack>
          </VStack>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <HStack gap={8} wrap='wrap'>
              {TYPES.map(({ label: name, icon, type }) => (
                <Button
                  key={type}
                  variant='secondary'
                  color='neutral'
                  data-type={type}
                  data-static=''
                  onClick={fire}
                >
                  {icon}
                  {name}
                </Button>
              ))}
            </HStack>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16} align='start'>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <DS.HStack gap={8} wrap='wrap'>
              {types.map(({ label, icon, type, title, description }) => (
                <DS.Button
                  key={label}
                  variant='outline'
                  color='neutral'
                  onClick={fireTimed({ title, description, type })}
                >
                  {icon}
                  {label}
                </DS.Button>
              ))}
            </DS.HStack>
          </DS.VStack>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <DS.HStack gap={8} wrap='wrap'>
              {types.map(({ label, icon, type, title, description }) => (
                <DS.Button
                  key={label}
                  variant='secondary'
                  color='neutral'
                  onClick={fireStatic({ title, description, type })}
                >
                  {icon}
                  {label}
                </DS.Button>
              ))}
            </DS.HStack>
          </DS.VStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

export const WithNestedOverlays: Story = () => {
  const toast = useToast();

  const fireToast = () =>
    toast.create({
      title: 'Saved',
      description: 'This toast must render above every open overlay.',
      type: 'success',
      duration: STATIC_DURATION,
    });
  // DS: WithNestedOverlays (from components/Toast/Toast.stories.tsx)
  const dsToast = DSToast.useToast();
  const dsFireToast = () =>
    dsToast.create({
      title: 'Saved',
      description: 'This toast must render above every open overlay.',
      type: 'success',
      duration: STATIC_DURATION,
    });

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Toaster />
        <Drawer data-testid='overlay-drawer'>
          <DrawerTrigger asChild>
            <Button variant='outline' color='neutral'>
              Open drawer
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>[Level 1] Drawer</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <VStack gap={12} align='start'>
                <Button variant='outline' color='neutral' onClick={fireToast}>
                  Show toast from drawer
                </Button>
                <Dialog data-testid='overlay-dialog'>
                  <DialogTrigger asChild>
                    <Button variant='ghost' color='neutral'>
                      Open nested dialog
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>[Level 2] Dialog</DialogTitle>
                    </DialogHeader>
                    <DialogBody>
                      <Button variant='outline' color='neutral' onClick={fireToast}>
                        Show toast from nested dialog
                      </Button>
                    </DialogBody>
                  </DialogContent>
                </Dialog>
              </VStack>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Drawer data-testid='overlay-drawer'>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open drawer
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>[Level 1] Drawer</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <DS.VStack gap={12} align='start'>
                <DS.Button variant='outline' color='neutral' onClick={dsFireToast}>
                  Show toast from drawer
                </DS.Button>
                <DSDialog.Dialog>
                  <DSDialog.DialogTrigger asChild>
                    <DS.Button variant='ghost' color='neutral'>
                      Open nested dialog
                    </DS.Button>
                  </DSDialog.DialogTrigger>
                  <DSDialog.DialogContent>
                    <DSDialog.DialogHeader>
                      <DSDialog.DialogTitle>[Level 2] Dialog</DSDialog.DialogTitle>
                    </DSDialog.DialogHeader>
                    <DSDialog.DialogBody>
                      <DS.Button variant='outline' color='neutral' onClick={dsFireToast}>
                        Show toast from nested dialog
                      </DS.Button>
                    </DSDialog.DialogBody>
                  </DSDialog.DialogContent>
                </DSDialog.Dialog>
              </DS.VStack>
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
      </div>
    </DS.VStack>
  );
};

const LOADING_ID = 'lab-update-loading';

export const UpdateLoadingToSuccess: Story = () => {
  const toast = useToast();

  const createToast = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      id: LOADING_ID,
      title: 'Loading',
      description: 'Loading ...',
      type: 'loading',
      variant: 'extended',
      duration: durationOf(event),
    });

  // `duration` is always present, as in DS: `undefined` takes the success default (2000 ms).
  const updateToast = (event: MouseEvent<HTMLButtonElement>) =>
    toast.update(LOADING_ID, {
      title: 'Success',
      description: 'Success!',
      type: 'success',
      variant: 'extended',
      duration: durationOf(event),
    });
  // DS: UpdateLoadingToSuccess (from components/Toast/Toast.stories.tsx)
  const dsToast = DSToast.useToast();
  const id = useRef<string | undefined>(undefined);
  const dsCreateToast = (duration?: number) => {
    id.current = dsToast.create({
      title: 'Loading',
      description: 'Loading ...',
      type: 'loading',
      variant: 'extended',
      duration,
    });
  };
  const dsUpdateToast = (duration?: number) => {
    if (!id.current) {
      return;
    }

    dsToast.update({
      id: id.current,
      title: 'Success',
      description: 'Success!',
      type: 'success',
      variant: 'extended',
      duration,
    });
  };
  const handleDsClick = () => dsCreateToast();
  const handleDsClick2 = () => dsUpdateToast();
  const handleDsClick3 = () => dsCreateToast(STATIC_DURATION);
  const handleDsClick4 = () => dsUpdateToast(STATIC_DURATION);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Toaster />
        <VStack gap={16} align='start'>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='outline' color='neutral' onClick={createToast}>
                Create loading toast
              </Button>
              <Button variant='outline' color='neutral' onClick={updateToast}>
                Update to success
              </Button>
            </HStack>
          </VStack>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='secondary' color='neutral' data-static='' onClick={createToast}>
                Create loading toast
              </Button>
              <Button variant='secondary' color='neutral' data-static='' onClick={updateToast}>
                Update to success
              </Button>
            </HStack>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16} align='start'>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick}>
                Create loading toast
              </DS.Button>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick2}>
                Update to success
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick3}>
                Create loading toast
              </DS.Button>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick4}>
                Update to success
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

export const DescriptionKeepsExtended: Story = () => {
  const toast = useToast();

  const withDescription = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: 'Failed to mark as True Positive',
      description: 'resolved vector count must not exceed 500000',
      type: 'error',
      variant: 'simple',
      duration: durationOf(event),
    });

  const withoutDescription = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: 'Marked 2 attacks',
      type: 'success',
      variant: 'simple',
      duration: durationOf(event),
    });
  // DS: DescriptionKeepsExtended (from components/Toast/Toast.stories.tsx)
  const dsToast = DSToast.useToast();
  const dsWithDescription = (duration?: number) =>
    dsToast.create({
      title: 'Failed to mark as True Positive',
      description: 'resolved vector count must not exceed 500000',
      type: 'error',
      variant: 'simple',
      duration,
    });
  const dsWithoutDescription = (duration?: number) =>
    dsToast.create({ title: 'Marked 2 attacks', type: 'success', variant: 'simple', duration });
  const handleDsClick = () => dsWithDescription();
  const handleDsClick2 = () => dsWithoutDescription();
  const handleDsClick3 = () => dsWithDescription(STATIC_DURATION);
  const handleDsClick4 = () => dsWithoutDescription(STATIC_DURATION);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Toaster />
        <VStack gap={16} align='start'>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='outline' color='neutral' onClick={withDescription}>
                Simple with description
              </Button>
              <Button variant='outline' color='neutral' onClick={withoutDescription}>
                Simple without description
              </Button>
            </HStack>
          </VStack>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='secondary' color='neutral' data-static='' onClick={withDescription}>
                Simple with description
              </Button>
              <Button
                variant='secondary'
                color='neutral'
                data-static=''
                onClick={withoutDescription}
              >
                Simple without description
              </Button>
            </HStack>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16} align='start'>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick}>
                Simple with description
              </DS.Button>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick2}>
                Simple without description
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick3}>
                Simple with description
              </DS.Button>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick4}>
                Simple without description
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

export const SimpleWithActions: Story = () => {
  const toast = useToast();

  const single = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: 'Message sent',
      type: 'success',
      variant: 'simple',
      duration: durationOf(event),
      actions: (
        <ToastActions>
          <Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            Undo
          </Button>
        </ToastActions>
      ),
    });

  const double = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: 'Connection restored',
      type: 'info',
      variant: 'simple',
      duration: durationOf(event),
      actions: (
        <ToastActions>
          <Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            View
          </Button>
          <Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            Dismiss
          </Button>
        </ToastActions>
      ),
    });
  // DS: SimpleWithActions (from components/Toast/Toast.stories.tsx)
  const dsToast = DSToast.useToast();
  const dsSingle = (duration?: number) =>
    dsToast.create({
      title: 'Message sent',
      type: 'success',
      variant: 'simple',
      duration,
      actions: (
        <DS.ToastActions>
          <DS.Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            Undo
          </DS.Button>
        </DS.ToastActions>
      ),
    });
  const dsDouble = (duration?: number) =>
    dsToast.create({
      title: 'Connection restored',
      type: 'info',
      variant: 'simple',
      duration,
      actions: (
        <DS.ToastActions>
          <DS.Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            View
          </DS.Button>
          <DS.Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            Dismiss
          </DS.Button>
        </DS.ToastActions>
      ),
    });
  const handleDsClick = () => dsSingle();
  const handleDsClick2 = () => dsDouble();
  const handleDsClick3 = () => dsSingle(STATIC_DURATION);
  const handleDsClick4 = () => dsDouble(STATIC_DURATION);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Toaster />
        <VStack gap={16} align='start'>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='outline' color='neutral' onClick={single}>
                Simple Toast with Action
              </Button>
              <Button variant='outline' color='neutral' onClick={double}>
                Simple Toast with Two Actions
              </Button>
            </HStack>
          </VStack>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='secondary' color='neutral' data-static='' onClick={single}>
                Simple Toast with Action
              </Button>
              <Button variant='secondary' color='neutral' data-static='' onClick={double}>
                Simple Toast with Two Actions
              </Button>
            </HStack>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16} align='start'>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick}>
                Simple Toast with Action
              </DS.Button>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick2}>
                Simple Toast with Two Actions
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick3}>
                Simple Toast with Action
              </DS.Button>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick4}>
                Simple Toast with Two Actions
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

export const ExtendedWithActions: Story = () => {
  const toast = useToast();

  const single = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: 'Extended Toast',
      description: 'This is an extended toast with default layout.',
      type: 'success',
      variant: 'extended',
      duration: durationOf(event),
      actions: (
        <ToastActions>
          <Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            Action
          </Button>
        </ToastActions>
      ),
    });

  const double = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: 'File processed',
      description: 'Your file has been processed successfully.',
      type: 'info',
      variant: 'extended',
      duration: durationOf(event),
      actions: (
        <ToastActions>
          <Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            View
          </Button>
          <Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            Download
          </Button>
        </ToastActions>
      ),
    });
  // DS: ExtendedWithActions (from components/Toast/Toast.stories.tsx)
  const dsToast = DSToast.useToast();
  const dsSingle = (duration?: number) =>
    dsToast.create({
      title: 'Extended Toast',
      description: 'This is an extended toast with default layout.',
      type: 'success',
      variant: 'extended',
      duration,
      actions: (
        <DS.ToastActions>
          <DS.Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            Action
          </DS.Button>
        </DS.ToastActions>
      ),
    });
  const dsDouble = (duration?: number) =>
    dsToast.create({
      title: 'File processed',
      description: 'Your file has been processed successfully.',
      type: 'info',
      variant: 'extended',
      duration,
      actions: (
        <DS.ToastActions>
          <DS.Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            View
          </DS.Button>
          <DS.Button variant='secondary' size='small' color='neutral-alt' onClick={onToastAction}>
            Download
          </DS.Button>
        </DS.ToastActions>
      ),
    });
  const handleDsClick = () => dsSingle();
  const handleDsClick2 = () => dsDouble();
  const handleDsClick3 = () => dsSingle(STATIC_DURATION);
  const handleDsClick4 = () => dsDouble(STATIC_DURATION);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Toaster />
        <VStack gap={16} align='start'>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='outline' color='neutral' onClick={single}>
                Extended Toast with Action
              </Button>
              <Button variant='outline' color='neutral' onClick={double}>
                Extended Toast with Two Actions
              </Button>
            </HStack>
          </VStack>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='secondary' color='neutral' data-static='' onClick={single}>
                Extended Toast with Action
              </Button>
              <Button variant='secondary' color='neutral' data-static='' onClick={double}>
                Extended Toast with Two Actions
              </Button>
            </HStack>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16} align='start'>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick}>
                Extended Toast with Action
              </DS.Button>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick2}>
                Extended Toast with Two Actions
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick3}>
                Extended Toast with Action
              </DS.Button>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick4}>
                Extended Toast with Two Actions
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

const LONG_TITLE =
  'This is a very very very long title that will be truncated after a certain number of lines';
const LONG_DESCRIPTION =
  'This is a very long description that will be truncated after a certain number of lines. ' +
  'Hover over the description to see the full text in a tooltip. ' +
  'This allows for better space management while still providing access to all the information.'.repeat(
    2,
  );

export const LongText: Story = () => {
  const toast = useToast();

  const simpleLong = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: LONG_TITLE,
      variant: 'simple',
      type: 'info',
      duration: durationOf(event),
    });

  const extendedLong = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: LONG_TITLE.repeat(4),
      variant: 'extended',
      description: LONG_DESCRIPTION,
      type: 'info',
      duration: durationOf(event),
    });
  // DS: LongText (from components/Toast/Toast.stories.tsx)
  const dsToast = DSToast.useToast();
  const longTitle =
    'This is a very very very long title that will be truncated after a certain number of lines';
  const veryLongTitle = longTitle.repeat(4);
  const longDescription =
    'This is a very long description that will be truncated after a certain number of lines. ' +
    'Hover over the description to see the full text in a tooltip. ' +
    'This allows for better space management while still providing access to all the information.'.repeat(
      2,
    );
  const dsSimpleLong = (duration?: number) =>
    dsToast.create({ title: longTitle, variant: 'simple', type: 'info', duration });
  const dsExtendedLong = (duration?: number) =>
    dsToast.create({
      title: veryLongTitle,
      variant: 'extended',
      description: longDescription,
      type: 'info',
      duration,
    });
  const handleDsClick = () => dsSimpleLong();
  const handleDsClick2 = () => dsExtendedLong();
  const handleDsClick3 = () => dsSimpleLong(STATIC_DURATION);
  const handleDsClick4 = () => dsExtendedLong(STATIC_DURATION);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Toaster />
        <VStack gap={16} align='start'>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='outline' color='neutral' onClick={simpleLong}>
                Simple with long title
              </Button>
              <Button variant='outline' color='neutral' onClick={extendedLong}>
                Extended with long text
              </Button>
            </HStack>
          </VStack>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='secondary' color='neutral' data-static='' onClick={simpleLong}>
                Simple with long title
              </Button>
              <Button variant='secondary' color='neutral' data-static='' onClick={extendedLong}>
                Extended with long text
              </Button>
            </HStack>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16} align='start'>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick}>
                Simple with long title
              </DS.Button>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick2}>
                Extended with long text
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick3}>
                Simple with long title
              </DS.Button>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick4}>
                Extended with long text
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

export const WithoutCloseButton: Story = () => {
  const toast = useToast();

  const create = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: 'Non-closable toast',
      variant: 'extended',
      description: 'This toast cannot be closed manually.',
      type: 'info',
      closable: false,
      duration: durationOf(event),
    });
  // DS: WithoutCloseButton (from components/Toast/Toast.stories.tsx)
  const dsToast = DSToast.useToast();
  const dsCreate = (duration?: number) =>
    dsToast.create({
      title: 'Non-closable toast',
      variant: 'extended',
      description: 'This toast cannot be closed manually.',
      type: 'info',
      closable: false,
      duration,
    });
  const handleDsClick = () => dsCreate();
  const handleDsClick2 = () => dsCreate(STATIC_DURATION);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Toaster />
        <VStack gap={16} align='start'>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='outline' color='neutral' onClick={create}>
                Non-closable Toast
              </Button>
            </HStack>
          </VStack>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='secondary' color='neutral' data-static='' onClick={create}>
                Non-closable Toast
              </Button>
            </HStack>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16} align='start'>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick}>
                Non-closable Toast
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick2}>
                Non-closable Toast
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

export const CustomIcon: Story = () => {
  const toast = useToast();

  const withColor = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: 'Custom icon toast',
      variant: 'extended',
      description: 'This toast uses a custom icon that overrides the type-based icon.',
      type: 'success',
      icon: <Activity size='lg' className='text-purple-500' />,
      duration: durationOf(event),
    });

  const withoutColor = (event: MouseEvent<HTMLButtonElement>) =>
    toast.create({
      title: 'Custom icon with action',
      variant: 'extended',
      description: 'You can use any icon component as a custom icon.',
      type: 'info',
      icon: <Activity />,
      duration: durationOf(event),
    });
  // DS: CustomIcon (from components/Toast/Toast.stories.tsx)
  const dsToast = DSToast.useToast();
  const dsWithColor = (duration?: number) =>
    dsToast.create({
      title: 'Custom icon toast',
      variant: 'extended',
      description: 'This toast uses a custom icon that overrides the type-based icon.',
      type: 'success',
      icon: <Activity size='lg' className='text-purple-500' />,
      duration,
    });
  const dsWithoutColor = (duration?: number) =>
    dsToast.create({
      title: 'Custom icon with action',
      variant: 'extended',
      description: 'You can use any icon component as a custom icon.',
      type: 'info',
      icon: <Activity />,
      duration,
    });
  const handleDsClick = () => dsWithColor();
  const handleDsClick2 = () => dsWithoutColor();
  const handleDsClick3 = () => dsWithColor(STATIC_DURATION);
  const handleDsClick4 = () => dsWithoutColor(STATIC_DURATION);

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Toaster />
        <VStack gap={16} align='start'>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='outline' color='neutral' onClick={withColor}>
                Custom Icon with own color
              </Button>
              <Button variant='outline' color='neutral' onClick={withoutColor}>
                Custom Icon without color
              </Button>
            </HStack>
          </VStack>
          <VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <HStack gap={8} wrap='wrap'>
              <Button variant='secondary' color='neutral' data-static='' onClick={withColor}>
                Custom Icon with own color
              </Button>
              <Button variant='secondary' color='neutral' data-static='' onClick={withoutColor}>
                Custom Icon without color
              </Button>
            </HStack>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16} align='start'>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>timed</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick}>
                Custom Icon with own color
              </DS.Button>
              <DS.Button variant='outline' color='neutral' onClick={handleDsClick2}>
                Custom Icon without color
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
          <DS.VStack gap={4} align='start'>
            <p className='sb-annotation'>static — no timer</p>
            <DS.HStack gap={8} wrap='wrap'>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick3}>
                Custom Icon with own color
              </DS.Button>
              <DS.Button variant='secondary' color='neutral' onClick={handleDsClick4}>
                Custom Icon without color
              </DS.Button>
            </DS.HStack>
          </DS.VStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

const ICON_EXAMPLES = [
  { name: 'default', label: 'Default', type: 'default' },
  { name: 'loading', label: 'Loading', type: 'loading' },
  { name: 'info', label: 'Info', type: 'info' },
  { name: 'own-color', label: 'Own color', type: 'success' },
] as const;

export const CustomIconColors: Story = () => {
  const toast = useToast();

  // Lab ids are `lab-custom-icon-<name>`: the DS half keeps DS's `custom-icon-<name>`.
  const fire = (event: MouseEvent<HTMLButtonElement>) => {
    const example = ICON_EXAMPLES.find(({ name }) => name === event.currentTarget.dataset.name);
    if (!example) return;
    toast.create({
      id: `lab-custom-icon-${example.name}`,
      title: `${example.label} custom icon`,
      type: example.type,
      duration: STATIC_DURATION,
      icon: (
        <Activity
          data-testid={`lab-custom-icon-${example.name}-svg`}
          className={example.name === 'own-color' ? 'text-purple-500' : undefined}
        />
      ),
    });
  };
  // DS: CustomIconColors (from components/Toast/Toast.stories.tsx)
  const dsToast = DSToast.useToast();
  const examples = [
    { name: 'default', label: 'Default', type: 'default' as const },
    { name: 'loading', label: 'Loading', type: 'loading' as const },
    { name: 'info', label: 'Info', type: 'info' as const },
    { name: 'own-color', label: 'Own color', type: 'success' as const },
  ];

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Toaster />
        <HStack gap={8} wrap='wrap'>
          {ICON_EXAMPLES.map(({ name, label: text }) => (
            <Button
              key={name}
              variant='outline'
              color='neutral'
              data-testid={`lab-custom-icon-trigger-${name}`}
              data-name={name}
              onClick={fire}
            >
              {text}
            </Button>
          ))}
        </HStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.HStack gap={8} wrap='wrap'>
          {examples.map(({ name, label, type }) => (
            <DS.Button
              key={name}
              variant='outline'
              color='neutral'
              data-testid={`custom-icon-trigger-${name}`}
              onClick={() =>
                dsToast.create({
                  id: `custom-icon-${name}`,
                  title: `${label} custom icon`,
                  type,
                  duration: STATIC_DURATION,
                  icon: (
                    <Activity
                      data-testid={`custom-icon-${name}-svg`}
                      className={name === 'own-color' ? 'text-purple-500' : undefined}
                    />
                  ),
                })
              }
            >
              {label}
            </DS.Button>
          ))}
        </DS.HStack>
      </div>
    </DS.VStack>
  );
};
