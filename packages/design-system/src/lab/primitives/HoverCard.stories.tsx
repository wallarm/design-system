import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  HoverCardContent,
  HoverCardPositioner,
  HoverCardRoot,
  HoverCardTrigger,
  Portal,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/HoverCard',
  component: HoverCardRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          "Unstyled HoverCard primitive on the behaviors kernel, with Zag's timing: it opens 600ms after the pointer enters the trigger, or after any focus, and closes 300ms after the pointer leaves the trigger and the card; coming back within that time keeps it open, and coming back while it fades out reopens it at once. A blur closes it at once unless the pointer entered it. Escape and an outside press close it. Focus never moves into the card. `Root` renders no element; `Positioner` goes in a `Portal`. Utility classes are only for readability.",
      },
    },
  },
} satisfies Meta<typeof HoverCardRoot>;

export default meta;

const linkClass =
  'text-text-link underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const contentClass =
  'flex w-320 flex-col gap-4 rounded-8 border border-border-primary bg-bg-surface-2 p-12 shadow-md focus-visible:outline-none';

const positioning = { placement: 'bottom-start', offset: { mainAxis: 12 } } as const;

export const Basic: StoryFn<typeof meta> = () => (
  <HoverCardRoot data-testid='hover-card' positioning={positioning}>
    <HoverCardTrigger asChild>
      <a href='#jane' className={linkClass}>
        Jane Cooper
      </a>
    </HoverCardTrigger>
    <Portal>
      <HoverCardPositioner>
        <HoverCardContent className={contentClass}>
          <strong>Jane Cooper</strong>
          <span>Security engineer, last seen 5 minutes ago.</span>
        </HoverCardContent>
      </HoverCardPositioner>
    </Portal>
  </HoverCardRoot>
);
