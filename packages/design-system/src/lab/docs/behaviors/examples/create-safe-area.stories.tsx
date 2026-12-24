import { createSafeArea, definePrimitive, slotProps } from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn, menuItemRecipe, menuPanelClasses } from '../../../../recipes';

// The primitive of the "createSafeArea" page, as the page writes it: a file menu whose Share item
// opens a submenu on hover. Hovering another item switches, unless the safe area holds the pointer.

interface FileMenuOptions {
  /** Whether a safe area guards the way to the submenu. Defaults to true. */
  safeArea?: boolean;
}

interface FileMenuState {
  /** The item under the pointer. */
  highlighted: string | null;
  /** Whether the Share submenu is open. */
  open: boolean;
}

const SHARE = 'share';

const fileMenu = definePrimitive({
  name: 'file-menu',
  state: (_options: FileMenuOptions): FileMenuState => ({ highlighted: null, open: false }),
  options: { safeArea: 'boolean' },
  api: ctx => {
    const safeArea = createSafeArea();
    let submenu: HTMLElement | null = null;
    const hover = (value: string, event: PointerEvent): void => {
      const point = { x: event.clientX, y: event.clientY };
      // On the way to the submenu: ignore the move. If the pointer rests here, switch after all.
      if (ctx.store.get().open && safeArea.contains(point, () => hover(value, event))) return;
      safeArea.stop();
      ctx.store.set({ highlighted: value, open: value === SHARE });
    };
    return {
      hover,
      leaveTrigger(event: PointerEvent) {
        if (ctx.options().safeArea === false || !ctx.store.get().open || !submenu) return;
        safeArea.start({ x: event.clientX, y: event.clientY }, submenu, 'x');
      },
      enterSubmenu() {
        safeArea.stop();
      },
      toggle() {
        ctx.store.set({ open: !ctx.store.get().open, highlighted: SHARE });
      },
      bindSubmenu(el: HTMLElement) {
        submenu = el;
        return () => {
          if (submenu === el) submenu = null;
          safeArea.stop();
        };
      },
    };
  },
  slots: {
    root: { role: 'group' },
    item: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        'data-highlighted': state.highlighted === view.key || undefined,
      }),
      on: {
        pointermove: (event, ctx) => ctx.api.hover(String(ctx.key), event),
      },
    },
    trigger: {
      attrs: (state, view) => ({
        type: 'button',
        'aria-haspopup': 'true',
        'aria-expanded': state.open,
        'aria-controls': state.open ? view.id('submenu') : undefined,
        'data-state': state.open ? 'open' : 'closed',
        'data-highlighted': state.highlighted === SHARE || undefined,
      }),
      press: ctx => ctx.api.toggle(),
      on: {
        pointermove: (event, ctx) => ctx.api.hover(SHARE, event),
        pointerleave: (event, ctx) => ctx.api.leaveTrigger(event),
      },
    },
    submenu: {
      role: 'group',
      present: state => state.open,
      attrs: (_state, view) => ({ id: view.id('submenu'), 'data-state': 'open' }),
      on: {
        pointerenter: (_event, ctx) => ctx.api.enterSubmenu(),
      },
      bind: (el, ctx) => ctx.api.bindSubmenu(el),
    },
    subitem: {
      attrs: () => ({ type: 'button' }),
    },
  },
});

const FileMenu = createParts(fileMenu, {
  root: 'div',
  item: 'button',
  trigger: 'button',
  submenu: 'div',
  subitem: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Popups and layers/createSafeArea',
  component: FileMenu.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof FileMenu.Root>;

export default meta;

// The DS DropdownMenu look. Main items show the highlight the state holds, not a CSS hover, so the
// page shows which item the menu thinks is active. Submenu items keep the recipe's hover.
// The submenu sits beside the panel, not inside it: the panel clips what overflows it.
const layout = 'flex items-start gap-4';
const panel = cn(menuPanelClasses, 'w-176');
const item = cn(
  menuItemRecipe({ variant: 'default' }),
  'w-full text-start not-data-disabled:hover:not-data-highlighted:bg-transparent',
);
const danger = cn(
  menuItemRecipe({ variant: 'destructive' }),
  'w-full text-start not-data-disabled:hover:not-data-highlighted:bg-transparent',
);
const subpanel = cn(menuPanelClasses, 'w-160');
const subitem = cn(menuItemRecipe({ variant: 'default' }), 'w-full text-start');
const stage = 'min-h-320';

/** Hover Share: its submenu opens. Now move the pointer quickly down and right, across Rename and Duplicate, to Teams: the submenu stays open. Stop on Rename for a moment instead: Rename takes over and the submenu closes. */
export const DiagonalPath: StoryFn<typeof meta> = () => (
  <div className={stage} data-testid='safe-area-menu'>
    <FileMenu.Root aria-label='File' className={layout}>
      <div className={panel}>
        <FileMenu.Item value='open' className={item}>
          Open
        </FileMenu.Item>
        <FileMenu.Trigger className={item}>Share</FileMenu.Trigger>
        <FileMenu.Item value='rename' className={item}>
          Rename
        </FileMenu.Item>
        <FileMenu.Item value='duplicate' className={item}>
          Duplicate
        </FileMenu.Item>
        <FileMenu.Item value='move' className={item}>
          Move to folder
        </FileMenu.Item>
        <FileMenu.Item value='delete' className={danger}>
          Delete
        </FileMenu.Item>
      </div>
      <FileMenu.Submenu aria-label='Share' className={subpanel}>
        <FileMenu.Subitem className={subitem}>Copy link</FileMenu.Subitem>
        <FileMenu.Subitem className={subitem}>Email</FileMenu.Subitem>
        <FileMenu.Subitem className={subitem}>Slack</FileMenu.Subitem>
        <FileMenu.Subitem className={subitem}>Teams</FileMenu.Subitem>
        <FileMenu.Subitem className={subitem}>Export as PDF</FileMenu.Subitem>
      </FileMenu.Submenu>
    </FileMenu.Root>
  </div>
);

/** The same menu with `safeArea={false}`. Hover Share, then move down and right toward Teams: the submenu closes as soon as the pointer crosses Rename. */
export const WithoutSafeArea: StoryFn<typeof meta> = () => (
  <div className={stage} data-testid='no-safe-area-menu'>
    <FileMenu.Root aria-label='File' safeArea={false} className={layout}>
      <div className={panel}>
        <FileMenu.Item value='open' className={item}>
          Open
        </FileMenu.Item>
        <FileMenu.Trigger className={item}>Share</FileMenu.Trigger>
        <FileMenu.Item value='rename' className={item}>
          Rename
        </FileMenu.Item>
        <FileMenu.Item value='duplicate' className={item}>
          Duplicate
        </FileMenu.Item>
        <FileMenu.Item value='move' className={item}>
          Move to folder
        </FileMenu.Item>
        <FileMenu.Item value='delete' className={danger}>
          Delete
        </FileMenu.Item>
      </div>
      <FileMenu.Submenu aria-label='Share' className={subpanel}>
        <FileMenu.Subitem className={subitem}>Copy link</FileMenu.Subitem>
        <FileMenu.Subitem className={subitem}>Email</FileMenu.Subitem>
        <FileMenu.Subitem className={subitem}>Slack</FileMenu.Subitem>
        <FileMenu.Subitem className={subitem}>Teams</FileMenu.Subitem>
        <FileMenu.Subitem className={subitem}>Export as PDF</FileMenu.Subitem>
      </FileMenu.Submenu>
    </FileMenu.Root>
  </div>
);
