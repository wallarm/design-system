// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// Drawing a connection from one port to another: wiring nodes in an editor, linking cards on a
// board, joining steps of a flow. A pointer drags a loose line out of a port and it snaps to the
// nearest port that can take it; let go there to connect. The keyboard starts from a port, arrows
// go to the nearest port that can take it in their direction, Enter connects and Escape lets go.
// The loose line lives in state, and the ports and the line paint it straight from the store, so
// it costs no render as it moves.
import { entry } from '../../kernel/store';
import type { PrimitiveContext, Store } from '../../kernel/types';
import { createDragSession } from '../drag-and-drop/drag';
import { nearestInDirection } from '../focus-and-keys/spatial';
import { paintStyle } from '../motion/paintStyle';
import { announce } from '../platform/announce';

/**
 * The connection being drawn: where it starts, the port it would land on, and its loose end in your units.
 * @stable
 */
type ConnectDraft = {
  from: string;
  to: string | null;
  x: number;
  y: number;
  keyboard: boolean;
};

/**
 * Why a connection was made: a pointer let go on a port, or a key.
 * @stable
 */
type ConnectReason = 'drag' | 'connect-key';

/**
 * What screen readers hear, by step.
 * @experimental
 */
type ConnectMessage =
  | { type: 'start'; from: string }
  | { type: 'target'; from: string; to: string }
  | { type: 'connect'; from: string; to: string }
  | { type: 'cancel'; from: string };

/**
 * The keys of `State` that can hold a `ConnectDraft`.
 * @internal
 */
type DraftKey<State> = {
  [K in keyof State]-?: State[K] extends ConnectDraft | null | undefined ? K : never;
}[keyof State] &
  string;

/**
 * How `createConnect` makes connections.
 * @experimental
 */
type ConnectOptions<State extends object, Draft extends string = DraftKey<State>> = {
  /**
   * The state key that holds the `ConnectDraft` while one is drawn. Start it at `null`. Paint it
   * with `bindPort` and `bindDraft`, so drawing renders nothing (UI SDK lists the key in `live`; we
   * have no `live`).
   */
  draft: Draft;
  /** Makes the connection and returns whether it went through. */
  connect: (from: string, to: string, details: { reason: ConnectReason; event?: Event }) => boolean;
  /** Whether `from` can connect to `to`. Defaults to any other port. */
  canConnect?: (from: string, to: string) => boolean;
  /** Turns a point on screen into your units, like a canvas viewport's `toCanvas`. Defaults to client pixels. */
  point?: (clientX: number, clientY: number) => { x: number; y: number };
  /** How near, in screen pixels, a pointer must come to a port to snap to it. Defaults to 28. */
  radius?: () => number;
  /** A port's name for screen readers. Defaults to its key. */
  label?: (key: string) => string;
  /** What screen readers hear. Defaults to English. */
  message?: (message: ConnectMessage, label: (key: string) => string) => string;
};

/**
 * The English messages `createConnect` announces unless you pass `message`.
 * @stable
 */
function connectMessage(message: ConnectMessage, label: (key: string) => string) {
  if (message.type === 'start') {
    return `Connecting from ${label(message.from)}. Arrows choose a port, Enter connects, Escape cancels.`;
  }
  if (message.type === 'target') return `To ${label(message.to)}.`;
  if (message.type === 'connect')
    return `Connected ${label(message.from)} to ${label(message.to)}.`;
  return 'Canceled.';
}

const arrows: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

const center = (el: Element) => {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

/**
 * Lets users connect ports by dragging from one to another or with the keyboard. Call it once in
 * `api`, keep it on the api, and bind the ports and the loose line:
 *
 * ```ts
 * port: {
 *   on: { pointerdown: (event, { el, api, props }) => api.connect.pointerdown(event, props.value, el) },
 *   bind: (el, { api, props }) => api.connect.bindPort(el, props.value),
 * },
 * draft: { bind: (el, { api }) => api.connect.bindDraft(el, draft => curve(from(draft), draft)) },
 * ```
 *
 * `start(port)` begins from the keyboard; send keys to `keydown` while `active()`. Port boxes are
 * read when a connection starts, so dragging measures nothing. UI SDK finds the ports by an option
 * `slot`; our kernel has no parts registry, so ports join with `bindPort`.
 * @stable
 */
function createConnect<
  State extends Partial<Record<Draft, ConnectDraft | null>>,
  Draft extends string = DraftKey<State>,
>(
  context: Pick<PrimitiveContext<unknown, State>, 'store' | 'onConnect'>,
  options: ConnectOptions<State, Draft>,
) {
  const { store } = context;
  const drafts: Store<Partial<Record<Draft, ConnectDraft | null>>> = store;
  const draftOf = (state: State) => state[options.draft];
  const draft = () => draftOf(store.get());
  const setDraft = (value: ConnectDraft | null) => drafts.set(entry(options.draft, value));
  const point = (x: number, y: number) => options.point?.(x, y) ?? { x, y };
  const label = (key: string) => options.label?.(key) ?? key;
  const say = (message: ConnectMessage) =>
    announce((options.message ?? connectMessage)(message, label), { priority: 'assertive' });
  const can = (from: string, to: string) => from !== to && (options.canConnect?.(from, to) ?? true);
  // UI SDK passes `onDestroy`; ours ends a running drag on each disconnect.
  const drags = createDragSession(cancel => context.onConnect(() => cancel));
  const registered = new Map<string, HTMLElement>();

  // Document order, as UI SDK's `elements` gives them: the first of two equally near ports wins.
  const ports = () =>
    [...registered]
      .filter(([, el]) => el.isConnected)
      .sort(([, a], [, b]) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      )
      .map(([key, el]) => ({ key, el }));
  const portEl = (key: string) => ports().find(port => port.key === key)?.el;

  const api = {
    /** Whether a connection is being drawn. */
    active() {
      return !!draft();
    },
    /** Starts a connection from a port with the keyboard. Returns whether it started. */
    start(from: string) {
      const el = portEl(from);
      if (!el || !ports().some(port => can(from, port.key))) return false;
      const at = center(el);
      setDraft({ from, to: null, ...point(at.x, at.y), keyboard: true });
      say({ type: 'start', from });
      return true;
    },
    /** Points the connection at a port, or at none. */
    target(to: string | null) {
      const current = draft();
      if (!current || (to && !can(current.from, to))) return false;
      const el = to ? portEl(to) : undefined;
      const at = el ? center(el) : undefined;
      setDraft({ ...current, to, ...(at ? point(at.x, at.y) : {}) });
      if (to) say({ type: 'target', from: current.from, to });
      return true;
    },
    /** Makes the connection the draft points at, and ends it. */
    commit(
      details: { reason: ConnectReason; event?: Event | undefined } = { reason: 'connect-key' },
    ) {
      const current = draft();
      setDraft(null);
      if (!current?.to) return false;
      const done = options.connect(current.from, current.to, details);
      if (done) say({ type: 'connect', from: current.from, to: current.to });
      return done;
    },
    /** Lets go of the connection without making it. */
    cancel() {
      const current = draft();
      drags.cancel();
      setDraft(null);
      if (current?.keyboard) say({ type: 'cancel', from: current.from });
    },
    /**
     * While connecting from the keyboard: arrows go to the nearest port that can take it in their
     * direction, Enter or Space connects, Escape and Tab let go. Returns whether it handled the key.
     */
    keydown(event: KeyboardEvent) {
      const current = draft();
      if (!current) return false;
      const direction = arrows[event.key];
      if (direction) {
        event.preventDefault();
        const all = ports();
        const fromEl = all.find(port => port.key === (current.to ?? current.from))?.el;
        if (!fromEl) return true;
        const candidates = all
          .filter(port => port.key !== current.to && can(current.from, port.key))
          .map(port => ({ key: port.key, rect: port.el.getBoundingClientRect() }));
        const next = nearestInDirection(fromEl.getBoundingClientRect(), candidates, direction);
        if (next) api.target(next);
        return true;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (current.to) api.commit({ reason: 'connect-key', event });
        return true;
      }
      if (event.key === 'Escape' || event.key === 'Tab') {
        if (event.key === 'Escape') event.preventDefault();
        api.cancel();
        return true;
      }
      return false;
    },
    /** Drags a loose line out of a port; letting go near a port that can take it connects. */
    pointerdown(event: PointerEvent, from: string, el: HTMLElement) {
      if (!drags.accepts(event)) return;
      event.preventDefault();
      event.stopPropagation();
      const radius = options.radius?.() ?? 28;
      const targets = ports()
        .filter(port => can(from, port.key))
        .map(port => ({ key: port.key, at: center(port.el) }));
      const nearest = (x: number, y: number) => {
        let best: { target: (typeof targets)[number]; distance: number } | undefined;
        for (const target of targets) {
          const distance = Math.hypot(target.at.x - x, target.at.y - y);
          if (distance <= radius && (!best || distance < best.distance)) {
            best = { target, distance };
          }
        }
        return best?.target;
      };
      setDraft({ from, to: null, ...point(event.clientX, event.clientY), keyboard: false });
      drags.start(el, event, {
        cancelOnEscape: true,
        onMove: ({ x, y }) => {
          const near = nearest(x, y);
          // Near a port, the loose end snaps onto it.
          setDraft({
            from,
            to: near?.key ?? null,
            ...(near ? point(near.at.x, near.at.y) : point(x, y)),
            keyboard: false,
          });
        },
        onEnd: (end, canceled) => {
          if (canceled) api.cancel();
          else api.commit({ reason: 'drag', event: end });
        },
      });
    },
    /** A port's part in the connection being drawn: `source`, `target`, `candidate`, or `undefined`. */
    role(state: State, key: string) {
      const current = draftOf(state);
      if (!current) return undefined;
      if (current.from === key) return 'source';
      if (current.to === key) return 'target';
      return can(current.from, key) ? 'candidate' : undefined;
    },
    /**
     * Makes `el` the port `key`, paints `data-connect` (its `role`) on it now and on each store
     * change, without a React render (UI SDK's port `live`), and `touch-action: none`, which UI
     * SDK's examples set on every port so a touch drags instead of scrolling. Call it from the port
     * slot's `bind`; returns the cleanup. Our addition, not in UI SDK.
     */
    bindPort(el: HTMLElement, key: string) {
      registered.set(key, el);
      const paint = () => {
        const role = api.role(store.get(), key);
        if (role) el.setAttribute('data-connect', role);
        else el.removeAttribute('data-connect');
      };
      paint();
      const unsubscribe = store.subscribe(paint);
      const unpaint = paintStyle(el, () => 'touch-action:none');
      return () => {
        unsubscribe();
        unpaint();
        if (registered.get(key) === el) registered.delete(key);
        el.removeAttribute('data-connect');
      };
    },
    /**
     * Paints the loose line's `d` attribute, `path(draft, state)`, now and on each store change,
     * without a React render, and `d=""` while none is drawn (UI SDK's draft `live`). Call it from
     * the line slot's `bind`; returns the cleanup, which removes `d`. Our addition, not in UI SDK.
     */
    bindDraft(el: Element, path: (draft: ConnectDraft, state: State) => string) {
      const paint = () => {
        const state = store.get();
        const current = draftOf(state);
        const d = current ? path(current, state) : '';
        if (el.getAttribute('d') !== d) el.setAttribute('d', d);
      };
      paint();
      const unsubscribe = store.subscribe(paint);
      return () => {
        unsubscribe();
        el.removeAttribute('d');
      };
    },
  };
  return api;
}

/**
 * What `createConnect` returns.
 * @experimental
 */
type Connect = ReturnType<typeof createConnect>;

export {
  type Connect,
  type ConnectDraft,
  type ConnectMessage,
  type ConnectOptions,
  type ConnectReason,
  connectMessage,
  createConnect,
};
