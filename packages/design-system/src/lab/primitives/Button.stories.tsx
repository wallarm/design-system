import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  ButtonRoot,
  Portal,
  TooltipContent,
  TooltipPositioner,
  TooltipRoot,
  TooltipTrigger,
} from '@wallarm-org/behaviors/react';
import { buttonBasePartRecipe, buttonPartRecipe, cn, tooltipRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Button',
  component: ButtonRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ButtonRoot>;

export default meta;

// The DS Button look. The part recipes also dim a button that is `aria-disabled` (pending, or
// disabled with `focusableWhenDisabled`), which the plain DS classes read only from `:disabled`.
const look = (variant: 'primary' | 'outline' | 'ghost', color: 'brand' | 'neutral' = 'brand') =>
  cn(buttonBasePartRecipe({ size: 'medium' }), buttonPartRecipe({ variant, color }));
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** A primary and an outline button, and a natively disabled one. */
export const Basic: StoryFn<typeof meta> = () => (
  <div data-testid='button-basic' className='flex gap-8'>
    <ButtonRoot data-testid='button-save' className={look('primary')}>
      Save rule
    </ButtonRoot>
    <ButtonRoot className={look('outline', 'neutral')}>Cancel</ButtonRoot>
    <ButtonRoot disabled className={look('outline', 'neutral')}>
      Archive
    </ButtonRoot>
  </div>
);

/**
 * `onClick` returns a Promise: the button is pending (`aria-busy`, `aria-disabled`,
 * `data-pending`) until it settles, keeps focus, and ignores presses meanwhile. After a second a
 * screen reader hears "Loading".
 */
export const Pending: StoryFn<typeof meta> = () => {
  const [saved, setSaved] = useState(0);
  const save = async () => {
    await wait(1500);
    setSaved(count => count + 1);
  };
  return (
    <div data-testid='button-pending' className='flex items-center gap-12'>
      <ButtonRoot data-testid='button-deploy' className={look('primary')} onClick={save}>
        Deploy
      </ButtonRoot>
      <span className='text-sm text-text-secondary'>Deployed {saved} times</span>
    </div>
  );
};

/**
 * `focusableWhenDisabled` keeps a disabled button in the tab order with `aria-disabled`, so the
 * tooltip that says why opens on focus too. A press does nothing.
 */
export const FocusableWhenDisabled: StoryFn<typeof meta> = () => (
  <TooltipRoot data-testid='button-why'>
    <TooltipTrigger asChild>
      <ButtonRoot
        disabled
        focusableWhenDisabled
        data-testid='button-disabled'
        className={look('primary')}
      >
        Deploy
      </ButtonRoot>
    </TooltipTrigger>
    <Portal>
      <TooltipPositioner>
        <TooltipContent className={tooltipRecipe({ hasNonTextEnd: false })}>
          Fix the failing checks first
        </TooltipContent>
      </TooltipPositioner>
    </Portal>
  </TooltipRoot>
);

/** `asChild` on a link: it stays a link, and a disabled one doesn't navigate. */
export const AsLink: StoryFn<typeof meta> = () => (
  <ButtonRoot asChild className={look('ghost', 'neutral')}>
    <a href='#docs' data-testid='button-link'>
      Read the docs
    </a>
  </ButtonRoot>
);
