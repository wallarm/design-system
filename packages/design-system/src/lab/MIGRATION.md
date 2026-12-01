# Lab swap migration ledger

Every lab break against DS, one `@wallarm-org/migrator` entry per id (one `<component>-api` id per
component; rule-wide ids keep rule names). Written at the swap from this file; see
`API_CONVENTIONS.md` §15.

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |

## progress-api (Progress)

| id | Before → after | Codemod | Consumer uses |
| --- | --- | --- | --- |
| `progress-api` #1 | `<Progress value={v} showLabel />` → `<Progress value={v} showValue />` | yes: rename the JSX attribute on `Progress` from `@wallarm-org/design-system/Progress`, any value expression | 1 (gen-ui) + DS stories; 0 external |
| `progress-api` #2 | `value` required (type only): `<Progress />` → `value={null}` or a number | report: the intent is unknown; `tsc` flags each site | 0 |
| `progress-api` #3 | `ProgressColorEnum` no longer exported: `color={ProgressColorEnum.WOrange}` → `color='w-orange'` | yes: member access → its literal (static map from `constants.ts`), drop the import specifier; report dynamic uses (`Object.values(ProgressColorEnum)`) | 0 |
| `progress-api` #4 | `data-slot` `progress-label` → `progress-value` | report: grep CSS, `querySelector` and test locators | 0 |
| `progress-api` #5 | Ark markup gone (root auto `id`, `dir`, `data-max`, `data-scope` / `data-part`, `--percent`, the range's inline `width`): `[data-scope=progress][data-part=range]` → `[data-slot=progress-range]` | report | 0 |

## At the swap (DS-internal edits)

- `progress-api`: gen-ui `packages/gen-ui/src/components/Progress.tsx` `showLabel=` → `showValue=`.
- `progress-api`: DS `components/Progress/Progress.stories.tsx` `args.showLabel` / `showLabel` → `showValue`.
- `progress-api`: regenerate the MCP and claude-design metadata (drops `ProgressColorEnum`);
  `Progress.figma.ts` needs no change.
