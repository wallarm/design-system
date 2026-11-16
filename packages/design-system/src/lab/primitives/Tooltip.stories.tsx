import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  Portal,
  TooltipContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '@wallarm-org/behaviors/react';

const meta = {
  title: 'Behaviors Lab/Primitives/Tooltip',
  component: TooltipRoot,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unstyled Tooltip primitive on the behaviors kernel (APG `tooltip`): it opens 400ms after the pointer moves on the trigger, or at once on keyboard focus, and closes 150ms after the pointer leaves, on blur, on a press or click on the trigger, on Escape and on scroll. While one is up, the next opens at once, and only one is open. The content never takes focus; the trigger is `aria-describedby` it while open. `Root` renders no element; `Positioner` goes in a `Portal`. Utility classes are only for readability.',
      },
    },
  },
} satisfies Meta<typeof TooltipRoot>;

export default meta;

const triggerClass =
  'rounded-8 border border-border-primary px-12 py-6 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
const contentClass = 'rounded-8 bg-component-tooltip-bg px-8 py-4 text-xs text-text-primary-alt';

const TIPS = [
  { name: 'Copy', tip: 'Copies the link' },
  { name: 'Share', tip: 'Shares the page' },
  { name: 'Delete', tip: 'Deletes the item' },
];

export const Basic: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip'>
    <TooltipTrigger className={triggerClass}>Copy</TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent className={contentClass}>Copies the link</TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

export const Group: StoryFn<typeof meta> = () => (
  <div className='flex gap-8'>
    {TIPS.map(({ name, tip }) => (
      <TooltipRoot key={name} data-testid={`tooltip-${name.toLowerCase()}`}>
        <TooltipTrigger className={triggerClass}>{name}</TooltipTrigger>
        <Portal>
          <TooltipPositioner>
            <TooltipContent className={contentClass}>{tip}</TooltipContent>
          </TooltipPositioner>
        </Portal>
      </TooltipRoot>
    ))}
  </div>
);

export const Interactive: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip' interactive>
    <TooltipTrigger className={triggerClass}>Hover me</TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent className={contentClass}>
          The pointer may move onto this text without closing it.
        </TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);
