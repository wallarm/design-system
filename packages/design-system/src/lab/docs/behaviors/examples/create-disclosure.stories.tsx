import { useState } from 'react';

import {
  bindPanel,
  type ChangeDetails,
  createDisclosure,
  type DisclosureReason,
  definePrimitive,
  hiddenAttrs,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronDown } from '../../../../icons';
import { accordionTriggerRecipe, buttonBaseRecipe, buttonRecipe, cn } from '../../../../recipes';

// The primitive of the "createDisclosure" page, as the page writes it: a list of sections whose
// panels open and close through createDisclosure and animate through bindPanel.

interface SectionsOptions {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: ChangeDetails<DisclosureReason>) => void;
  /** Sections open independently. */
  multiple?: boolean;
  /** Single mode: the open section can be closed. */
  collapsible?: boolean;
}

interface SectionsState {
  /** The open sections. */
  value: string[];
  /** The sections whose panel is in the page: the open ones, and the closed ones still animating out. */
  shown: string[];
  /** Single and not collapsible: the open section's trigger can't close it. */
  locked: boolean;
}

const item = slotProps<{ value: string }>({ value: true });

const sections = definePrimitive({
  name: 'sections',
  state: (options: SectionsOptions): SectionsState => {
    const value = options.value ?? options.defaultValue ?? [];
    return { value, shown: value, locked: true };
  },
  sync: options => ({ locked: !options.multiple && !options.collapsible }),
  options: { value: 'list', multiple: 'boolean', collapsible: 'boolean' },
  api: ctx => {
    const disclosure = createDisclosure(ctx, {
      key: 'value',
      multiple: () => ctx.options().multiple ?? false,
      collapsible: () => ctx.options().collapsible ?? false,
    });
    // A find in page match shows its panel at once; a press animates it.
    let opening: 'instant' | 'animate' = 'animate';
    ctx.onConnect(() =>
      ctx.store.subscribe(() => {
        const { value, shown } = ctx.store.get();
        const added = value.filter(key => !shown.includes(key));
        if (added.length) ctx.store.set({ shown: [...shown, ...added] });
      }),
    );
    const toggle = (key: string, event?: Event) => {
      opening = 'animate';
      return disclosure.toggle(key, event);
    };
    const triggers = () => [...ctx.parts()].filter(part => part.slot === 'trigger');
    const bind = (el: HTMLElement, key: string) => {
      let mounted = false;
      const cleanup = bindPanel(el, {
        size: (panel, height) => panel.style.setProperty('--panel-height', height),
        isOpen: () => disclosure.isOpen(key),
        isExiting: () => !disclosure.isOpen(key) && ctx.store.get().shown.includes(key),
        isFindable: () => true,
        opening: () => (mounted ? opening : 'mount'),
        reveal: event => {
          opening = 'instant';
          disclosure.open(key, event, 'find-in-page');
        },
        trigger: () => triggers().find(part => part.key === key)?.el,
        subscribe: ctx.store.subscribe,
        settled: () => undefined,
        exited: () =>
          ctx.store.set({ shown: ctx.store.get().shown.filter(other => other !== key) }),
      });
      mounted = true;
      return cleanup;
    };
    return { disclosure, toggle, bind, keys: () => triggers().map(part => part.key) };
  },
  agent: {
    actions: {
      setValue: (api, value: string[]) => api.disclosure.set(value),
      open: (api, value: string) => api.disclosure.open(value),
      close: (api, value: string) => api.disclosure.close(value),
    },
  },
  slots: {
    root: {},
    trigger: {
      role: 'button',
      focus: 'native',
      props: item,
      attrs: (state, view) => {
        const key = String(view.key);
        const open = state.value.includes(key);
        return {
          type: 'button',
          id: view.id('trigger', key),
          'aria-controls': view.id('panel', key),
          'aria-expanded': open,
          'aria-disabled': (state.locked && open) || undefined,
        };
      },
      press: (ctx, event) => ctx.api.toggle(String(ctx.key), event),
    },
    panel: {
      role: 'region',
      props: item,
      attrs: (state, view) => {
        const key = String(view.key);
        const open = state.value.includes(key);
        return {
          id: view.id('panel', key),
          'aria-labelledby': view.id('trigger', key),
          ...hiddenAttrs(open || state.shown.includes(key), true),
          'data-open': open ? '' : undefined,
          'data-closed': open ? undefined : '',
        };
      },
      bind: (el, ctx) => ctx.api.bind(el, String(ctx.key)),
    },
    expandAll: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: ({ api }, event) => api.disclosure.open(api.keys(), event, 'trigger-press'),
    },
    collapseAll: {
      role: 'button',
      focus: 'native',
      attrs: () => ({ type: 'button' }),
      press: ({ api }, event) => api.disclosure.set([], event, 'trigger-press'),
    },
  },
});

const Sections = createParts(sections, {
  root: 'div',
  trigger: 'button',
  panel: 'div',
  expandAll: 'button',
  collapseAll: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Motion/createDisclosure',
  component: Sections.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Sections.Root>;

export default meta;

const SECTIONS = [
  {
    value: 'detection',
    title: 'Detection',
    text: 'Attacks are blocked in blocking mode. Requests from denylisted IPs never reach the app.',
  },
  {
    value: 'limits',
    title: 'Rate limits',
    text: 'At most 100 requests per minute from one IP. Each refused request gets an X-Request-Id.',
  },
  {
    value: 'alerts',
    title: 'Notifications',
    text: 'Alerts go to the on-call channel and to the security team by email.',
  },
];

// The DS Accordion look: `accordionTriggerRecipe` for the trigger. The panel animates bindPanel's
// `--panel-height`, not the DS keyframes, so it keeps its own classes.
const root = 'flex w-440 flex-col';
const row = 'border-b-1 border-border-primary last:border-b-0';
const trigger = cn(
  accordionTriggerRecipe({ variant: 'primary' }),
  'justify-between gap-8 text-sm font-medium aria-disabled:cursor-default',
);
const chevron = cn(
  'size-16 shrink-0 text-icon-secondary transition-transform duration-200 motion-reduce:transition-none',
  '[[aria-expanded=true]>&]:rotate-180',
);
// bindPanel writes --panel-height; the panel animates it from 0 on enter and to 0 on exit.
const panel = cn(
  'h-(--panel-height) overflow-hidden transition-[height] duration-200 ease-out',
  'data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none',
);
// Padding goes on an inner box: the panel's own height animates from 0.
const body = 'px-12 pb-12 pt-4 text-sm text-text-secondary';
const toolbar = 'flex gap-8';
const button = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const note = 'text-sm text-text-secondary';
const stack = 'flex w-440 flex-col gap-8';

/** Click Rate limits: it opens, Detection closes, and the line reads `Open: limits. Last change: trigger-press`. Click Rate limits again: it stays open, because one section is always open. Press Ctrl+F (Cmd+F) and search for X-Request-Id while Rate limits is closed: it opens at once, and the line ends with `find-in-page`. */
export const Single: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(['detection']);
  const [reason, setReason] = useState('none yet');
  const handleValueChange = (next: string[], details: ChangeDetails<DisclosureReason>) => {
    setValue(next);
    setReason(details.reason);
  };
  return (
    <div className={stack} data-testid='disclosure-single'>
      <Sections.Root className={root} value={value} onValueChange={handleValueChange}>
        {SECTIONS.map(section => (
          <div key={section.value} className={row}>
            <h3>
              <Sections.Trigger value={section.value} className={trigger}>
                {section.title}
                <ChevronDown className={chevron} />
              </Sections.Trigger>
            </h3>
            <Sections.Panel value={section.value} className={panel}>
              <p className={body}>{section.text}</p>
            </Sections.Panel>
          </div>
        ))}
      </Sections.Root>
      <output className={note}>
        Open: {value.join(', ') || 'none'}. Last change: {reason}
      </output>
    </div>
  );
};

/** Click Detection to open it, then click it again: it closes, and no section is open. Click Rate limits while Detection is open: Detection closes as Rate limits opens. */
export const Collapsible: StoryFn<typeof meta> = () => (
  <Sections.Root className={root} collapsible data-testid='disclosure-collapsible'>
    {SECTIONS.map(section => (
      <div key={section.value} className={row}>
        <h3>
          <Sections.Trigger value={section.value} className={trigger}>
            {section.title}
            <ChevronDown className={chevron} />
          </Sections.Trigger>
        </h3>
        <Sections.Panel value={section.value} className={panel}>
          <p className={body}>{section.text}</p>
        </Sections.Panel>
      </div>
    ))}
  </Sections.Root>
);

/** Click Detection and Rate limits: both stay open. Click Collapse all: every section closes in one change. Click Expand all: all three open. */
export const Multiple: StoryFn<typeof meta> = () => (
  <Sections.Root className={stack} multiple data-testid='disclosure-multiple'>
    <div className={toolbar}>
      <Sections.ExpandAll className={button}>Expand all</Sections.ExpandAll>
      <Sections.CollapseAll className={button}>Collapse all</Sections.CollapseAll>
    </div>
    <div className={root}>
      {SECTIONS.map(section => (
        <div key={section.value} className={row}>
          <h3>
            <Sections.Trigger value={section.value} className={trigger}>
              {section.title}
              <ChevronDown className={chevron} />
            </Sections.Trigger>
          </h3>
          <Sections.Panel value={section.value} className={panel}>
            <p className={body}>{section.text}</p>
          </Sections.Panel>
        </div>
      ))}
    </div>
  </Sections.Root>
);

// Rate limits has unsaved edits: any change that would close it is canceled.
const handleKeepLimits = (next: string[], details: ChangeDetails<DisclosureReason>) => {
  if (!next.includes('limits')) details.cancel();
};

/** Rate limits starts open with unsaved edits. Click Detection: it opens too. Click Rate limits: it stays open, because `onValueChange` cancels any change that closes it. */
export const KeepOpen: StoryFn<typeof meta> = () => (
  <Sections.Root
    className={root}
    multiple
    defaultValue={['limits']}
    onValueChange={handleKeepLimits}
    data-testid='disclosure-keep-open'
  >
    {SECTIONS.map(section => (
      <div key={section.value} className={row}>
        <h3>
          <Sections.Trigger value={section.value} className={trigger}>
            {section.title}
            <ChevronDown className={chevron} />
          </Sections.Trigger>
        </h3>
        <Sections.Panel value={section.value} className={panel}>
          <p className={body}>{section.text}</p>
        </Sections.Panel>
      </div>
    ))}
  </Sections.Root>
);
