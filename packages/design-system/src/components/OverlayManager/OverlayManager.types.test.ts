// Typechecked by tsconfig.typetest.json (part of `pnpm typecheck`). Rstest runs it as a file with no tests.
// Every @ts-expect-error must be used by a real error, or tsc reports an unused directive.
// It imports from the public entry, so every type it names is pinned as exported.
import { type ComponentProps, createElement, lazy } from 'react';
import {
  type DefineOverlayOptions,
  defineOverlay,
  type LazyOverlayBody,
  lazyOverlayBody,
  type OverlayController,
  type OverlayDefinition,
  type OverlayFrameProps,
  type OverlayGuard,
  type OverlayOpenArgs,
  type OverlayPayload,
  type OverlayProps,
  type OverlayProvider,
  type OverlayResult,
  type OverlayScope,
  type OverlayScopeProps,
  useOverlay,
  useOverlayGuard,
} from './index';

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

interface DeleteProps extends OverlayProps<boolean> {
  userId: string;
  userName: string;
}
interface FilterProps extends OverlayProps {
  query?: string;
}
type PolicyProps = OverlayProps<boolean> &
  ({ mode: 'create' } | { mode: 'edit'; policyId: string });
type ModeProps = OverlayProps<boolean> & ({ mode?: 'create' } | { mode: 'edit'; policyId: string });

export type TypeCases = [
  Expect<Equal<OverlayPayload<DeleteProps>, { userId: string; userName: string }>>,
  Expect<Equal<OverlayResult<DeleteProps>, boolean>>,
  Expect<Equal<OverlayResult<OverlayProps>, void>>,
  Expect<Equal<OverlayOpenArgs<OverlayPayload<OverlayProps>>, []>>,
  Expect<Equal<OverlayOpenArgs<OverlayPayload<FilterProps>>, [payload?: { query?: string }]>>,
  Expect<
    Equal<
      OverlayOpenArgs<OverlayPayload<DeleteProps>>,
      [payload: { userId: string; userName: string }]
    >
  >,
  Expect<
    Equal<OverlayPayload<PolicyProps>, { mode: 'create' } | { mode: 'edit'; policyId: string }>
  >,
  // One union member needs no keys, so the payload is optional.
  Expect<
    Equal<
      OverlayOpenArgs<OverlayPayload<ModeProps>>,
      [payload?: { mode?: 'create' } | { mode: 'edit'; policyId: string }]
    >
  >,
];

export const DeleteDialog = ({ controller }: DeleteProps) => {
  // @ts-expect-error close takes the overlay's result type
  controller.close('yes');
  return null;
};
// A guard hook shared by overlays with different results, as core-frontend's
// useUnsavedChangesGuard is, takes any overlay's controller.
const leaveWithoutSaving = (controller: OverlayController<unknown>) => controller.close();
export const SharedGuardCases = (
  deleting: OverlayController<boolean>,
  editing: OverlayController,
) => {
  leaveWithoutSaving(deleting);
  leaveWithoutSaving(editing);
};
export const DeleteOverlay = defineOverlay(async () => DeleteDialog);
export const PolicyOverlay = defineOverlay(async () => (_: PolicyProps) => null);

export type DefinitionCases = [
  Expect<
    Equal<typeof DeleteOverlay, OverlayDefinition<{ userId: string; userName: string }, boolean>>
  >,
  // The helpers also take a definition, as a column builder that imports it would write them.
  Expect<Equal<OverlayPayload<typeof DeleteOverlay>, { userId: string; userName: string }>>,
  Expect<Equal<OverlayResult<typeof DeleteOverlay>, boolean>>,
  // The loader, then the optional frame and skeleton: the component check sits on the loader's
  // return type, so a wrong component fails with the rule, not with an argument count.
  Expect<Equal<Parameters<typeof defineOverlay>['length'], 1 | 2>>,
];

// A framed overlay: Props come from the loader alone, and type an inline frame and skeleton.
export const FramedDeleteOverlay = defineOverlay(async () => DeleteDialog, {
  frame: props => true satisfies Expect<Equal<typeof props, OverlayFrameProps<DeleteProps>>>,
  skeleton: props => true satisfies Expect<Equal<typeof props, DeleteProps>>,
});
// A discriminated-union payload without `children` takes a frame, and its skeleton narrows it.
export const FramedPolicyOverlay = defineOverlay(async () => (_: PolicyProps) => null, {
  frame: ({ children }) => children,
  skeleton: props => (props.mode === 'edit' ? props.policyId : null),
});

interface NoticeProps extends OverlayProps {
  children: string;
}
const NoticeDialog = (_: NoticeProps) => null;
type NoticeModeProps = OverlayProps &
  ({ mode: 'text'; text: string } | { mode: 'slot'; children: string });
const NoticeModeDialog = (_: NoticeModeProps) => null;

export type FrameCases = [
  Expect<
    Equal<
      typeof FramedDeleteOverlay,
      OverlayDefinition<{ userId: string; userName: string }, boolean>
    >
  >,
  Expect<
    Equal<
      OverlayPayload<typeof FramedPolicyOverlay>,
      { mode: 'create' } | { mode: 'edit'; policyId: string }
    >
  >,
  // The options of an overlay with `children` name the rule, which tsc prints.
  Expect<
    Equal<
      DefineOverlayOptions<NoticeProps>,
      { readonly '~error': 'a framed overlay reserves children for the frame' }
    >
  >,
];

defineOverlay(async () => DeleteDialog, {
  // @ts-expect-error the frame needs a prop the overlay does not have
  frame: (_: OverlayFrameProps<DeleteProps & { teamId: string }>) => null,
  skeleton: () => null,
});
defineOverlay(async () => DeleteDialog, {
  frame: ({ children }) => children,
  // @ts-expect-error the skeleton asks for a prop the overlay does not have
  skeleton: (_: { teamId: string }) => null,
});
// @ts-expect-error a framed overlay reserves children for the frame
defineOverlay(async () => NoticeDialog, { frame: () => null, skeleton: () => null });
// @ts-expect-error even when only one member of a union payload has it
defineOverlay(async () => NoticeModeDialog, { frame: () => null, skeleton: () => null });
// Without a frame, children is a prop like any other.
export const NoticeOverlay = defineOverlay(async () => NoticeDialog);

const NotAnOverlay = ({ userId }: { userId: string }) => userId;
// @ts-expect-error a component without the `controller` prop
defineOverlay(async () => NotAnOverlay);
// @ts-expect-error a framed panel without `controller`: the rule holds with a frame too
defineOverlay(async () => NotAnOverlay, {
  frame: ({ children }) => children,
  skeleton: () => null,
});
// @ts-expect-error return the component itself, never React.lazy
defineOverlay(async () => lazy(async () => ({ default: DeleteDialog })));
// @ts-expect-error a component that takes no props has no `controller` either
defineOverlay(async () => () => null);
// @ts-expect-error optional props only, such as a legacy dialog's `title?`, still lack `controller`
defineOverlay(async () => (_: { title?: string }) => null);
// @ts-expect-error a `key` prop never reaches a component: React takes it
defineOverlay(async () => (_: OverlayProps & { key: string }) => null);

const NoPayloadOverlay = defineOverlay(async () => (_: OverlayProps<boolean>) => null);

const EditBody = (_: { userId: string }) => null;
export const EditBodyPart = lazyOverlayBody(async () => EditBody, { fallback: null });

export type LazyBodyCases = [
  Expect<Equal<typeof EditBodyPart, LazyOverlayBody<{ userId: string }>>>,
  // Exactly the body's props: the fallback is an option of the factory, not a prop of the part.
  Expect<Equal<ComponentProps<typeof EditBodyPart>, { userId: string }>>,
  // The loader's check names the rule, which tsc prints for a React.lazy result.
  Expect<
    Equal<
      Awaited<ReturnType<Parameters<typeof lazyOverlayBody<{ userId: string }>>[0]>>['_result'],
      'return the component itself, never React.lazy' | undefined
    >
  >,
];

createElement(EditBodyPart, { userId: '1' });
// @ts-expect-error the body's own props are required
createElement(EditBodyPart, {});
// @ts-expect-error and keep their types
createElement(EditBodyPart, { userId: 1 });
// A body's own `fallback` prop is just a prop: the part requires it and passes it through.
const NoticeBodyPart = lazyOverlayBody(async () => (_: { fallback: string }) => null, {
  fallback: null,
});
createElement(NoticeBodyPart, { fallback: 'No notices yet' });
// @ts-expect-error the body's `fallback` prop is required like any other
createElement(NoticeBodyPart, {});
// Never called: Rstest runs this file, and the factory reads its options when it is called.
export const MissingOptionsCase = () => [
  // @ts-expect-error the skeleton is required: lazyOverlayBody(load, { fallback })
  lazyOverlayBody(async () => EditBody),
  // @ts-expect-error the skeleton is required in the options too
  lazyOverlayBody(async () => EditBody, {}),
];
// @ts-expect-error return the body component itself, never React.lazy
lazyOverlayBody(async () => lazy(async () => ({ default: EditBody })), { fallback: null });

export const CallSites = () => {
  const del = useOverlay(DeleteOverlay);
  const none = useOverlay(NoPayloadOverlay);
  const policy = useOverlay(PolicyOverlay);
  const handle = async () => {
    // @ts-expect-error missing required payload
    await del.open();
    // @ts-expect-error wrong payload type
    await del.open({ userId: 1, userName: 'x' });
    // @ts-expect-error excess payload key
    await del.open({ userId: '1', userName: 'x', extra: true });
    // @ts-expect-error payload for an overlay without payload props
    await none.open({ userId: '1' });
    // @ts-expect-error the result can be undefined (dismissed)
    const deleted: boolean = await del.open({ userId: '1', userName: 'x' });
    // @ts-expect-error the edit member needs its id
    await policy.open({ mode: 'edit' });
    await none.open();
    await policy.open({ mode: 'create' });
    return deleted;
  };
  // @ts-expect-error a component is not a definition
  useOverlay(DeleteDialog);
  // @ts-expect-error an object that merely has preload(), such as a mock, is not one either
  useOverlay({ preload: async () => undefined });
  // @ts-expect-error a lazy part is not a definition
  useOverlay(EditBodyPart);
  return handle;
};

export type GuardTypeCases = [Expect<Equal<Parameters<typeof useOverlayGuard>, [OverlayGuard]>>];

/** In a component inside the overlay, as a panel guards its form. */
export const GuardCases = (saving: boolean, askToLeave: () => Promise<boolean>) => {
  useOverlayGuard({ block: true });
  // A pending save leaves confirm out, so every dismissal is ignored until it ends.
  useOverlayGuard({ block: saving, confirm: saving ? undefined : askToLeave });
  // @ts-expect-error confirm resolves true to close, never the guard dialog's choice
  useOverlayGuard({ block: true, confirm: () => 'leave' });
};

/** Takes any definition, as a list preloaded once the browser is idle would. */
const preloadAll = (...definitions: OverlayDefinition<unknown, unknown>[]) =>
  Promise.all(definitions.map(definition => definition.preload()));
export const AnyDefinitionCases = () => preloadAll(DeleteOverlay, PolicyOverlay, NoPayloadOverlay);

// Erased to unknown, a definition still preloads, but its payload type is gone, so it does not open.
const erased: OverlayDefinition<unknown, unknown> = DeleteOverlay;
export const ErasedCases = () => {
  const overlay = useOverlay(erased);
  // @ts-expect-error an erased definition does not open without a cast
  return overlay.open();
};
// JSON.parse returns `any`: an untyped definition still takes an optional payload of any type.
type Untyped = ReturnType<typeof JSON.parse>;
export type UntypedCases = [Expect<Equal<OverlayOpenArgs<Untyped>, [payload?: Untyped]>>];

// What JSX checks `<OverlayProvider closeOnChange={…}>` against.
type ProviderAttributes = Omit<ComponentProps<typeof OverlayProvider>, 'children'>;

export const ProviderCases = (
  pageKey: string | undefined,
  // An app that clears its drawer's id to null, as core-frontend's detail drawers do.
  userId: string | null,
): ProviderAttributes[] => [
  { closeOnChange: pageKey },
  { closeOnChange: userId },
  { closeOnChange: 2 },
  // @ts-expect-error `<OverlayProvider closeOnChange>` passes true: a key is a string or a number
  { closeOnChange: true },
];

export type ScopeCases = [Expect<Equal<ComponentProps<typeof OverlayScope>, OverlayScopeProps>>];
