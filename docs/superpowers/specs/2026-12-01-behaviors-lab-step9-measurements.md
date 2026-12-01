# Behaviors lab step 9: measurements

Probes: headless `playwright-core` against Storybook :6007; scripts in the session scratchpad, not committed (R97).

## Task 0: asChild host (R127)

Script: `step9/probes/tooltip-type.mjs`.

| Story | Element | Ark DOM | Verdict |
|---|---|---|---|
| `overlay-hovercard--with-tooltip` | the `<a>` (DS `Link`) under `HoverCardTrigger` + `TooltipTrigger asChild` | no `type` attribute | Ark sets no `type` on an `<a>` trigger: the fix goes in |
| `navigation-pagination--full`, Previous clicked to page 1 | `button[data-slot=pagination-previous]` | `type="button"`, `disabled=""`, `data-disabled=""`, no `aria-disabled` | a DS `Button` host gets native `disabled` only |

No DS `Tooltip` story has an `<a>` trigger; the HoverCard `WithTooltip` story is the only DS story with one.
