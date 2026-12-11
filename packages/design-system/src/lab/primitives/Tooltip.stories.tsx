import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { PositionOptions } from '@wallarm-org/behaviors';
import {
  Portal,
  TooltipContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '@wallarm-org/behaviors/react';
import { buttonBaseRecipe, buttonRecipe, cn, kbdRecipe, tooltipRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Tooltip',
  component: TooltipRoot,
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof TooltipRoot>;

export default meta;

// The DS Tooltip look: a large outline neutral button (the DS Button default) as the trigger, the
// tooltip recipe on the content and the DS gap of 6px (the 8px from the viewport edge is the default).
const positioning: PositionOptions = { offset: { mainAxis: 6 } };
const trigger = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const content = tooltipRecipe({ hasNonTextEnd: false });
// A Kbd at the end takes less padding on that side; the recipe restyles a `data-slot="kbd"` child.
const contentWithKbd = tooltipRecipe({ hasNonTextEnd: true });
const kbd = kbdRecipe({ size: 'small' });

const TIPS = [
  { name: 'Copy', tip: 'Copies the link' },
  { name: 'Share', tip: 'Shares the page' },
  { name: 'Delete', tip: 'Deletes the item' },
];

/** Hover Copy: the tooltip opens after 400ms and closes 150ms after the pointer leaves. Press Tab to focus Copy and it opens at once; Escape or a click closes it. */
export const Basic: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip' positioning={positioning}>
    <TooltipTrigger className={trigger}>Copy</TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent className={content}>Copies the link</TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/** Hover Copy until its tooltip opens, then move to Share: Share's opens at once and Copy's closes. Only one tooltip is open at a time. */
export const Group: StoryFn<typeof meta> = () => (
  <div className='flex gap-8'>
    {TIPS.map(({ name, tip }) => (
      <TooltipRoot
        key={name}
        data-testid={`tooltip-${name.toLowerCase()}`}
        positioning={positioning}
      >
        <TooltipTrigger className={trigger}>{name}</TooltipTrigger>
        <Portal>
          <TooltipPositioner>
            <TooltipContent className={content}>{tip}</TooltipContent>
          </TooltipPositioner>
        </Portal>
      </TooltipRoot>
    ))}
  </div>
);

/** Hover the button, then move the pointer onto the tooltip: it stays open. Leave the tooltip and it closes 150ms later. */
export const Interactive: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip' interactive positioning={positioning}>
    <TooltipTrigger className={trigger}>Hover me</TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent className={content}>
          The pointer may move onto this text without closing it.
        </TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/** Hover Add instance: the tooltip names the action and its shortcut. */
export const WithKbd: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip' positioning={positioning}>
    <TooltipTrigger className={trigger}>Add instance</TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent className={contentWithKbd}>
          Add instance{' '}
          <kbd data-slot='kbd' className={kbd}>
            ⌘
          </kbd>
        </TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/** Press the info button, with a mouse or a touch: the tip opens and is announced; press again to close it. `toggleable` is for buttons whose only job is the tip. */
export const Toggleable: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip' toggleable positioning={positioning}>
    <TooltipTrigger className={trigger} aria-label='About retention'>
      ⓘ
    </TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent className={content}>Events are kept for 30 days</TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/** The icon button has no name of its own: `type='label'` makes the tooltip its name (`aria-labelledby`), while closed too. The content stays in the page, hidden, until it opens. */
export const Label: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='tooltip' type='label' positioning={positioning}>
    <TooltipTrigger className={trigger}>⎘</TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent className={content}>Copy link</TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

const ROWS = [
  { id: 'a', name: 'Ada', role: 'Owner' },
  { id: 'b', name: 'Grace', role: 'Admin' },
  { id: 'c', name: 'Linus', role: 'Viewer' },
];

/** One tooltip for many triggers: each trigger has a `value` and a `payload`, and the content renders the payload of the one it is open for. Hover Ada, then move to Grace: the tooltip moves there at once. */
export const SharedTriggers: StoryFn<typeof meta> = () => {
  const [role, setRole] = useState<unknown>();
  const handlePayloadChange = (payload: unknown) => setRole(payload);
  return (
    <TooltipRoot
      data-testid='tooltip'
      positioning={positioning}
      onPayloadChange={handlePayloadChange}
    >
      <div className='flex gap-8'>
        {ROWS.map(row => (
          <TooltipTrigger key={row.id} value={row.id} payload={row.role} className={trigger}>
            {row.name}
          </TooltipTrigger>
        ))}
      </div>
      <Portal>
        <TooltipPositioner>
          <TooltipContent className={content}>{String(role ?? '')}</TooltipContent>
        </TooltipPositioner>
      </Portal>
    </TooltipRoot>
  );
};
