# Behaviors lab step 9: measurements

Probes: headless `playwright-core` against Storybook :6007; scripts in the session scratchpad, not committed (R97).

## Task 0: asChild host (R127)

Script: `step9/probes/tooltip-type.mjs`.

| Story | Element | Ark DOM | Verdict |
|---|---|---|---|
| `overlay-hovercard--with-tooltip` | the `<a>` (DS `Link`) under `HoverCardTrigger` + `TooltipTrigger asChild` | no `type` attribute | Ark sets no `type` on an `<a>` trigger: the fix goes in |
| `navigation-pagination--full`, Previous clicked to page 1 | `button[data-slot=pagination-previous]` | `type="button"`, `disabled=""`, `data-disabled=""`, no `aria-disabled` | a DS `Button` host gets native `disabled` only |

No DS `Tooltip` story has an `<a>` trigger; the HoverCard `WithTooltip` story is the only DS story with one.

## Task 2: Pagination

Script: `step9/probes/pagination.mjs`. DS side: `navigation-pagination--<story>`, the whole story.
Lab side: `behaviors-lab-components-pagination--<story>`, the lab half (`[data-testid=lab]`).
20 checks, 20 equal; no console errors or warnings on either side.

| # | Check (recon §5) | Stories | DS | Lab | Verdict |
|---|---|---|---|---|---|
| 1–2 | DOM shape: tags, nesting, `li` count, sorted classes, `data-slot`, `data-selected`, `data-disabled`, `disabled`, `type`, no `role`; names (nav, "page N", "last page, page N", "previous page", "next page", combobox "Rows per page") | all 9 | — | — | equal (9/9) |
| 3 | Range: Full p2 `1 [2] 3 4 5 … 12`, ManyPages `1 … 5 [6] 7 … 50`; Next through every page, then Previous back | Full, ManyPages | — | — | equal |
| 3 | Range for siblings/boundaries 0..3 (no story takes them as args): the port against Zag `getRange` (`step9/range-cmp.mjs`) | — | — | — | 0 diffs over 8432 cases (pageCount 0..30, page 0..pageCount+1) |
| 4 | Tab order on page 1 (Previous skipped), page 2 and page 12 (Next skipped) | Playground, Full | — | — | equal |
| 5 | Enter on 3, Space on 4, Space on the current 4 (nothing), click 5, click 12, Space on Previous, click Next | Full | — | — | equal |
| 6 | Focus after: stays on the pressed page across a range reorder; Enter on Next onto page 12: `next page` at once, `BODY` 300 ms later (O3, copied); Shift+Tab then lands on "last page, page 12" | Full | BODY | BODY | equal |
| 7 | Controlled: Previous disabled on page 1, Next → `[2]`, page 12 then 50 rows → `[1] 2 3` | Playground | — | — | equal |
| 7 | `useClientPagination`: Next, then 25 rows → `[1] 2`, 25 table rows | InTable | — | — | equal |
| 8 | Page size: options `10 25 50`, positioner width 88 px, Escape closes and refocuses the trigger, pick 50 → trigger `50`, outside click closes | Playground | — | — | equal |
| 9 | Uncontrolled defaults: `defaultPageSize` 25 (trigger `25`), `defaultPage` 6 | WithPageSize, ManyPages | — | — | equal |
| 10 | Item 32×32 / 24×24, ellipsis 32 / 24 at opacity 0.5, Button heights 32 / 24, `transition-colors` 0.15 s `cubic-bezier(0.4, 0, 0.2, 1)`, selected background, gaps 6 / 2 px | Sizes | — | — | equal |
| 10 | Hover and active background, focus-visible ring (3 px) after Tab | Full | — | — | equal |
| 9 | `count=0` (no pages, both steps disabled), controlled page past the end | none (no story) | — | — | unit tests (primitive and lab) |
| 11 | `data-analytics-id` on Item / Previous / Next lands on the `button` | none (no story) | — | — | unit tests (lab, ported from DS) |

At (5, 5) the DS listbox was sometimes under the pointer after an earlier open, so the probe's
outside click goes to the bottom-right corner, after checking that the point is the body.
