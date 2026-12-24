// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From packages/react/src/token-input.tsx, on `createParts`. Ours: the root renders a `div` (the
// test-id base), the form input is a part of its own (as Combobox's), and no field context.
import {
  type ComponentType,
  createContext,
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
  type TokenInputInternals,
  type TokenInputOptions,
  type TokenInputState,
  tokenInput,
} from '../../../primitives/tokenInput/tokenInputPrimitive';
import { renderStaticHtml } from '../../../primitives/tokenInput/tokenInputView';
import type { Token as TextToken } from '../../../text/textEditor';
import {
  createPartSet,
  type PartInput,
  type PartSpec,
  type Parts,
  type PartsRoot,
  rawPart,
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
  Generated<E, TokenInputInternals>,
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

// The api only types the Root's `controller`: the other parts are the same under either.
type Generated<E extends TokenInputElements, A = TokenInputApi> = Parts<
  TokenInputOptions,
  E,
  TokenInputSlots,
  A
>;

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
/*! @__NO_SIDE_EFFECTS__ */ export function createTokenInputParts<E extends TokenInputElements>(
  elements: E,
): TokenInputParts<E> {
  const { parts, raw } = createPartSet(tokenInput, elements);
  const RootPart = raw.root;
  function Root(props: PartInput & { renderToken?: (token: TextToken) => ReactNode }) {
    const { renderToken, children, ...rest } = props;
    if (!RootPart) throw new Error('No TokenInput root');
    return (
      <RootPart {...rest}>
        {children}
        <Tokens renderToken={renderToken} />
      </RootPart>
    );
  }
  Root.displayName = parts.Root.displayName;
  const EditorPart = rawPart(raw, 'Editor');
  function Editor(props: PartInput) {
    const handle = useNearest(tokenInput);
    // The first value as markup. React never touches it again, and leaves anything typed into it
    // before hydration to the core.
    const [html] = useState(() => ({
      __html: handle ? renderStaticHtml(handle.instance.store.get().value) : '',
    }));
    // oxlint-disable-next-line react/no-danger -- the editor is contenteditable and owned by the core; renderStaticHtml escapes every label and type
    return <EditorPart {...props} dangerouslySetInnerHTML={html} suppressHydrationWarning />;
  }
  Editor.displayName = parts.Editor.displayName;
  const TokenPart = rawPart(raw, 'Token');
  function Token(props: PartInput) {
    return <TokenPart {...props} token={useTokenId(parts.Token.displayName ?? 'Token')} />;
  }
  Token.displayName = parts.Token.displayName;
  const TokenRemovePart = rawPart(raw, 'TokenRemove');
  function TokenRemove(props: PartInput) {
    const token = useTokenId(parts.TokenRemove.displayName ?? 'TokenRemove');
    return <TokenRemovePart {...props} token={token} />;
  }
  TokenRemove.displayName = parts.TokenRemove.displayName;
  return Object.assign({}, parts, {
    Root,
    Editor,
    Token,
    TokenRemove,
  });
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
