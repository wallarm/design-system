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
import { getInitialFocus } from '@zag-js/dom-query';
import { useTestId } from '../../utils/testId';
import { InstanceErrorBoundary } from './InstanceErrorBoundary';
import { OverlayInstanceContext, OverlayStoreContext } from './OverlayStoreContext';
import { reportOverlayError } from './overlayStore';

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

interface LazyBodyViewProps {
  /** Returns the lazy a new mount pins; the factory replaces it after a failed load. */
  getBody: () => ErasedBody;
  fallback: ReactNode;
  props: object;
  /** A framed panel: its frame is checked in development. */
  framed: boolean;
}

/**
 * At module scope on purpose: React Compiler moves a closure that captures nothing from its
 * component to module scope, so a closure in the component that `createLazyPart` returns would
 * lose the factory's variables. Everything per call arrives here as a prop.
 */
const LazyBodyView: FC<LazyBodyViewProps> = ({ getBody, fallback, props, framed }) => {
  // Pinned per mount, above its own Suspense: a failed lazy stays failed here and reaches the
  // boundary, even when the shell re-renders before React retries, instead of loading again. The
  // next open takes the replacement. State on purpose: React Compiler's memo of a plain
  // `getBody()` call behaves the same in tests, but a cache is not a guarantee.
  const [Body] = useState(getBody);
  const [revealed, setRevealed] = useState(false);
  // The dialog content the fallback was shown in: null after a warm open, which has no fallback,
  // and when the fallback is outside any dialog.
  const contentRef = useRef<HTMLElement | null>(null);
  const controller = useContext(OverlayInstanceContext);
  const store = useContext(OverlayStoreContext);
  // Outside a managed overlay there is no instance to read, so the hold never applies.
  const closing = controller !== null && !controller.rootProps.open;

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
  // zag focused a frame's own × (a header-first frame, or a hand split's shell).
  const handleReveal = () => {
    setRevealed(true);
    const content = contentRef.current;
    if (!content || document.activeElement !== content) return;
    const target = getInitialFocus({ root: content });
    if (!target || target === content) return;
    target.focus({ preventScroll: true });
    // As the trap does with a selectable input it focuses.
    if (target instanceof HTMLInputElement) target.select();
  };

  const handleError = (error: unknown) => {
    // The shell plays its exit over the fallback, and open() resolves undefined.
    controller?.close();
    // Outside the try: React Compiler bails out on `?.` and `??` inside one.
    const report = store?.reportError ?? reportOverlayError;
    // As the store's load errors: a throw from onError would reach the instance's boundary,
    // which drops the overlay mid-exit and calls onError again.
    try {
      report(error);
    } catch (thrown) {
      reportOverlayError(thrown);
    }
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
 * `framed` checks in development that the frame shows the fallback in a titled dialog content.
 */
export const createLazyPart = <Props extends object>(
  load: () => Promise<ComponentType<Props>>,
  renderFallback: (props: Props) => ReactNode,
  framed = false,
): LazyOverlayBody<Props> => {
  let loaded: ErasedBody | undefined;
  let loading: Promise<ErasedBody> | undefined;

  const loadOnce = (): Promise<ErasedBody> => {
    loading ??= new Promise<ComponentType<Props>>(resolve => resolve(load())).then(
      component => {
        loaded = component as unknown as ErasedBody;
        return loaded;
      },
      (error: unknown) => {
        // React.lazy keeps a rejection forever: the next mount takes a fresh one, which loads again.
        loading = undefined;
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
 * Splits a managed overlay below its header: the shell (root, content and header) renders at
 * once, and the heavy part below it loads behind `options.fallback`. Call it at module scope, in
 * the shell's module, with a loader that returns the component itself, as `defineOverlay` takes,
 * and render the result inside `DialogContent` or `DrawerContent`, after the header; it takes the
 * body's own props. A body that fails to load or render closes the overlay and reports to the
 * provider's `onError`. After a failed load the next open loads it again.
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
