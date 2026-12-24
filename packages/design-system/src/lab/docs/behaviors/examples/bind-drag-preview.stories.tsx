import {
  announce,
  bindDrag,
  bindDragPreview,
  type ChangeDetails,
  createChange,
  createRovingFocus,
  type DragPreview,
  definePrimitive,
  dragThreshold,
  slotProps,
  spatialMove,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, File, FileText, Folder, Star, Sun } from '../../../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
  listPanelClasses,
  menuItemRecipe,
  tagRecipe,
} from '../../../../recipes';

// The drags of the "bindDragPreview" page, ported from UI SDK's drag preview examples
// (examples/behaviors/react/drag-preview*.tsx at 64223f12) and built on our exports: tags dropped
// on a note, files filed into folders, a bakery cart, and photos carried to albums.

const sizes = { size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false } as const;
const surface = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'h-auto w-[520px] max-w-full items-stretch gap-12 p-12',
);
const hint = 'text-xs text-text-secondary tabular-nums';
const heading = 'text-sm font-medium text-text-primary';
const outline = cn(buttonBaseRecipe(sizes), buttonRecipe({ variant: 'outline', color: 'neutral' }));
const ghost = cn(buttonBaseRecipe(sizes), buttonRecipe({ variant: 'ghost', color: 'neutral' }));
// The copy of anything dragged here: a raised surface, slightly tilted.
const lifted = 'data-drag-preview:shadow-lg data-drag-preview:-rotate-2';
// A drop target the pointer is over.
const target =
  'data-over:outline-2 data-over:outline-dashed data-over:outline-border-brand data-over:bg-bg-light-brand';

const within = (el: Element | undefined, x: number, y: number) => {
  const box = el?.getBoundingClientRect();
  return !!box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
};

// ---------------------------------------------------------------------------------------------
// Tags: the drag "Use it" builds.

interface TaggerOptions {
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}

interface TaggerState {
  value: string[];
  over: boolean;
}

const tagger = definePrimitive({
  name: 'tagger',
  state: (_options: TaggerOptions): TaggerState => ({ value: [], over: false }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const add = (tag: string, details: { reason: 'drag' | 'item-press'; event?: Event }) =>
      !store.get().value.includes(tag) && change('value', [...store.get().value, tag], details);
    const note = () => [...ctx.parts()].find(part => part.slot === 'note')?.el;
    let stop: (() => void) | undefined;
    ctx.onConnect(() => () => stop?.());
    return {
      pointerdown(event: PointerEvent, el: HTMLElement, tag: string) {
        if (event.button !== 0) return;
        let preview: DragPreview | undefined;
        stop?.();
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            preview = bindDragPreview(el, { x: event.clientX, y: event.clientY });
          },
          onMove: ({ x, y }) => {
            const over = within(note(), x, y);
            preview?.move(x, y);
            preview?.el.toggleAttribute('data-over', over);
            store.set({ over });
          },
          onEnd: (end, canceled) => {
            const { over } = store.get();
            stop?.();
            store.set({ over: false });
            if (over && !canceled) add(tag, { reason: 'drag', event: end });
          },
        });
        stop = () => {
          release();
          preview?.remove();
          stop = undefined;
        };
      },
      keydown(event: KeyboardEvent, tag: string) {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        add(tag, { reason: 'item-press', event });
      },
    };
  },
  slots: {
    root: {},
    tag: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ type: 'button', style: { touchAction: 'none', userSelect: 'none' } }),
      on: {
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, ctx.el, String(ctx.key)),
        keydown: (event, ctx) => ctx.api.keydown(event, String(ctx.key)),
      },
    },
    note: { attrs: state => ({ 'data-over': state.over || undefined }) },
  },
});

const Tagger = createParts(tagger, { root: 'div', tag: 'button', note: 'div' });

const tagButton = cn(outline, 'cursor-grab', lifted, 'data-over:bg-bg-light-brand');
const note = cn(
  listPanelClasses,
  'flex min-h-[96px] flex-col gap-8 p-12 transition-colors',
  target,
);

function NoteTags() {
  const tags = Tagger.useRoot(state => state.value) ?? [];
  return (
    <div className='flex flex-wrap gap-4'>
      {tags.length ? (
        tags.map(tag => (
          <span key={tag} className={tagRecipe({ disabled: false })}>
            {tag}
          </span>
        ))
      ) : (
        <span className={hint}>Drag a tag here.</span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Files: a copy of the file's name follows the pointer to a folder.

const FOLDERS: Record<string, string> = {
  downloads: 'Downloads',
  work: 'Work',
  travel: 'Travel',
  music: 'Music',
};
const FILES: Record<string, { name: string; size: string; Icon: typeof File }> = {
  budget: { name: 'Budget.csv', size: '24 KB', Icon: File },
  beach: { name: 'Beach.jpg', size: '1.8 MB', Icon: Sun },
  agenda: { name: 'Agenda.txt', size: '3 KB', Icon: FileText },
  demo: { name: 'Demo.mp3', size: '4.2 MB', Icon: File },
  tickets: { name: 'Tickets.pdf', size: '310 KB', Icon: FileText },
  roadmap: { name: 'Roadmap.txt', size: '8 KB', Icon: FileText },
  packing: { name: 'Packing list.txt', size: '1 KB', Icon: FileText },
};

interface FilingOptions {
  onContentsChange?: (contents: Record<string, string[]>, details: ChangeDetails) => void;
}

interface FilingState {
  contents: Record<string, string[]>;
  open: string;
  focused: string | null;
  /** The file picked up with the keyboard. */
  held: string | null;
  /** The file a pointer drags. */
  dragging: string | null;
  /** The folder a drop would file it in. */
  over: string | null;
}

const filing = definePrimitive({
  name: 'filing',
  state: (_options: FilingOptions): FilingState => ({
    contents: {
      downloads: ['budget', 'beach', 'agenda', 'demo', 'tickets'],
      work: ['roadmap'],
      travel: ['packing'],
      music: [],
    },
    open: 'downloads',
    focused: null,
    held: null,
    dragging: null,
    over: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, { key: 'focused' });
    const element = (slot: string, key: string) =>
      [...ctx.parts()].find(part => part.slot === slot && part.key === key)?.el;
    let stop: (() => void) | undefined;
    ctx.onConnect(() => () => stop?.());
    const targets = () => Object.keys(FOLDERS).filter(folder => folder !== store.get().open);
    const folderAt = (x: number, y: number) =>
      targets().find(folder => within(element('folder', folder), x, y)) ?? null;
    const moveTo = (
      file: string,
      folder: string,
      details: { reason: 'drag' | 'move-key'; event: Event },
    ) => {
      const { contents, open } = store.get();
      const from = contents[open] ?? [];
      const at = from.indexOf(file);
      const rest = from.filter(other => other !== file);
      const next = { ...contents, [open]: rest, [folder]: [...(contents[folder] ?? []), file] };
      if (!change('contents', next, details)) return;
      announce(`${FILES[file]?.name} moved to ${FOLDERS[folder]}.`);
      const after = rest[Math.min(at, rest.length - 1)];
      if (after !== undefined) roving.focus(after);
      else element('folder', open)?.focus();
    };
    return {
      roving,
      open: (folder: string) => store.set({ open: folder, focused: null, held: null, over: null }),
      release() {
        if (store.get().held) store.set({ held: null, over: null });
      },
      keydown(event: KeyboardEvent, key: string) {
        const { held, over } = store.get();
        const isPress = event.key === 'Enter' || event.key === ' ';
        if (held !== key) {
          if (!isPress) {
            roving.keydown(event);
            return;
          }
          event.preventDefault();
          const [first] = targets();
          store.set({ held: key, over: first ?? null });
          announce(
            `${FILES[key]?.name} picked up. ${FOLDERS[first ?? '']}. Use the arrow keys to choose a folder, then press Enter.`,
          );
          return;
        }
        const steps: Record<string, number> = {
          ArrowDown: 1,
          ArrowRight: 1,
          ArrowUp: -1,
          ArrowLeft: -1,
        };
        const step = steps[event.key];
        if (step) {
          event.preventDefault();
          const list = targets();
          const at = list.indexOf(over ?? '') + step;
          const folder = list[(at + list.length) % list.length];
          if (folder === undefined) return;
          store.set({ over: folder });
          announce(FOLDERS[folder] ?? folder);
        } else if (isPress && over) {
          event.preventDefault();
          store.set({ held: null, over: null });
          moveTo(key, over, { reason: 'move-key', event });
        } else if (event.key === 'Escape') {
          event.preventDefault();
          store.set({ held: null, over: null });
          announce(`${FILES[key]?.name} put back.`);
        }
      },
      pointerdown(event: PointerEvent, key: string, el: HTMLElement) {
        if (event.button !== 0) return;
        let preview: DragPreview | undefined;
        stop?.();
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: start => {
            // Carry the icon and name only, held a little above and to the left of them.
            const label = el.firstElementChild;
            if (!(label instanceof HTMLElement)) return;
            const box = label.getBoundingClientRect();
            preview = bindDragPreview(label, { x: box.left - 12, y: box.top - 8 });
            preview.move(start.clientX, start.clientY);
            store.set({ dragging: key, held: null });
          },
          onMove: ({ x, y }) => {
            preview?.move(x, y);
            store.set({ over: folderAt(x, y) });
          },
          onEnd: (end, canceled) => {
            const { over } = store.get();
            stop?.();
            if (preview && over && !canceled) moveTo(key, over, { reason: 'drag', event: end });
          },
        });
        stop = () => {
          release();
          preview?.remove();
          stop = undefined;
          if (preview) store.set({ dragging: null, over: null });
        };
      },
    };
  },
  slots: {
    root: {},
    folder: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        type: 'button',
        'aria-current': state.open === view.key || undefined,
        'data-over': state.over === view.key || undefined,
      }),
      press: ctx => ctx.api.open(String(ctx.key)),
    },
    files: {
      role: 'listbox',
      attrs: state => ({ 'aria-label': `Files in ${FOLDERS[state.open]}` }),
    },
    file: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-selected': state.held === key,
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-dragging': state.dragging === key || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, ctx) => ctx.api.keydown(event, String(ctx.key)),
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, String(ctx.key), ctx.el),
        focusout: (_event, ctx) => ctx.api.release(),
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
  },
});

const Filing = createParts(filing, { root: 'div', folder: 'button', files: 'div', file: 'div' });

const folderButton = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  'gap-8 text-start aria-[current]:bg-states-primary-default-alt',
  target,
);
const fileRow = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  focusRingClasses,
  'cursor-grab gap-8',
  'aria-selected:outline-1 aria-selected:-outline-offset-1 aria-selected:outline-border-brand aria-selected:outline-solid',
  'data-dragging:opacity-50',
);
// The carried label: a small raised chip.
const fileLabel = cn(
  'flex items-center gap-6 [&_svg]:icon-xs [&_svg]:text-icon-secondary',
  'data-drag-preview:rounded-6 data-drag-preview:bg-bg-surface-2 data-drag-preview:px-8 data-drag-preview:py-4 data-drag-preview:shadow-lg',
);

function FilingPanes() {
  const open = Filing.useRoot(state => state.open) ?? 'downloads';
  const contents = Filing.useRoot(state => state.contents) ?? {};
  const files = contents[open] ?? [];
  return (
    <>
      <nav aria-label='Folders' className='flex w-[160px] shrink-0 flex-col gap-1'>
        {Object.entries(FOLDERS).map(([key, name]) => (
          <Filing.Folder key={key} value={key} className={folderButton}>
            <Folder aria-hidden />
            {name}
            <span className={cn(hint, 'ms-auto')}>{contents[key]?.length}</span>
          </Filing.Folder>
        ))}
      </nav>
      <section aria-label={FOLDERS[open]} className='flex min-w-0 flex-1 flex-col gap-8'>
        <h3 className={heading}>{FOLDERS[open]}</h3>
        <Filing.Files className='flex flex-col gap-1'>
          {files.map(key => {
            const file = FILES[key];
            if (!file) return null;
            const { name, size, Icon } = file;
            return (
              <Filing.File key={key} value={key} className={fileRow}>
                <span className={fileLabel}>
                  <Icon aria-hidden />
                  {name}
                </span>
                <span className={cn(hint, 'ms-auto')}>{size}</span>
              </Filing.File>
            );
          })}
        </Filing.Files>
        {files.length === 0 && <p className={hint}>Drag a file onto this folder to fill it.</p>}
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Cart: a drag adds to the cart while the product stays on the shelf.

const MENU: Record<string, { name: string; price: number; tint: string }> = {
  croissant: { name: 'Croissant', price: 3.5, tint: 'bg-bg-light-warning' },
  cookie: { name: 'Cookie', price: 2, tint: 'bg-bg-light-danger' },
  cake: { name: 'Cake slice', price: 4.5, tint: 'bg-bg-light-ai' },
  coffee: { name: 'Coffee', price: 3, tint: 'bg-bg-light-primary' },
};
const dollars = (amount: number) => `$${amount.toFixed(2)}`;

interface ShopOptions {
  onCartChange?: (cart: Record<string, number>, details: ChangeDetails) => void;
}

interface ShopState {
  cart: Record<string, number>;
  dragging: string | null;
  over: boolean;
}

const shop = definePrimitive({
  name: 'shopfront',
  state: (_options: ShopOptions): ShopState => ({ cart: {}, dragging: null, over: false }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const cart = () => [...ctx.parts()].find(part => part.slot === 'cart')?.el;
    let stop: (() => void) | undefined;
    ctx.onConnect(() => () => stop?.());
    const add = (key: string, details: { reason: 'drag' | 'item-press'; event?: Event }) => {
      const count = (store.get().cart[key] ?? 0) + 1;
      if (change('cart', { ...store.get().cart, [key]: count }, details)) {
        announce(`${MENU[key]?.name} added. ${count} in the cart.`);
      }
    };
    return {
      add,
      clear(event?: Event) {
        if (
          Object.keys(store.get().cart).length &&
          change('cart', {}, { reason: 'item-press', event })
        ) {
          announce('Cart cleared.');
        }
      },
      pointerdown(event: PointerEvent, key: string, el: HTMLElement) {
        if (event.button !== 0) return;
        let preview: DragPreview | undefined;
        stop?.();
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            preview = bindDragPreview(el, { x: event.clientX, y: event.clientY });
            store.set({ dragging: key });
          },
          onMove: ({ x, y }) => {
            const over = within(cart(), x, y);
            preview?.move(x, y);
            preview?.el.toggleAttribute('data-over', over);
            store.set({ over });
          },
          onEnd: (end, canceled) => {
            const { over } = store.get();
            stop?.();
            if (over && !canceled) add(key, { reason: 'drag', event: end });
          },
        });
        stop = () => {
          release();
          preview?.remove();
          stop = undefined;
          if (preview) store.set({ dragging: null, over: false });
        };
      },
    };
  },
  slots: {
    root: {},
    product: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => ({
        'data-dragging': state.dragging === view.key || undefined,
        style: { touchAction: 'none', userSelect: 'none' },
      }),
      on: {
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, String(ctx.key), ctx.el),
      },
    },
    add: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (_state, view) => ({
        type: 'button',
        'aria-label': `Add ${MENU[String(view.key)]?.name} to cart`,
      }),
      press: (ctx, event) => ctx.api.add(String(ctx.key), { reason: 'item-press', event }),
    },
    cart: {
      role: 'region',
      attrs: state => ({ 'aria-label': 'Cart', 'data-over': state.over || undefined }),
    },
    clear: {
      role: 'button',
      focus: 'native',
      attrs: state => ({
        type: 'button',
        'aria-disabled': !Object.keys(state.cart).length || undefined,
      }),
      press: (ctx, event) => ctx.api.clear(event),
    },
  },
});

const Shop = createParts(shop, {
  root: 'div',
  product: 'div',
  add: 'button',
  cart: 'section',
  clear: 'button',
});

const product = cn(
  'flex cursor-grab items-center gap-8 rounded-8 bg-bg-surface-1 p-6 text-sm text-text-primary',
  'data-dragging:opacity-50',
  lifted,
  // Over the cart, the copy gets an outline and a +1 badge.
  'data-over:outline-2 data-over:outline-border-brand',
  'data-over:after:absolute data-over:after:-end-8 data-over:after:-top-8 data-over:after:rounded-full',
  'data-over:after:bg-bg-fill-brand data-over:after:px-6 data-over:after:text-xs data-over:after:text-text-primary-alt',
  "data-over:after:content-['+1']",
);
const picture = 'size-32 shrink-0 rounded-6';
const cartPanel = cn(listPanelClasses, 'flex w-[200px] shrink-0 flex-col gap-8 p-12', target);

// A child of `Shop.Cart`: `Shop.useRoot` reads the cart only inside the Root.
function CartLines() {
  const cart = Shop.useRoot(state => state.cart) ?? {};
  const lines = Object.entries(cart);
  const total = lines.reduce((sum, [key, count]) => sum + (MENU[key]?.price ?? 0) * count, 0);
  return (
    <>
      {lines.length ? (
        <ul className='flex flex-col gap-4 text-sm text-text-primary'>
          {lines.map(([key, count]) => (
            <li key={key} className='flex gap-4'>
              {MENU[key]?.name}
              <span className={hint}>× {count}</span>
              <span className='ms-auto tabular-nums'>
                {dollars((MENU[key]?.price ?? 0) * count)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={hint}>Drag something here.</p>
      )}
      <div className='mt-auto flex justify-between text-sm font-medium text-text-primary'>
        Total
        <span className='tabular-nums'>{dollars(total)}</span>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Album: a selection travels as one stack, with a count badge on the copy.

const PHOTOS: Record<string, { title: string; tint: string }> = {
  fog: { title: 'Morning fog', tint: 'bg-bg-light-primary' },
  harbor: { title: 'Harbor lights', tint: 'bg-bg-light-danger' },
  tide: { title: 'Tide pools', tint: 'bg-bg-light-success' },
  canyon: { title: 'Canyon trail', tint: 'bg-bg-light-warning' },
  cabin: { title: 'Lake cabin', tint: 'bg-bg-light-info' },
  flowers: { title: 'Wildflowers', tint: 'bg-bg-light-ai' },
  market: { title: 'Night market', tint: 'bg-bg-strong-ai' },
  ridge: { title: 'Snowy ridge', tint: 'bg-bg-light-info' },
};
const ALBUMS: Record<string, string> = {
  favorites: 'Favorites',
  trip: 'Road trip',
  family: 'Family',
};
const counted = (count: number) => `${count} ${count === 1 ? 'photo' : 'photos'}`;

interface RollOptions {
  onAlbumsChange?: (albums: Record<string, string[]>, details: ChangeDetails) => void;
}

interface RollState {
  albums: Record<string, string[]>;
  selected: string[];
  focused: string | null;
  dragging: string[];
  over: string | null;
}

const roll = definePrimitive({
  name: 'camera-roll',
  state: (_options: RollOptions): RollState => ({
    albums: { favorites: ['harbor'], trip: [], family: [] },
    selected: [],
    focused: null,
    dragging: [],
    over: null,
  }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    const roving = createRovingFocus(ctx, { key: 'focused', move: spatialMove() });
    const element = (key: string) =>
      [...ctx.parts()].find(part => part.slot === 'album' && part.key === key)?.el;
    let stop: (() => void) | undefined;
    ctx.onConnect(() => () => stop?.());
    const albumAt = (x: number, y: number) =>
      Object.keys(ALBUMS).find(album => within(element(album), x, y)) ?? null;
    const addTo = (
      album: string,
      keys: string[],
      details: { reason: 'drag' | 'item-press'; event?: Event },
    ) => {
      const { albums } = store.get();
      const has = albums[album] ?? [];
      const added = keys.filter(key => !has.includes(key));
      if (added.length && !change('albums', { ...albums, [album]: [...has, ...added] }, details)) {
        return;
      }
      store.set({ selected: store.get().selected.filter(key => !keys.includes(key)) });
      announce(
        added.length
          ? `${counted(added.length)} added to ${ALBUMS[album]}.`
          : `Already in ${ALBUMS[album]}.`,
      );
    };
    return {
      roving,
      toggle(key: string) {
        const { selected } = store.get();
        store.set({
          selected: selected.includes(key)
            ? selected.filter(other => other !== key)
            : [...selected, key],
        });
      },
      clear: () => store.set({ selected: [] }),
      press(album: string, event?: Event) {
        const { selected } = store.get();
        if (selected.length) addTo(album, selected, { reason: 'item-press', event });
        else announce('Select photos first.');
      },
      pointerdown(event: PointerEvent, key: string, el: HTMLElement) {
        if (event.button !== 0) return;
        const { selected } = store.get();
        const keys = selected.includes(key) ? selected : [key];
        let preview: DragPreview | undefined;
        stop?.();
        const release = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: () => {
            preview = bindDragPreview(el, { x: event.clientX, y: event.clientY });
            if (keys.length > 1) preview.el.setAttribute('data-drag-count', String(keys.length));
            store.set({ dragging: keys });
          },
          onMove: ({ x, y }) => {
            preview?.move(x, y);
            store.set({ over: albumAt(x, y) });
          },
          onEnd: (end, canceled) => {
            const { over } = store.get();
            stop?.();
            if (over && !canceled) addTo(over, keys, { reason: 'drag', event: end });
          },
        });
        stop = () => {
          release();
          preview?.remove();
          stop = undefined;
          if (preview) store.set({ dragging: [], over: null });
        };
      },
    };
  },
  slots: {
    root: {},
    photos: { role: 'listbox', attrs: () => ({ 'aria-multiselectable': true }) },
    photo: {
      role: 'option',
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'aria-label': PHOTOS[key]?.title,
          'aria-selected': state.selected.includes(key),
          tabIndex: view.api.roving.tabIndex(state.focused, key),
          'data-dragging': state.dragging.includes(key) || undefined,
          style: { touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        click: (_event, ctx) => ctx.api.toggle(String(ctx.key)),
        keydown: (event, ctx) => {
          if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault();
            ctx.api.toggle(String(ctx.key));
          } else if (event.key === 'Escape') {
            ctx.api.clear();
          } else {
            ctx.api.roving.keydown(event);
          }
        },
        pointerdown: (event, ctx) => ctx.api.pointerdown(event, String(ctx.key), ctx.el),
      },
      bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
    },
    album: {
      role: 'button',
      focus: 'native',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          type: 'button',
          'aria-label': state.selected.length
            ? `Add ${counted(state.selected.length)} to ${ALBUMS[key]}`
            : `${ALBUMS[key]}, ${counted(state.albums[key]?.length ?? 0)}`,
          'data-over': state.over === key || undefined,
        };
      },
      press: (ctx, event) => ctx.api.press(String(ctx.key), event),
    },
  },
});

const Roll = createParts(roll, { root: 'div', photos: 'div', photo: 'div', album: 'button' });

const photoTile = cn(
  focusRingClasses,
  'relative flex aspect-square cursor-pointer items-end justify-end rounded-8 p-4',
  'aria-selected:outline-2 aria-selected:outline-border-brand aria-selected:outline-solid [&>svg]:hidden aria-selected:[&>svg]:block',
  'data-dragging:opacity-40',
  lifted,
  // A stack of several: a count badge on the copy.
  'data-drag-count:after:absolute data-drag-count:after:-end-8 data-drag-count:after:-top-8',
  'data-drag-count:after:rounded-full data-drag-count:after:bg-bg-fill-brand data-drag-count:after:px-6',
  'data-drag-count:after:text-xs data-drag-count:after:text-text-primary-alt data-drag-count:after:content-[attr(data-drag-count)]',
);
const check = 'size-16 rounded-full bg-bg-fill-brand p-2 text-icon-primary-alt';
const albumButton = cn(outline, 'h-auto flex-1 flex-col items-start gap-2 py-8', target);

// A child of `Roll.Album`: `Roll.useRoot` reads the albums only inside the Root.
function AlbumCount({ album }: { album: string }) {
  const count = Roll.useRoot(state => state.albums[album]?.length) ?? 0;
  return <span className={hint}>{counted(count)}</span>;
}

const meta = {
  title: 'Behaviors/Examples/Behaviors/Drag and drop/bindDragPreview',
  component: Tagger.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Tagger.Root>;

export default meta;

/** Drag a file onto a folder, and a copy of its name follows the pointer. With the keyboard, focus a file, press Enter to pick it up, choose a folder with the arrow keys, and press Enter again to drop it. Escape cancels. */
export const Files: StoryFn<typeof meta> = () => (
  <Filing.Root className={cn(surface, 'flex-row')} data-testid='drag-preview-files'>
    <FilingPanes />
  </Filing.Root>
);

/** Drag a tag onto the note and release it when the note is highlighted. You can also focus a tag and press Enter to add it. */
export const Tags: StoryFn<typeof meta> = () => (
  <Tagger.Root
    className='flex w-[360px] max-w-full flex-col gap-12'
    data-testid='drag-preview-tags'
  >
    <div className='flex gap-4'>
      {['Urgent', 'Design', 'Later'].map(tag => (
        <Tagger.Tag key={tag} value={tag} className={tagButton}>
          {tag}
        </Tagger.Tag>
      ))}
    </div>
    <Tagger.Note aria-label='Note' className={note}>
      <span className={heading}>Launch plan</span>
      <NoteTags />
    </Tagger.Note>
  </Tagger.Root>
);

/** Drag something from the menu into the cart, and watch the copy change when it's over the cart. With the keyboard, press Add to cart. */
export const Cart: StoryFn<typeof meta> = () => (
  <Shop.Root className={cn(surface, 'w-[560px] flex-row')} data-testid='drag-preview-cart'>
    <ul aria-label='Bakery' className='flex min-w-0 flex-1 flex-col gap-6'>
      {Object.entries(MENU).map(([key, { name, price, tint }]) => (
        <li key={key} className='flex items-center gap-8'>
          <Shop.Product value={key} className={cn(product, 'min-w-0 flex-1')}>
            <span aria-hidden className={cn(picture, tint)} />
            {name}
            <span className={cn(hint, 'ms-auto')}>{dollars(price)}</span>
          </Shop.Product>
          <Shop.Add value={key} className={outline}>
            Add to cart
          </Shop.Add>
        </li>
      ))}
    </ul>
    <Shop.Cart className={cartPanel}>
      <div className='flex items-center justify-between'>
        <h3 className={heading}>Cart</h3>
        <Shop.Clear className={ghost}>Clear</Shop.Clear>
      </div>
      <CartLines />
    </Shop.Cart>
  </Shop.Root>
);

/** Click a few photos to select them, then drag one of them onto an album. With the keyboard, move between photos with the arrow keys and press Space to select. Then Tab to an album and press Enter. */
export const Album: StoryFn<typeof meta> = () => (
  <Roll.Root className={cn(surface, 'flex-col')} data-testid='drag-preview-album'>
    <Roll.Photos aria-label='Library' className='grid grid-cols-4 gap-8'>
      {Object.entries(PHOTOS).map(([key, { tint }]) => (
        <Roll.Photo key={key} value={key} className={cn(photoTile, tint)}>
          <Check aria-hidden className={check} />
        </Roll.Photo>
      ))}
    </Roll.Photos>
    <div role='group' aria-label='Albums' className='flex gap-8'>
      {Object.entries(ALBUMS).map(([key, name]) => (
        <Roll.Album key={key} value={key} className={albumButton}>
          <span className='flex items-center gap-6'>
            <Star aria-hidden />
            {name}
          </span>
          <AlbumCount album={key} />
        </Roll.Album>
      ))}
    </div>
  </Roll.Root>
);
