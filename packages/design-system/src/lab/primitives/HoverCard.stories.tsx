import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { HoverCardReason } from '@wallarm-org/behaviors';
import {
  HoverCardContent,
  HoverCardPositioner,
  HoverCardRoot,
  HoverCardTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';
import {
  badgeRecipe,
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  linkRecipe,
  separatorRecipe,
  surfaceClasses,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/HoverCard',
  component: HoverCardRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof HoverCardRoot>;

export default meta;

// The DS HoverCard look. `surfaceClasses` is the card and `linkRecipe` the trigger, which needs
// `focusRingClasses`: the DS link has no ring. The title, description and the attribute row have
// no recipe, so they copy the token classes of DS `HoverCardTitle`, `HoverCardDescription` and
// `Attribute`.
const link = cn(linkRecipe({ type: 'default', size: 'md', weight: 'regular' }), focusRingClasses);
const card = cn(surfaceClasses, 'flex w-320 max-w-(--available-width) flex-col gap-6');
const header = 'flex flex-col gap-2';
const titleRow = 'flex min-w-0 items-center gap-8';
const title =
  'min-w-0 truncate font-sans-display text-xl font-normal leading-xl tracking-xl text-text-primary';
const description = 'min-w-0 truncate text-sm text-text-secondary';
const badge = badgeRecipe({
  variant: 'dotted',
  type: 'secondary',
  color: 'green',
  muted: false,
  size: 'medium',
  textVariant: 'default',
  isIconOnly: false,
  isClickable: false,
});
const separator = separatorRecipe({ orientation: 'horizontal', spacing: 6 });
const row = 'flex items-start gap-12';
const rowLabel = 'w-100 shrink-0 truncate py-4 font-sans-display text-sm text-text-secondary';
const rowValue = 'flex items-center py-4 text-sm text-text-primary';
const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const note = 'text-sm text-text-secondary';

// The DS HoverCard's placement: below the trigger, start-aligned, 12px away.
const positioning = { placement: 'bottom-start', offset: { mainAxis: 12 } } as const;

/** Rest the pointer on Jane Cooper: the card opens after 600ms and stays while you move onto it. Leave both and it closes 300ms later. Tab to the link to open it from the keyboard; Escape closes it. */
export const Basic: StoryFn<typeof meta> = () => (
  <HoverCardRoot data-testid='hover-card' positioning={positioning}>
    <HoverCardTrigger asChild>
      <a href='#jane' className={link}>
        Jane Cooper
      </a>
    </HoverCardTrigger>
    <Portal>
      <HoverCardPositioner>
        <HoverCardContent className={card}>
          <div className={header}>
            <div className={titleRow}>
              <span className={title}>Jane Cooper</span>
              <span className={badge}>Active</span>
            </div>
            <span className={description}>jane.cooper@example.com</span>
          </div>
          <div role='none' className={separator} />
          <div className={row}>
            <span className={rowLabel}>Role</span>
            <span className={rowValue}>Security engineer</span>
          </div>
          <div className={row}>
            <span className={rowLabel}>Last seen</span>
            <span className={rowValue}>5 minutes ago</span>
          </div>
        </HoverCardContent>
      </HoverCardPositioner>
    </Portal>
  </HoverCardRoot>
);

/** `openDelay={100}` and `closeDelay={1000}`: rest on Jane Cooper and the card opens almost at once. Leave it and it stays a full second, time to reach it from afar. */
export const Delays: StoryFn<typeof meta> = () => (
  <HoverCardRoot
    data-testid='hover-card'
    positioning={positioning}
    openDelay={100}
    closeDelay={1000}
  >
    <HoverCardTrigger asChild>
      <a href='#jane' className={link}>
        Jane Cooper
      </a>
    </HoverCardTrigger>
    <Portal>
      <HoverCardPositioner>
        <HoverCardContent className={card}>
          <div className={header}>
            <span className={title}>Jane Cooper</span>
            <span className={description}>Opens after 100ms, closes after 1000ms.</span>
          </div>
        </HoverCardContent>
      </HoverCardPositioner>
    </Portal>
  </HoverCardRoot>
);

/** The page owns `open` and prints the last reason, `none` at first. Rest on Jane Cooper: it reads `trigger-hover`. Press Escape: `escape-key`. Click Show card: the page opens it and the reason reads `page`. Click outside to close it: `outside-press`. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<HoverCardReason | 'page' | 'none'>('none');

  const handleOpenChange = (next: boolean, details: { reason: HoverCardReason }) => {
    setOpen(next);
    setReason(details.reason);
  };
  const handleShow = () => {
    setOpen(true);
    setReason('page');
  };

  return (
    <div data-testid='hover-card-controlled' className='flex flex-col items-start gap-12'>
      <p data-testid='hover-card-state' className={note}>
        Open: {String(open)}, reason: {reason}
      </p>
      <div className='flex items-center gap-16'>
        <HoverCardRoot
          data-testid='hover-card'
          positioning={positioning}
          open={open}
          onOpenChange={handleOpenChange}
        >
          <HoverCardTrigger asChild>
            <a href='#jane' className={link}>
              Jane Cooper
            </a>
          </HoverCardTrigger>
          <Portal>
            <HoverCardPositioner>
              <HoverCardContent className={card}>
                <div className={header}>
                  <span className={title}>Jane Cooper</span>
                  <span className={description}>Security engineer</span>
                </div>
              </HoverCardContent>
            </HoverCardPositioner>
          </Portal>
        </HoverCardRoot>
        <button type='button' className={button} onClick={handleShow}>
          Show card
        </button>
      </div>
    </div>
  );
};

/** `tab='flow'` (UI SDK's, ours only by option): Tab to Jane Cooper, wait for the card, then press Tab: focus moves into the card to Message. Tab again goes on to the page and closes the card. The DS HoverCard keeps `'native'`: focus never enters the card. */
export const FlowTab: StoryFn<typeof meta> = () => (
  <div className='flex items-center gap-16'>
    <HoverCardRoot data-testid='hover-card' positioning={positioning} tab='flow'>
      <HoverCardTrigger asChild>
        <a href='#jane' className={link}>
          Jane Cooper
        </a>
      </HoverCardTrigger>
      <Portal>
        <HoverCardPositioner>
          <HoverCardContent className={card}>
            <span className={title}>Jane Cooper</span>
            <button type='button' className={button}>
              Message
            </button>
          </HoverCardContent>
        </HoverCardPositioner>
      </Portal>
    </HoverCardRoot>
    <button type='button' className={button}>
      After
    </button>
  </div>
);
