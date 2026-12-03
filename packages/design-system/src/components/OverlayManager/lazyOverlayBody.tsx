import {
  type ComponentType,
  type FC,
  lazy,
  type ReactNode,
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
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

/**
 * A polite live region that mounts empty and says "Loading" a moment later. Screen readers speak a
 * region's changes, not the text it is created with, and the delay lets the dialog's own
 * announcement go first. No `aria-busy` here: on a live region it would hold the update back.
 */
const LoadingStatus: FC = () => {
  const testId = useTestId('loading');
  const [text, setText] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setText('Loading'), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <span role='status' className='sr-only' data-testid={testId}>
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
}

/**
 * At module scope on purpose: React Compiler moves a closure that captures nothing from its
 * component to module scope, so a closure in the component that `createLazyPart` returns would
 * lose the factory's variables. Everything per call arrives here as a prop.
 */
const LazyBodyView: FC<LazyBodyViewProps> = ({ getBody, fallback, props }) => {
  // Pinned per mount, above its own Suspense: a failed lazy stays failed here and reaches the
  // boundary, even when the shell re-renders before React retries, instead of loading again. The
  // next open takes the replacement. State on purpose: React Compiler's memo of a plain
  // `getBody()` call behaves the same in tests, but a cache is not a guarantee.
  const [Body] = useState(getBody);
  const [revealed, setRevealed] = useState(false);
  const controller = useContext(OverlayInstanceContext);
  const store = useContext(OverlayStoreContext);
  // Outside a managed overlay there is no instance to read, so the hold never applies.
  const closing = controller !== null && !controller.rootProps.open;

  const handleReveal = () => setRevealed(true);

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
          <LoadingStatus />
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
 */
export const createLazyPart = <Props extends object>(
  load: () => Promise<ComponentType<Props>>,
  renderFallback: (props: Props) => ReactNode,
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
    <LazyBodyView getBody={getBody} fallback={renderFallback(props)} props={props} />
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
