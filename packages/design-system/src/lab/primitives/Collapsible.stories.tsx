import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createCollapsibleController } from '@wallarm-org/behaviors';
import {
  CollapsiblePanel,
  CollapsibleRoot,
  CollapsibleTrigger,
} from '@wallarm-org/behaviors/react';
import { ChevronDown, ChevronRight, Shield } from '../../icons';
import { buttonBaseRecipe, buttonRecipe, cn, focusRingClasses } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Collapsible',
  component: CollapsibleRoot,
} satisfies Meta<typeof CollapsibleRoot>;

export default meta;

// The DS disclosure motion (utils/Collapse, used by ChainOfThought and Tree): a grid-rows
// transition, keyed here on the attributes the panel writes, so the opening starts from
// `data-starting-style` and the closing runs before the panel goes `hidden`.
const panel = cn(
  'grid grid-rows-[1fr] transition-[grid-template-rows] duration-[220ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none',
  'data-closed:grid-rows-[0fr] data-starting-style:grid-rows-[0fr]',
);
const inner = 'min-h-0 overflow-hidden';
// The DS ChainOfThought row: text, a chevron that turns, and the focus ring.
const row = cn(
  'group/row flex w-full cursor-pointer items-start gap-6 rounded-4 text-left text-xs leading-xs text-text-secondary outline-none',
  focusRingClasses,
);
const chevron =
  'inline-flex size-16 shrink-0 items-center justify-center text-icon-secondary transition-transform motion-reduce:transition-none [&_svg]:icon-md group-data-closed/row:-rotate-90';
const body = 'py-12 ps-22 pe-3 text-xs leading-xs text-text-secondary';
// The DS NavPanel group label and its content.
const navLabel =
  'overlay flex h-32 w-full shrink-0 cursor-pointer items-center gap-8 rounded-10 py-8 ps-8 pe-8 text-sm text-text-primary transition-colors outline-none hover:overlay-states-primary-hover focus-visible:overlay-states-primary-hover active:overlay-states-primary-pressed';
const navChevron = 'shrink-0 transition-transform duration-150 group-data-open/nav:rotate-90';
const navPanel = cn(
  'grid grid-rows-[1fr] transition-[grid-template-rows] duration-150 ease-out data-open:mt-2',
  'data-closed:grid-rows-[0fr] data-starting-style:grid-rows-[0fr]',
);
const navItem =
  'overlay flex h-32 w-full items-center rounded-10 py-8 ps-36 pe-8 text-sm text-text-primary outline-none hover:overlay-states-primary-hover focus-visible:overlay-states-primary-hover';
const action = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const column = 'flex w-360 flex-col gap-8';
const note = 'text-sm text-text-secondary';

const details = createCollapsibleController();

/** Press "Searched for blocked requests", or focus it and press Enter or Space: the steps under it open with the DS height transition, and the chevron turns. Press again to close them. */
export const Basic: StoryFn<typeof meta> = () => (
  <CollapsibleRoot className={column} data-testid='collapsible'>
    <CollapsibleTrigger className={row}>
      <span className={chevron}>
        <ChevronDown />
      </span>
      <span className='min-w-0 flex-1'>Searched for blocked requests</span>
    </CollapsibleTrigger>
    <CollapsiblePanel className={panel}>
      <div className={inner}>
        <p className={body}>
          Found 42 requests blocked by the SQL injection rule in the last hour.
        </p>
      </div>
    </CollapsiblePanel>
  </CollapsibleRoot>
);

/** The panel is closed but `hiddenUntilFound`: search the page (Ctrl+F or ⌘F) for "rate limit" in Chrome, and the section opens at once on the match. */
export const FindInPage: StoryFn<typeof meta> = () => (
  <CollapsibleRoot className={column} data-testid='collapsible-find'>
    <CollapsibleTrigger className={row}>
      <span className={chevron}>
        <ChevronDown />
      </span>
      <span className='min-w-0 flex-1'>Advanced settings</span>
    </CollapsibleTrigger>
    <CollapsiblePanel hiddenUntilFound className={panel}>
      <div className={inner}>
        <p className={body}>The rate limit applies to every API host of the application.</p>
      </div>
    </CollapsiblePanel>
  </CollapsibleRoot>
);

/** A DS NavPanel group: press Security to open its links. The closed group is `hidden`, so Tab skips its links (the DS group leaves them in the tab order). */
export const NavGroup: StoryFn<typeof meta> = () => (
  <nav aria-label='Settings' className='flex w-240 flex-col' data-testid='collapsible-nav'>
    <CollapsibleRoot className='group/nav flex flex-col'>
      <CollapsibleTrigger className={navLabel}>
        <Shield size='md' />
        <span className='min-w-0 flex-1 truncate text-left'>Security</span>
        <ChevronRight size='md' className={navChevron} />
      </CollapsibleTrigger>
      <CollapsiblePanel keepMounted role='group' className={navPanel}>
        <div className='flex min-h-0 flex-col gap-2 overflow-hidden'>
          <a href='#rules' className={navItem}>
            Rules
          </a>
          <a href='#triggers' className={navItem}>
            Triggers
          </a>
        </div>
      </CollapsiblePanel>
    </CollapsibleRoot>
  </nav>
);

/** `disabled`: the trigger stays focusable with `aria-disabled`, and a press does nothing. */
export const Disabled: StoryFn<typeof meta> = () => (
  <CollapsibleRoot disabled className={column} data-testid='collapsible-disabled'>
    <CollapsibleTrigger
      className={cn(row, 'aria-disabled:cursor-not-allowed aria-disabled:opacity-50')}
    >
      <span className={chevron}>
        <ChevronDown />
      </span>
      <span className='min-w-0 flex-1'>Thought for 5s</span>
    </CollapsibleTrigger>
    <CollapsiblePanel className={panel}>
      <div className={inner}>
        <p className={body}>Never shown.</p>
      </div>
    </CollapsiblePanel>
  </CollapsibleRoot>
);

const openDetails = () => details.open();
const closeDetails = () => details.close();

/** A controller opens and closes it from outside, with the reason `imperative`: Open and Close below drive the section above them. */
export const Controller: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  return (
    <div className={column} data-testid='collapsible-controller'>
      <CollapsibleRoot controller={details} open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger className={row}>
          <span className={chevron}>
            <ChevronDown />
          </span>
          <span className='min-w-0 flex-1'>Worked for 3m 45s</span>
        </CollapsibleTrigger>
        <CollapsiblePanel className={panel}>
          <div className={inner}>
            <p className={body}>Checked 12 rules and 3 triggers.</p>
          </div>
        </CollapsiblePanel>
      </CollapsibleRoot>
      <div className='flex items-center gap-8'>
        <button type='button' className={action} onClick={openDetails}>
          Open
        </button>
        <button type='button' className={action} onClick={closeDetails}>
          Close
        </button>
        <span className={note}>{open ? 'Open' : 'Closed'}</span>
      </div>
    </div>
  );
};
