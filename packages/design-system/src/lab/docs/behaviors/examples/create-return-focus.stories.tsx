import {
  createReturnFocus,
  definePrimitive,
  type LayerDismissReason,
  pushLayer,
  tabbables,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonBaseRecipe, buttonRecipe, cn, surfaceClasses } from '../../../../recipes';

// The primitive of the "createReturnFocus" page, as the page writes it: a share panel whose
// trigger can leave the page while the panel is open.

interface SharePanelState {
  open: boolean;
  /** Whether the Share trigger is in the page. */
  shareable: boolean;
}

const sharePanel = definePrimitive({
  name: 'share-panel',
  state: (): SharePanelState => ({ open: false, shareable: true }),
  api: ctx => {
    let trigger: HTMLElement | null = null;
    let content: HTMLElement | null = null;
    const returns = createReturnFocus({
      trigger: () => trigger,
      content: () => content,
    });
    const setOpen = (open: boolean, restore = false) => {
      if (ctx.store.get().open === open) return;
      if (open) returns.opened();
      else returns.closed();
      ctx.store.set({ open });
      // A frame later, once the content has left the page.
      if (!open && restore) requestAnimationFrame(() => returns.restore());
    };
    return {
      setOpen,
      bindTrigger: (el: HTMLElement) => {
        trigger = el;
        return () => {
          if (trigger === el) trigger = null;
        };
      },
      bindContent: (el: HTMLElement) => {
        content = el;
        returns.opened();
        const layer = pushLayer({
          preset: 'popover',
          element: el,
          inside: () => (trigger ? [trigger] : []),
          // Escape gives focus back. A press outside leaves it where the press put it.
          onDismiss: (reason: LayerDismissReason) => setOpen(false, reason === 'escape-key'),
        });
        const unreturn = returns.bind(layer);
        requestAnimationFrame(() => tabbables(el)[0]?.focus());
        return () => {
          layer.remove();
          unreturn();
          if (content === el) content = null;
        };
      },
    };
  },
  slots: {
    root: {},
    trigger: {
      present: state => state.shareable,
      attrs: (state, view) => ({
        type: 'button',
        'aria-haspopup': 'dialog',
        'aria-expanded': state.open,
        'aria-controls': state.open ? view.id('content') : undefined,
      }),
      press: ctx => ctx.api.setOpen(!ctx.store.get().open),
      bind: (el, ctx) => ctx.api.bindTrigger(el),
    },
    reset: {
      attrs: () => ({ type: 'button' }),
      press: ctx => ctx.store.set({ shareable: true }),
    },
    content: {
      role: 'dialog',
      present: state => state.open,
      attrs: (_state, view) => ({ id: view.id('content'), tabIndex: -1 }),
      bind: (el, ctx) => ctx.api.bindContent(el),
    },
    hide: {
      attrs: () => ({ type: 'button' }),
      press: ctx => ctx.store.set({ shareable: false }),
    },
    done: {
      attrs: () => ({ type: 'button' }),
      press: ctx => ctx.api.setOpen(false, true),
    },
  },
});

const SharePanel = createParts(sharePanel, {
  root: 'div',
  trigger: 'button',
  reset: 'button',
  content: 'div',
  hide: 'button',
  done: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Focus and keys/createReturnFocus',
  component: SharePanel.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof SharePanel.Root>;

export default meta;

// The DS Popover look: an outline trigger, the surface panel, small secondary actions.
const trigger = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const action = cn(
  buttonBaseRecipe({ size: 'small', fullWidth: false }),
  buttonRecipe({ variant: 'secondary', color: 'neutral' }),
);
const root = 'relative flex min-h-160 flex-col items-start gap-12';
const row = 'flex gap-8';
const panel = cn(surfaceClasses, 'flex min-w-256 flex-col gap-12');
const text = 'font-sans-display text-sm text-text-primary';
const actions = 'flex gap-8';

/** Click Share: focus moves to Hide Share. Press Escape: focus goes back to Share. Open it again, click Hide Share, then Done: Share has left the page, so focus lands on Reset, the button that came after it. Reset brings Share back. */
export const TriggerRemoved: StoryFn<typeof meta> = () => (
  <SharePanel.Root className={root} data-testid='share-panel'>
    <div className={row}>
      <SharePanel.Trigger className={trigger}>Share</SharePanel.Trigger>
      <SharePanel.Reset className={trigger}>Reset</SharePanel.Reset>
    </div>
    <SharePanel.Content aria-label='Share' className={panel}>
      <p className={text}>Anyone with the link can view this report.</p>
      <div className={actions}>
        <SharePanel.Hide className={action}>Hide Share</SharePanel.Hide>
        <SharePanel.Done className={action}>Done</SharePanel.Done>
      </div>
    </SharePanel.Content>
  </SharePanel.Root>
);
