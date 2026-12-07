// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/react/src/token-input.tsx, on `createParts`. Ours: the root renders a `div` (the
// test-id base), the form input is a part of its own (as Combobox's), and no field context.
import {
  type ComponentType,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import { devError } from '#dev';
import type { ForwardableOptions } from '../../../kernel/types';
import {
  type TokenInputApi,
  type TokenInputOptions,
  type TokenInputState,
  tokenInput,
} from '../../../primitives/tokenInput/tokenInputPrimitive';
import { renderStaticHtml } from '../../../primitives/tokenInput/tokenInputView';
import type { Token as TextToken } from '../../../text/textEditor';
import {
  createParts,
  type PartSpec,
  type Parts,
  type PartsRoot,
  useNearest,
} from '../../createParts';

type TokenInputSlots = (typeof tokenInput)['config']['slots'];

/**
 * Each part's element; a `{ as, slot }` keeps a styled component's own `data-slot`.
 * @experimental
 */
export type TokenInputElements = { [K in keyof TokenInputSlots]: PartSpec };

/**
 * The parts `createTokenInputParts` returns. `Root` also takes `renderToken`: each token's content,
 * usually a `Token`; without it, tokens show their label.
 * @experimental
 */
export type TokenInputParts<E extends TokenInputElements> = Omit<
  Generated<E>,
  'Root' | 'Token' | 'TokenRemove'
> & {
  Root: ComponentType<
    PropsAt<Generated<E>, 'Root'> &
      ForwardableOptions<{
        /** Renders a token's content, usually a `Token`. Without it, tokens show their label. */
        renderToken?: (token: TextToken) => ReactNode;
      }>
  >;
  Token: ComponentType<Omit<PropsAt<Generated<E>, 'Token'>, 'token'>>;
  TokenRemove: ComponentType<Omit<PropsAt<Generated<E>, 'TokenRemove'>, 'token'>>;
} & PartsRoot<TokenInputState, TokenInputApi>;

type PropsAt<G, K extends string> = G extends Record<K, ComponentType<infer P>> ? P : never;

type Generated<E extends TokenInputElements> = Parts<
  TokenInputOptions,
  E,
  TokenInputSlots,
  TokenInputApi
>;

type Inner = (props: Record<string, unknown>) => ReactElement | null;

// The token whose content renders here: `Token` and `TokenRemove` read it.
const TokenContext = createContext<string | null>(null);

function useTokenId(part: string) {
  const id = useContext(TokenContext);
  if (!id) throw devError('WDS-B024', `[behaviors] <${part}> must be used inside renderToken.`);
  return id;
}

// Each token's content, rendered into its host in the editor.
function Tokens({ renderToken }: { renderToken?: ((token: TextToken) => ReactNode) | undefined }) {
  // The hosts are elements the editor holds, read from the instance on each store change: the
  // compiler would keep the first render's read, the api never changing.
  'use no memo';
  const handle = useNearest(tokenInput);
  const custom = !!renderToken;
  useLayoutEffect(() => handle?.api.internal.setCustom(custom), [handle, custom]);
  const store = handle?.instance.store;
  const subscribe = store?.subscribe ?? noSubscribe;
  const read = () => store?.get();
  useSyncExternalStore(subscribe, read, read);
  if (!handle || !renderToken) return null;
  return handle.api.internal
    .hosts()
    .map(({ id, token, host }) =>
      createPortal(<TokenContext value={id}>{renderToken(token)}</TokenContext>, host, id),
    );
}
const noSubscribe = () => () => undefined;

/**
 * Token input parts on the kernel `tokenInput` primitive. `Editor` renders the first value as
 * markup, so a server render shows it; the core owns its content after that.
 * @experimental
 */
export function createTokenInputParts<E extends TokenInputElements>(
  elements: E,
): TokenInputParts<E> {
  const parts = createParts(tokenInput, elements);
  const RootPart = parts.Root as unknown as Inner;
  function Root(
    props: Record<string, unknown> & { renderToken?: (token: TextToken) => ReactNode },
  ) {
    const { renderToken, children, ...rest } = props;
    return (
      <RootPart {...rest}>
        {children as ReactNode}
        <Tokens renderToken={renderToken} />
      </RootPart>
    );
  }
  Root.displayName = parts.Root.displayName;
  const EditorPart = parts.Editor as unknown as Inner;
  function Editor(props: Record<string, unknown>) {
    const handle = useNearest(tokenInput);
    // The first value as markup. React never touches it again, and leaves anything typed into it
    // before hydration to the core.
    const [html] = useState(() => ({
      __html: handle
        ? renderStaticHtml(handle.instance.store.get().value, handle.api.internal.describe)
        : '',
    }));
    // biome-ignore lint/security/noDangerouslySetInnerHtml: renderStaticHtml escapes every label and type
    return <EditorPart {...props} dangerouslySetInnerHTML={html} suppressHydrationWarning />;
  }
  Editor.displayName = parts.Editor.displayName;
  const TokenPart = parts.Token as unknown as Inner;
  function Token(props: Record<string, unknown>) {
    return <TokenPart {...props} token={useTokenId(parts.Token.displayName ?? 'Token')} />;
  }
  Token.displayName = parts.Token.displayName;
  const TokenRemovePart = parts.TokenRemove as unknown as Inner;
  function TokenRemove(props: Record<string, unknown>) {
    const token = useTokenId(parts.TokenRemove.displayName ?? 'TokenRemove');
    return <TokenRemovePart {...props} token={token} />;
  }
  TokenRemove.displayName = parts.TokenRemove.displayName;
  return Object.assign({}, parts, {
    Root,
    Editor,
    Token,
    TokenRemove,
  }) as unknown as TokenInputParts<E>;
}

const parts = createTokenInputParts({
  root: 'div',
  editor: 'div',
  token: 'span',
  'token-remove': 'span',
  'form-input': 'textarea',
});

/**
 * Unstyled TokenInput parts on the behaviors kernel; published from `./react` as
 * `TokenInput<Part>`. Pass `renderToken` to `Root` to render each token's content (a `Token`, with
 * a `TokenRemove`), style the `Editor` and show its placeholder with `data-empty`; render a
 * `FormInput` for a `name` to submit.
 * @experimental
 */
export const { Root, Editor, Token, TokenRemove, FormInput } = parts;
/**
 * `select(state, api)` of the enclosing TokenInput Root (e.g. its `value`).
 * @experimental
 */
export const useTokenInputState = parts.useRoot;
