import type { FC, MouseEvent, ReactNode } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import { HStack, VStack } from '../../../components/Stack';
import * as ArkStories from '../../../components/Toast/Toast.stories';
import {
  Activity,
  CircleCheck,
  Info,
  LoaderCircle,
  OctagonAlert,
  TriangleAlert,
} from '../../../icons';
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
  'The lab Toast (behaviors `toastRegion` over the realm toast store) above, today’s Ark `Toast` story below. Each lab story mounts the lab `Toaster` once; the Ark half fires into the preview’s `SingletonToaster`. Probe them in separate loads.',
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

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.Basic />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithNestedOverlays />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.UpdateLoadingToSuccess />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.DescriptionKeepsExtended />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.SimpleWithActions />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.ExtendedWithActions />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.LongText />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithoutCloseButton />
      </div>
    </VStack>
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.CustomIcon />
      </div>
    </VStack>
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

  // Lab ids are `lab-custom-icon-<name>`: the Ark half keeps DS's `custom-icon-<name>`.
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

  return (
    <VStack gap={32}>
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
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.CustomIconColors />
      </div>
    </VStack>
  );
};
