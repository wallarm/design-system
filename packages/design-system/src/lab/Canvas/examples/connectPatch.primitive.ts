// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import {
  type ChangeDetails,
  type ConnectDraft,
  type ConnectReason,
  connectMessage,
  createChange,
  createConnect,
  definePrimitive,
  paintStyle,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import { edgePath } from '../edgePath';

export interface Cable {
  from: string;
  to: string;
}

export interface BayState {
  cables: Cable[];
  drawing: ConnectDraft | null;
}

export interface BayOptions {
  onCablesChange?: (cables: Cable[], details: ChangeDetails<ConnectReason>) => void;
}

export const sources = ['mic', 'guitar', 'synth'];
export const channels = ['ch1', 'ch2', 'ch3'];
export const names: Record<string, string> = {
  mic: 'Mic',
  guitar: 'Guitar',
  synth: 'Synth',
  ch1: 'Channel 1',
  ch2: 'Channel 2',
  ch3: 'Channel 3',
};

function jack(port: string) {
  const source = sources.includes(port);
  const row = (source ? sources : channels).indexOf(port);
  return { x: source ? 104 : 184, y: 20 + row * 48 };
}

/**
 * Places a jack where `jack` says (UI SDK sets it in `attrs().style`; our attrs carry no style).
 * Returns the cleanup, which removes it.
 */
function placeJack(el: HTMLElement, port: string) {
  const { x, y } = jack(port);
  return paintStyle(el, () => `left:${x}px;top:${y}px`);
}

/**
 * UI SDK's `connect-patch` example: a patch bay where a source's jack is dragged to a channel's
 * (snapping within 48 px) to patch it, and again to unpatch it; or a source is focused and Enter
 * starts a cable from it. The actions patch from code. The loose cable and the jacks' roles are
 * painted in `bind`, so drawing renders nothing.
 */
export const bay = definePrimitive({
  name: 'bay',
  state: (_options: BayOptions): BayState => ({ cables: [], drawing: null }),
  api: ctx => {
    const { store } = ctx;
    const change = createChange(ctx);
    // UI SDK reads the root with `context.element('root')`; our kernel has none, so the root holds it.
    let root: HTMLElement | null = null;
    const connect = createConnect<BayState>(ctx, {
      draft: 'drawing',
      canConnect: (from, to) => sources.includes(from) && channels.includes(to),
      point: (clientX, clientY) => {
        const box = root?.getBoundingClientRect();
        return { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) };
      },
      radius: () => 48,
      label: port => names[port] ?? port,
      message: (message, label) =>
        message.type === 'connect'
          ? `${label(message.from)} into ${label(message.to)}.`
          : connectMessage(message, label),
      connect: (from, to, details) => {
        const { cables } = store.get();
        const patched = cables.some(cable => cable.from === from && cable.to === to);
        const next = patched
          ? cables.filter(cable => cable.from !== from || cable.to !== to)
          : [...cables, { from, to }];
        return change('cables', next, details);
      },
    });
    return {
      connect,
      holdRoot(el: HTMLElement) {
        root = el;
        return () => {
          root = null;
        };
      },
      sourceKeydown(event: KeyboardEvent, source: string) {
        if (connect.keydown(event)) return;
        if (event.key !== 'Enter') return;
        event.preventDefault();
        connect.start(source);
      },
      act(action: string) {
        if (action === 'cancel') {
          if (connect.active()) connect.cancel();
          return;
        }
        const [from = '', to = ''] = action.split('-');
        if (connect.start(from)) {
          connect.target(to);
          connect.commit({ reason: 'connect-key' });
        }
      },
    };
  },
  slots: {
    root: { bind: (el, { api }) => api.holdRoot(el) },
    source: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { props }) => {
        const into = state.cables
          .filter(cable => cable.from === props.value)
          .map(cable => names[cable.to]);
        return {
          type: 'button',
          'aria-description': into.length ? `Into ${into.join(', ')}.` : undefined,
        };
      },
      on: { keydown: (event, { api, props }) => api.sourceKeydown(event, props.value) },
    },
    jack: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ 'aria-hidden': 'true' }),
      on: {
        pointerdown: (event, { el, api, props }) => api.connect.pointerdown(event, props.value, el),
      },
      bind: (el, { api, props }) => {
        const unplace = placeJack(el, props.value);
        const unbind = api.connect.bindPort(el, props.value);
        return () => {
          unbind();
          unplace();
        };
      },
    },
    cable: {
      props: slotProps<{ value: string; from: string; to: string }>({
        value: true,
        from: true,
        to: true,
      }),
      attrs: (_state, { props }) => ({ d: edgePath(jack(props.from), jack(props.to)).d }),
    },
    draft: {
      bind: (el, { api }) =>
        api.connect.bindDraft(
          el,
          draft => edgePath(jack(draft.from), draft.to ? jack(draft.to) : draft).d,
        ),
    },
    action: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ type: 'button' }),
      press: ({ api, props }) => api.act(props.value),
    },
  },
});

export const {
  Root: Bay,
  Source: BaySource,
  Jack: BayJack,
  Cable: BayCable,
  Draft: BayDraft,
  Action: BayAction,
} = createParts(bay, {
  root: 'div',
  source: 'button',
  jack: 'span',
  cable: 'path',
  draft: 'path',
  action: 'button',
});
