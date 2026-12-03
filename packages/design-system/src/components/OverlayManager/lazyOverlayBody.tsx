import {
  type ComponentType,
  type FC,
  lazy,
  type ReactNode,
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { getFirstTabbable, getInitialFocus, isFocusable } from '@zag-js/dom-query';
import { useTestId } from '../../utils/testId';
import { InstanceErrorBoundary } from './InstanceErrorBoundary';
import { OverlayInstanceContext, OverlayStoreContext } from './OverlayStoreContext';
import { type OverlayStore, reportOverlayError } from './overlayStore';

export interface LazyOverlayBodyOptions {
  /** Shown in place of the body while its code loads: a skeleton shaped like the body and footer. */
  fallback: ReactNode;
}

/** The part `lazyOverlayBody` returns: it takes the body's own props. */
export type LazyOverlayBody<Props> = FC<Props> & {
  /** Loads the code ahead of time and never rejects; an open after it renders the body at once. */
  preload: () => Promise<void>;
};

type ErasedBody = ComponentType<Record<string, unknown>>;

/** As React Aria's live announcer waits: long enough for a screen reader to see the new region. */
const ANNOUNCE_DELAY_MS = 100;

/** A Dialog's or Drawer's content node, found through the DOM: no Drawer context here. */
const DIALOG_CONTENT = '[role=dialog],[role=alertdialog]';

/** Framed parts that have warned, by their `getBody`: each warns once. */
const warnedParts = new WeakSet<object>();

/**
 * A frame's mistakes, checked a frame after its fallback mounts. zag sets `aria-labelledby` before
 * it looks for a title, and drops it only a frame after open, so the id must also resolve.
 */
const warnAboutFrame = (part: object, content: HTMLElement | null) => {
  const titleId = content?.getAttribute('aria-labelledby');
  if ((titleId && document.getElementById(titleId)) || warnedParts.has(part)) return;
  warnedParts.add(part);
  const mistake = content
    ? 'has no title while its code loads: give the skeleton a DrawerSkeleton title or a Dialog.Title'
    : "renders its skeleton outside DialogContent or DrawerContent: render the frame's children inside the content";
  // biome-ignore lint/suspicious/noConsole: dev-only misuse warning
  console.warn(`[OverlayManager] A framed overlay ${mistake}`);
};

interface LoadingStatusProps {
  /** Called from a layout effect with the status node, the fallback's first node; may clean up. */
  onMount: (status: HTMLElement) => (() => void) | undefined;
}

/**
 * A polite live region that mounts empty and says "Loading" a moment later. Screen readers speak a
 * region's changes, not the text it is created with, and the delay lets the dialog's own
 * announcement go first. No `aria-busy` here: on a live region it would hold the update back.
 */
const LoadingStatus: FC<LoadingStatusProps> = ({ onMount }) => {
  const testId = useTestId('loading');
  const [text, setText] = useState('');
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (ref.current) return onMount(ref.current);
  }, [onMount]);

  useEffect(() => {
    const timer = setTimeout(() => setText('Loading'), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <span ref={ref} role='status' className='sr-only' data-testid={testId}>
      {text}
    </span>
  );
};

LoadingStatus.displayName = 'LazyOverlayBodyLoadingStatus';

/** Commits with the body, never with the fallback: calls `onReveal` before the body is painted. */
const RevealSentinel: FC<{ onReveal: () => void }> = ({ onReveal }) => {
  useLayoutEffect(() => {
    onReveal();
  }, [onReveal]);
  return null;
};

RevealSentinel.displayName = 'LazyOverlayBodyRevealSentinel';

/**
 * While `active`, keeps its Suspense on the fallback for good. The promise is created per mount,
 * never module-wide, so React's listeners on it go with the part.
 */
const HoldWhileClosing: FC<{ active: boolean }> = ({ active }) => {
  const [never] = useState(() => new Promise<never>(() => undefined));
  if (active) throw never;
  return null;
};

HoldWhileClosing.displayName = 'LazyOverlayBodyHoldWhileClosing';

/**
 * Hands a part's failure to the provider's `onError`. Its throw goes to reportError, as the
 * store's load errors do: from the boundary it would reach the instance's boundary, which drops
 * the overlay mid-exit and calls onError again.
 */
const reportPartError = (store: OverlayStore | null, error: unknown) => {
  const report = store?.reportError ?? reportOverlayError;
  try {
    report(error);
  } catch (thrown) {
    reportOverlayError(thrown);
  }
};

interface LazyBodyViewProps {
  /** Returns the lazy a new mount pins; the factory replaces it after a failed load. */
  getBody: () => ErasedBody;
  /** The error each failed lazy rejected with. */
  failures: WeakMap<ErasedBody, unknown>;
  fallback: ReactNode;
  props: object;
  /** A framed panel: its frame is checked in development, and its focus handed off. */
  framed: boolean;
}

/**
 * At module scope on purpose: React Compiler moves a closure that captures nothing from its
 * component to module scope, so a closure in the component that `createLazyPart` returns would
 * lose the factory's variables. Everything per call arrives here as a prop.
 */
const LazyBodyView: FC<LazyBodyViewProps> = ({ getBody, failures, fallback, props, framed }) => {
  // Pinned per mount, above its own Suspense: a failed lazy stays failed here and reaches the
  // boundary, even when the shell re-renders before React retries, instead of loading again. The
  // next open takes the replacement. State on purpose: React Compiler's memo of a plain
  // `getBody()` call behaves the same in tests, but a cache is not a guarantee.
  const [Body] = useState(getBody);
  const [revealed, setRevealed] = useState(false);
  // The dialog content the fallback was shown in: null after a warm open, which has no fallback,
  // and when the fallback is outside any dialog.
  const contentRef = useRef<HTMLElement | null>(null);
  // Set once this mount has reported: onError is called once per instance.
  const reportedRef = useRef(false);
  const controller = useContext(OverlayInstanceContext);
  const store = useContext(OverlayStoreContext);
  const inOverlay = controller !== null;
  // Outside a managed overlay there is no instance to read, so the hold never applies.
  const closing = inOverlay && !controller.rootProps.open;

  // react-dom 19 holds the commit of a retry, a failed one included, until 300 ms after the
  // fallback appeared, so the boundary never sees a load that fails mid-exit when the instance is
  // removed before then. Reports it as the mount goes. A passive cleanup runs only on a real
  // unmount, and StrictMode replays it while the load is still pending. A render error in that
  // window is not known here: the next open renders the same code and reports it.
  useEffect(
    () => () => {
      if (!inOverlay || reportedRef.current || !failures.has(Body)) return;
      reportedRef.current = true;
      reportPartError(store, failures.get(Body));
    },
    [inOverlay, failures, Body, store],
  );

  const handleFallbackMount = (status: HTMLElement) => {
    const content = status.closest<HTMLElement>(DIALOG_CONTENT);
    contentRef.current = content;
    if (process.env.NODE_ENV !== 'production' && framed) {
      const check = requestAnimationFrame(() => warnAboutFrame(getBody, content));
      return () => cancelAnimationFrame(check);
    }
    return undefined;
  };

  // Nothing in a whole skeleton is tabbable, so zag's trap focused the content, and the trap applies
  // the initial focus only once. Moves it where a warm open puts it, unless the user moved it, or
  // zag focused a header-first frame's ×. A framed panel only: a hand split keeps its focus.
  const handleReveal = () => {
    setRevealed(true);
    const content = contentRef.current;
    if (!framed || !content || document.activeElement !== content) return;
    const initial = getInitialFocus({ root: content });
    // As the trap does: a data-autofocus element that cannot take focus, such as a disabled
    // field, gives way to the first tabbable one.
    const target = initial && isFocusable(initial) ? initial : getFirstTabbable(content);
    if (!target || target === content) return;
    target.focus({ preventScroll: true });
    // As the trap does with a selectable input it focuses.
    if (target instanceof HTMLInputElement) target.select();
  };

  const handleError = (error: unknown) => {
    // The shell plays its exit over the fallback, and open() resolves undefined.
    controller?.close();
    if (reportedRef.current) return;
    reportedRef.current = true;
    reportPartError(store, error);
  };

  // A body that arrives once its overlay is closing never shows: the hold keeps the fallback on
  // screen until the instance is removed, and a body that was on screen stays through the exit.
  // The body renders first, so a failed load still throws into the boundary, the only reporter.
  const body = (
    <>
      <Body {...props} />
      <RevealSentinel onReveal={handleReveal} />
      <HoldWhileClosing active={closing && !revealed} />
    </>
  );

  // The boundary sits inside the Suspense, so it handles only the body's own errors: a fallback
  // that throws goes to the overlay's boundary, as any render error, and is not rendered again.
  // Outside a managed overlay, a failure goes up to the app's error boundary.
  return (
    <Suspense
      fallback={
        <>
          <LoadingStatus onMount={handleFallbackMount} />
          {fallback}
        </>
      }
    >
      {controller ? (
        <InstanceErrorBoundary fallback={fallback} onError={handleError}>
          {body}
        </InstanceErrorBoundary>
      ) : (
        body
      )}
    </Suspense>
  );
};

LazyBodyView.displayName = 'LazyOverlayBodyView';

/**
 * The machinery of `lazyOverlayBody` and of a framed overlay's panel: one `React.lazy` per call,
 * replaced after a failed load, shown behind `renderFallback(props)` while its code loads.
 * `framed` moves focus into the panel when it arrives, and checks in development that the frame
 * shows the fallback in a titled dialog content.
 */
export const createLazyPart = <Props extends object>(
  load: () => Promise<ComponentType<Props>>,
  renderFallback: (props: Props) => ReactNode,
  framed = false,
): LazyOverlayBody<Props> => {
  let loaded: ErasedBody | undefined;
  let loading: Promise<ErasedBody> | undefined;
  const failures = new WeakMap<ErasedBody, unknown>();

  const loadOnce = (): Promise<ErasedBody> => {
    loading ??= new Promise<ComponentType<Props>>(resolve => resolve(load())).then(
      component => {
        loaded = component as unknown as ErasedBody;
        return loaded;
      },
      (error: unknown) => {
        // React.lazy keeps a rejection forever: the next mount takes a fresh one, which loads again.
        loading = undefined;
        failures.set(current, error);
        current = createBody();
        throw error;
      },
    );
    return loading;
  };

  const createBody = (): ErasedBody =>
    lazy(() => {
      const component = loaded;
      if (!component) return loadOnce().then(body => ({ default: body }));
      // React.lazy calls `then` at once and reads the result right after (lazyInitializer in
      // React 18.3 and 19), so a thenable that calls back synchronously renders without suspending.
      const resolved = {
        then: (resolve: (module: { default: ErasedBody }) => void) =>
          resolve({ default: component }),
      };
      return resolved as unknown as Promise<{ default: ErasedBody }>;
    });

  let current = createBody();
  const getBody = () => current;

  // No closures in here: see LazyBodyView.
  const LazyPart = (props: Props) => (
    <LazyBodyView
      getBody={getBody}
      failures={failures}
      fallback={renderFallback(props)}
      props={props}
      framed={framed}
    />
  );
  const preload = () =>
    loadOnce().then(
      () => undefined,
      () => undefined,
    );
  return Object.assign(LazyPart, { preload, displayName: 'LazyOverlayBody' });
};

/**
 * Splits a router-owned (controlled) `Dialog` or `Drawer` below its header: the root, the content
 * and the header render at once, and the heavy part below the header loads behind
 * `options.fallback`. Call it at module scope with a loader that returns the component itself, as
 * `defineOverlay` takes, and render the result inside `DialogContent` or `DrawerContent`, after
 * the header; it takes the body's own props. A part that fails to load or render goes up to the
 * app's error boundary, and after a failed load the next mount loads it again. Inside a managed
 * overlay, declare a frame instead (`defineOverlay(load, { frame, skeleton })`): a part that fails
 * there closes the managed overlay and reports to the provider's `onError`.
 */
export const lazyOverlayBody = <Props extends object>(
  load: () => Promise<
    ComponentType<Props> & { readonly _result?: 'return the component itself, never React.lazy' }
  >,
  options: LazyOverlayBodyOptions,
): LazyOverlayBody<Props> => {
  const { fallback } = options;
  return createLazyPart<Props>(load, () => fallback);
};
