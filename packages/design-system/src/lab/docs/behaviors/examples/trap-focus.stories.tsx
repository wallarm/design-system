import { definePrimitive, trapFocus } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  fieldLabelClasses,
  fieldRecipe,
  inputRecipe,
  surfaceClasses,
} from '../../../../recipes';

// The primitives of the "trapFocus" page, as the page writes them: a rename panel that keeps Tab
// inside while it's open, and a tip whose trap spans two containers, the tip and its target.

interface RenamePanelState {
  open: boolean;
}

const renamePanel = definePrimitive({
  name: 'rename-panel',
  state: (): RenamePanelState => ({ open: false }),
  api: ctx => {
    let trigger: HTMLElement | null = null;
    return {
      setOpen(open: boolean) {
        ctx.store.set({ open });
      },
      bindTrigger(el: HTMLElement) {
        trigger = el;
        return () => {
          trigger = null;
        };
      },
      bindContent(el: HTMLElement) {
        const release = trapFocus(() => [el]);
        return () => {
          release();
          // Return focus is the caller's job.
          trigger?.focus();
        };
      },
    };
  },
  slots: {
    root: {},
    trigger: {
      role: 'button',
      focus: 'native',
      attrs: (state, view) => ({
        type: 'button',
        'aria-expanded': state.open,
        'aria-controls': state.open ? view.id('content') : undefined,
      }),
      press: ctx => ctx.api.setOpen(!ctx.store.get().open),
      bind: (el, ctx) => ctx.api.bindTrigger(el),
    },
    content: {
      role: 'dialog',
      present: state => state.open,
      attrs: (_state, view) => ({
        id: view.id('content'),
        tabIndex: -1,
        'aria-labelledby': view.id('title'),
      }),
      on: {
        keydown: (event, ctx) => {
          if (event.key === 'Escape') ctx.api.setOpen(false);
        },
      },
      bind: (el, ctx) => ctx.api.bindContent(el),
    },
    title: { attrs: (_state, view) => ({ id: view.id('title') }) },
    close: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: ctx => ctx.api.setOpen(false),
    },
  },
});

const RenamePanel = createParts(renamePanel, {
  root: 'div',
  trigger: 'button',
  content: 'div',
  title: 'h2',
  close: 'button',
});

// A tip that points at a button elsewhere on the page. Tab cycles through the tip and the button.

interface TipState {
  open: boolean;
}

const tip = definePrimitive({
  name: 'tip',
  state: (): TipState => ({ open: false }),
  api: ctx => {
    let target: HTMLElement | null = null;
    return {
      setOpen(open: boolean) {
        ctx.store.set({ open });
      },
      bindTarget(el: HTMLElement) {
        target = el;
        return () => {
          target = null;
        };
      },
      bindContent(el: HTMLElement) {
        // Two containers: Tab goes through the tip's stops, then the target, then wraps.
        const release = trapFocus(() => [el, target]);
        return () => {
          release();
          target?.focus();
        };
      },
    };
  },
  slots: {
    root: {},
    show: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: ctx => ctx.api.setOpen(true),
    },
    target: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      bind: (el, ctx) => ctx.api.bindTarget(el),
    },
    content: {
      role: 'dialog',
      present: state => state.open,
      attrs: () => ({ tabIndex: -1, 'aria-label': 'Tip' }),
      bind: (el, ctx) => ctx.api.bindContent(el),
    },
    dismiss: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: ctx => ctx.api.setOpen(false),
    },
  },
});

const Tip = createParts(tip, {
  root: 'div',
  show: 'button',
  target: 'button',
  content: 'div',
  dismiss: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Focus and keys/trapFocus',
  component: RenamePanel.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof RenamePanel.Root>;

export default meta;

const base = { size: 'medium', iconOnly: false, hasNonTextEnd: false, fullWidth: false } as const;
const secondary = cn(
  buttonBaseRecipe(base),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const primary = cn(buttonBaseRecipe(base), buttonRecipe({ variant: 'primary', color: 'brand' }));
const column = 'flex flex-col items-start gap-12';
const row = 'flex items-center gap-8';
const panel = cn(surfaceClasses, 'flex w-360 flex-col gap-12 outline-none');
const heading = 'text-base font-medium text-text-primary';
const field = cn(fieldRecipe({ orientation: 'vertical' }), 'w-full');
const input = cn(inputRecipe({ error: false, size: 'default' }), 'w-full');
const text = 'text-sm text-text-secondary';

/** Press Rename project: the panel opens and focus moves to the Name field. Press Tab a few times: focus goes Name, Description, Cancel, Save and back to Name, never to Page action. Shift+Tab goes the other way. Press Escape or Cancel: the panel closes and focus goes back to Rename project. */
export const RenameProject: StoryFn<typeof meta> = () => (
  <RenamePanel.Root className={column} data-testid='rename-panel'>
    <div className={row}>
      <RenamePanel.Trigger className={secondary}>Rename project</RenamePanel.Trigger>
      <button type='button' className={secondary}>
        Page action
      </button>
    </div>
    <RenamePanel.Content className={panel}>
      <RenamePanel.Title className={heading}>Rename project</RenamePanel.Title>
      <label className={field}>
        <span className={fieldLabelClasses}>Name</span>
        <input className={input} defaultValue='Billing API' />
      </label>
      <label className={field}>
        <span className={fieldLabelClasses}>Description</span>
        <input className={input} defaultValue='Public endpoints' />
      </label>
      <div className={cn(row, 'self-end')}>
        <RenamePanel.Close className={secondary}>Cancel</RenamePanel.Close>
        <RenamePanel.Close className={primary}>Save</RenamePanel.Close>
      </div>
    </RenamePanel.Content>
  </RenamePanel.Root>
);

/** Press Show tip: focus moves to Got it. Press Tab: focus goes to Publish, outside the tip, then back to Got it. Never to Show tip. Press Got it: the tip closes and focus moves to Publish. */
export const SeveralContainers: StoryFn<typeof meta> = () => (
  <Tip.Root className={column} data-testid='trap-tip'>
    <div className={row}>
      <Tip.Show className={secondary}>Show tip</Tip.Show>
      <Tip.Target className={primary}>Publish</Tip.Target>
    </div>
    <Tip.Content className={panel}>
      <p className={text}>Publish sends the draft to every reviewer.</p>
      <Tip.Dismiss className={cn(secondary, 'self-end')}>Got it</Tip.Dismiss>
    </Tip.Content>
  </Tip.Root>
);
