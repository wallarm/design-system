# gen-ui — AI Assistant Rules

Read [README.md](./README.md) first: the folder map, how a render works and how to add a component.

## Hard rules

- One file per catalog entry in `src/components/`, listed in `src/components/index.ts`.
  The one exception is `Widget` (`src/widget/`): the implementation of `@wallarm-org/ui-contract`,
  whose props are the contract's schema. A new widget kind is a case in `toWidgetProps.ts`.
- Every DS component has a decision in `src/tests/coverage.test.ts`: the entries that render it, or
  why an agent never places it. A new DS component without one fails the test.
- Enum values come from DS types through `subsetOf` / `allOf` / a typed map; no `as` casts in
  `src/components/` (a test fails on them).
- Props are data only; no prop named `id`, `component`, `children` or `child`; events carry no
  arguments. A value the user enters is a `bindable` prop the View writes with `set`, and the
  action's context reads its path; the app's action allowlist still checks every action.
- Validation is gen-ui's, not a format's: an entry checks its constraints in `validate`, and the
  View shows `error`; never wire A2UI `checks` or json-render `validateForm`.
- Format-specific code stays in `src/a2ui/`, `src/json-render/` or `src/openui/`; `src/core/`
  imports no format library, and React only as types.
- Agent output is untrusted: actions go through the app's allowlist, and nothing from a spec is
  rendered as HTML.
- Every behaviour change gets a test in `src/tests/` that renders through every format (A2UI,
  json-render, OpenUI), and the site page `apps/website/docs/ai/generative-ui.mdx` is updated with it.
