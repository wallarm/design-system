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

## Task 4: Stepper

Script: `step9/probes/stepper.mjs` (debug helpers `stepper-footer-dbg.mjs`, `stepper-pix-dbg.mjs`).
DS side: `navigation-stepper--<story>`, the whole story. Lab side:
`behaviors-lab-components-stepper--<story>`, the lab half (`[data-testid=lab]`; InDrawer portals, so
its lab ids carry a `lab-` prefix, stripped before comparing). 46 comparisons: 43 equal, 1 expected
difference (U7), and 2 on WithFooter that are not look differences (a probe artifact and
anti-aliasing, check 2 below).

| # | Check (recon §5) | Stories | DS | Lab | Verdict |
|---|---|---|---|---|---|
| 1 | DOM shape: tags, nesting, sorted classes, `data-slot`, `data-status`, `aria-current`, `aria-hidden`, `type`, `tabindex`, `hidden`, `role`, `data-state`, `data-orientation`, `disabled`, `aria-disabled`, `data-type`/`data-color`, `aria-labelledby` resolving to `stepper-trigger`, leaf text (ids, test ids, `data-scope`/`data-part`, `dir` ignored) | Basic, StepTypes, WithDescription, LongLabel, SixSteps, CustomIndicator, WithFooter, Navigation, AnalyticsAndTestIds | — | — | equal (9/9) |
| 2 | Geometry of every `[data-slot]` and `svg` relative to each root (item 20 / 34 px, indicator 16×20, separator 32×20, list `pb-12 px-24`), `color` / `background-color` / border per status, title ellipsis at 320 px | same 9 | — | — | equal 8/9; WithFooter differs only in the hidden bodies' rects (0×0, reported at the viewport origin, so offset by the lab's "Lab" caption): a probe artifact |
| 2 | Pixel diff of the first root | same 9 | — | — | 0 px on 8/9; WithFooter 16 px, all on the rounded bottom corners of the body placeholder, each channel off by 1–3 (anti-aliasing at a different page offset) |
| 3 | Indicator `transition-property`/`duration` (`color, background-color, …`, 0.15 s) and a colour still changing 75 ms after a status change | Basic | — | — | equal |
| 4 | Tab through 4 triggers; ArrowLeft/Right, Home, End change neither focus nor `aria-current`; Enter and Space activate; Shift+Tab back | Basic | — | — | equal |
| 5 | Focus ring: `box-shadow` set after Tab, `none` after a mouse click | Basic | — | — | equal |
| 6–7 | Click on a title span, on an indicator, on the current step (readout unchanged), back to 0; one `aria-current` | Navigation | — | — | equal |
| 7 | Uncontrolled shrink: step 3, then `count` 4 → 2 through Storybook `updateStoryArgs`: `aria-current` on `stepper--item-1--trigger`, no trigger `data-state="open"` (raw step 3, Q1), the same `[Stepper] current step 3 is out of range [0, 1]; showing step 1.` warn | Basic | — | — | equal (the lab logs it on 2 renders, the DS on 1: the warn is per render, as in the DS) |
| 8 | Footer recipe: no Back at step 0; Next → step 0 `completed`; Next ×2 → submit `type=submit` focused; Back from step 1 hands focus to Next | WithFooter | — | — | equal |
| 8, 12 | In the drawer: list 32 px high, padding 0/12/24/24, no border; Next, step 2, Next → step 3 current, `Submitted: 0`, footer buttons `Back`/`button` + `Create policy`/`submit`, focus on submit, step 0 `completed`, the same `stepper…` test ids (`stepper--footer` from the lab root's `TestIdProvider`) | InDrawer | — | — | equal |
| 9 | Prev natively disabled at step 0, Next at the last, no `aria-disabled` (DS `Button` hosts); Enter ×3 on Next into the last step drops focus to `BODY` (Q3, copied) | AnalyticsAndTestIds | BODY | BODY | equal |
| 10 | OverflowTooltip on the long title: first hover without a nudge, then a nudge | LongLabel | first: none; nudge: full text | first: full text; nudge: full text | expected difference (U7, lab OverflowTooltip); same text, ellipsis at 320 px on both |
| 11 | `data-analytics-id`/`-props` on the 4 trigger buttons and Back/Next; a document capture listener sees a title-span click, Next and Back | AnalyticsAndTestIds | — | — | equal |
| 12 | Every `data-testid` in the half, `step-review` override included | AnalyticsAndTestIds, WithFooter, WithDescription, StepTypes, SixSteps | — | — | equal (5/5) |
| 13 | `ariaSnapshot()` of every root: list name, `General, Completed`, `Rules Optional, Has errors`-style names, groups | StepTypes, WithDescription, WithFooter, AnalyticsAndTestIds | — | — | equal (4/4) |
| 14 | Console errors and warnings | all opened | 1 `[Stepper]` warn (check 7) | 2 of the same `[Stepper]` warn (check 7) | no React or kernel warnings on either side |
