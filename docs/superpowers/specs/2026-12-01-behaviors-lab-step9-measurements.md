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

## Task 6: Avatar

Script: `step9/probes/avatar.mjs` (debug helpers `avatar-frames-dbg.mjs`, `avatar-pix-dbg.mjs`,
`avatar-noise-dbg.mjs`, `avatar-agent-dbg.mjs`). DS side: `data-display-avatar--<story>`, the
story's content. Lab side: `behaviors-lab-components-avatar--<story>`, the lab half's content
(`[data-testid=lab] > :nth-child(2)`). 65 comparisons: 45 equal; the rest are the expected Zag
markup and id differences, U7, rendering noise and one probe artifact, each below.

| # | Check (recon §5) | Stories | DS | Lab | Verdict |
|---|---|---|---|---|---|
| 1, 2, 3 | DOM shape: tags, nesting, sorted classes, `data-slot`, `data-testid`, `data-state`, `hidden`, `role`, `alt`, `aria-hidden`, `aria-label`, `aria-busy`, `type`, `disabled`, `data-visible`, `data-analytics-id`, `data-frame-style`, `aria-describedby` presence, computed `display` of every avatar part, leaf text | all 11 | — | — | equal (11/11): photos `visible`, broken images `hidden` + `display:none` with the fallback `visible` + `flex`, every size and the Branded frame |
| 1 | Zag markup in the content: `dir`, `data-scope`, `avatar:…` ids | all 11 | e.g. Sizes 56/56/56 | 0/0/0 | expected (dropped, D4/D5) |
| 4 | rAF-sampled first frames of the Basic photo (fallback, image `data-state`), two loads | Basic | `hidden`/`visible` from the first frame | the same | equal (2/2) after the kernel fix below |
| 5 | Pixel diff of the content, boxes snapped to whole pixels, animations paused | all 11 | — | — | 0 px on 7/11 (Basic, Fallback, CustomIcon, Branded, ClickToUpload, WithActions, Uploading); Sizes 66, WithName 12, WithDescription 7, Agent 31: rendering noise. The geometry of every `[data-slot]` and `svg` is equal (`avatar-pix-dbg.mjs`), and the DS story against itself at another page offset differs by the same order (Sizes 238, WithName 21, WithDescription 11) |
| 5 | Pixel diff of the ClickToUpload button: Tab focus empty, hover empty, hover over a photo (wash), Tab focus over a photo | ClickToUpload | — | — | 0 px (4/4) |
| 6 | ClickToUpload root: `BUTTON`, `data-slot="file-upload-trigger"`, `type="button"`, `data-analytics-id`, 32×32 box (`self-start` applies), overlay `display:grid` on focus, Enter and Space open the picker | ClickToUpload | `file:…:trigger` id | `…-trigger` id | equal but the id format (inherited from the lab FileUpload, named in API.md) |
| 6 | Tab stops | ClickToUpload | trigger, then out of the story | trigger, then the Ark half's trigger | one stop inside each; the lab page's next stop is its own Ark half (probe artifact) |
| 7 | Pick a PNG: image `visible`, fallback `hidden`; pick 600 KB: `--rejections` shown, the old `src` kept, the button `aria-describedby` the rejections | ClickToUpload | — | — | equal (3/3) |
| 8 | WithActions Remove, sampled 6 × 30 ms: no `src`, image `hidden` + `data-state=hidden`, fallback `visible` from the first sample | WithActions | — | — | equal |
| 9 | Uploading: `disabled`, `aria-busy`, `cursor: not-allowed`, overlay forced `grid` with the Loader | Uploading | — | — | equal |
| 10 | Status callback (lab only; the oracle is DS `Avatar.test.tsx:86-151` and the Zag machine): mount without `src` → `error` once; photo → `loaded`; a slow source (routed, held) → fallback `visible`, no callback, then `loaded` when served; broken → `error`; the same broken `src` again → no callback; photo → `loaded`; `AvatarImage` unmounted → fallback `visible`, no callback | StatusCallback | — | log `error, loaded, loaded, error, loaded` | as Zag's table |
| 11 | OverflowTooltip on a truncated name and description: first hover, then a nudge; a name that fits | WithName, WithDescription | first: none; nudge: the full text | first: the full text; nudge: the full text | expected (U7, lab OverflowTooltip); a fitting name opens nothing on both |
| 12 | Agent: font size, width and ellipsis of every name and description beside `AgentItem` | Agent | — | — | equal |
| 13 | `ariaSnapshot()` of the content | all 11 | — | — | equal (11/11) |
| — | Console errors and warnings | all opened | the `/does-not-exist.png` 404 | the same | no React or kernel warnings |

**Kernel fix found by check 4.** The first run showed one lab frame with the fallback over the
Basic data-URI photo (the DS shows none). The bind-time check runs in the commit, before the
browser completes an available image in its own microtask ("update the image data"); Zag's machine
checks a microtask later. `watchImage` now checks again a microtask after bind while the image is
still `loading` (`avatarPrimitive.ts`, kernel test 6b); its later `load` event is a repeat with no
callback. The primitive story had the same frame.

## Task 7: Progress

Script: `step9/probes/progress.mjs`. Lab story `behaviors-lab-components-progress--<story>`: the lab
half (`[data-testid=lab]`) against the embedded DS half (`[data-testid=ark]`) on the same page,
every `[data-slot=progress]` paired by position. 421 checks pass in each of 4 runs; the one failing
check is the recon's absolute transition series, explained in row 7.

| # | Check (recon §5) | Stories | DS | Lab | Verdict |
|---|---|---|---|---|---|
| 1, 2, 3, 5 | Per root: tag, `data-slot`, nesting, sorted classes (lab width classes left out), `role`, `aria-label`, `aria-valuemin/max/now`, no `aria-valuetext`, `aria-live`, `data-state`, `data-orientation`, `data-value`, label text | Basic, Sizes, WithLabel, Colors (22), Indeterminate, Values (12) | — | — | equal on all 42 roots but `Values` NaN: Ark root `data-value="NaN"` plus React's NaN warning, lab none (OB-7, named) |
| 2 | `ariaSnapshot()` of each half (`progressbar "70%"`, `text: 70%`; `progressbar "loading..."`) | all 6 | — | — | equal (6/6) |
| 4 | Range/track width ratio, track height, track and range radius, computed track and range colors, track width | all 6 | — | — | equal on every root: ratios 0.5 (no value), 0, 0.2, 0.3333, 0.7, 0.9999 (99.995), 1, 0.5 (`[20,40]@30`), 1 (`min==max`), 1.5 (150, clipped), 1 (-5), 1 (NaN); heights 2/4/8/12; all 22 colors |
| 5, 6, 10 | Label text: 33.333 → "33%", 99.995 → "100%", `[20,40]@30` → "50%", `min==max` → "NaN%", 150 → "150%" `loading`, -5 → "-5%", NaN → "-1%"; no `value` → 50%; `complete` only at 100 | Values | — | — | equal |
| 9 | Out-of-range mount | Values | pageerrors `exceeds the max value` (150, NaN), `exceeds the min value` (-5) | none | expected (OB-1, not copied); every page error on the page is the DS half's |
| 7 | 70 → 10 with the label (250 px track), sampled every 60 ms | Basic | run 1: `173,94,55,35,26,25`; runs 2–3: `145,82,55,35,26,25`, `145,94,55,35,26,25` | identical to the DS in every run | equal. The recon series `173,94,55,38,27,25 ±2` is not reproducible: the DS half itself varies by sampling phase (first sample 145 or 173, fourth 35 not 38), so the same-run DS half is the oracle |
| 7 | null → 40 animates from 50% | Basic | `124,113,105,101,99,99` | the same | equal |
| 8 | Indeterminate: animation `progress-indeterminate 1s ease-in-out infinite`, `transition: none`, width 50%, left offset sampled 5 × 200 ms | Indeterminate | e.g. `261, -138, -86, 34, 183` | the same, in phase | equal |
| 8 | The same under `reducedMotion: 'reduce'` | Indeterminate | runs | runs, in phase | equal (OB-6, copied) |
| 11 | `className` (`flex-1`) on the root; no `data-testid` below the root | Sizes, all | — | — | equal |
| — | Console errors and warnings | Basic, Sizes, WithLabel, Colors, Indeterminate | none | none | equal |

## Task 10: HoverCard

Scripts: `step9/probes/hovercard.mjs` (output `hovercard.out`, `hovercard.json`, element
screenshots `hc-<story>-<side>.png`), `hovercard-dbg.mjs` and `hovercard-outside-dbg.mjs` (real-time reruns). DS side:
`overlay-hovercard--<story>`, root ids as in the DS stories. Lab side:
`behaviors-lab-components-hovercard--<story>`, the lab half's `lab-…` root ids (prefix stripped
when compared). Timing rows run on `page.clock.install()` + `pauseAt`; animation rows in real
time. 37 rows: 24 equal; the rest are expected differences (named in `lab/HoverCard/API.md`),
probe artifacts confirmed by a real-time rerun, or page-layout artifacts, each below.

| # | Check (recon §5) | Stories | DS | Lab | Verdict |
|---|---|---|---|---|---|
| 1 | Closed trigger: attributes besides Zag markup; nothing portaled | WithoutAction | `href`, `class`, `data-state=closed`, testid; 0 content | the same | equal (attribute order only) |
| 1 | Closed trigger Zag markup | WithoutAction | `data-scope`, `data-part`, `dir`, `id`, `data-ownedby` | none | expected (dropped) |
| 2 | Open timing by hover, `.focus()`, Tab | WithoutAction | hidden at 599, shown at 600 (3/3); focus stays on the trigger | the same | equal |
| 3 | Open content: tag, `tabindex=-1`, no role, `data-state/side/placement`, `data-slot`, sorted classes, `--layer-index` 0, z-index 50, width 320, positioner parent BODY, focus on BODY | WithoutAction | — | — | equal |
| 3 | Positioner style: `position`, `isolation`, `min-width`, `transform`, `top/left`, `z-index`, `--z-index:50`, `--transform-origin 15.27px -12px`, `--available-width` | WithoutAction | — | — | equal |
| 3 | `--available-height` | WithoutAction | 841px | 817px | page layout: the lab half sits 24 px lower (its "Lab" label) |
| 3 | Gap and dx | WithoutAction | 12.2 / -0.3 | 12.2 / -0.3 | equal |
| 4 | Open animation | WithoutAction | `enter`, `0.15s` | the same | equal |
| 5 | Close by leave: `open` at 299, `closed` at 300 | WithoutAction | — | — | equal |
| 5 | Exit to unmount, real time (`hovercard-dbg.mjs`) | WithoutAction | 154 ms | 153 ms | equal. Under the paused clock the Ark side stayed mounted (its presence waits on a faked frame): probe artifact |
| 6 | Leave at 300 ms mounts nothing | WithoutAction | 0 | 0 | equal; the stray `onOpenChange(false)` (H1) has no story callback, unit tests pin it |
| 7 | Trigger → content across the gap in 100 ms, real time | WithoutAction | stays open | stays open | equal (the paused-clock run closed the Ark card: artifact, as row 5) |
| 7 | Content → trigger; slow gap (> 300 ms) | WithoutAction | open; closed | open; closed | equal |
| 8 | Reopen mid-exit on the trigger, and on the fading content, 350 ms after the leave | WithoutAction | never unmounted, `open` at once, opacity 0.65 → 0.42, 0.49, 0.76, 0.91 … 1 | never unmounted, `open` at once, 0.65 → 0.42, 0.49, 0.76, 0.92 … 1 | equal (both from the exit frame; no blink to 0) |
| 9 | Tab away from a focus-opened card, real time | WithoutAction | `closed` at once; focus on the card's Tag (the portal is the next DOM stop) | `closed` at once; focus on the page's Ark-half trigger (the next stop before the portal) | equal close; the focus target is page layout |
| 9 | Pointer-opened, focus elsewhere; focus-opened, pointer enters, blur | WithoutAction | open; open | open; open | equal |
| 10 | Focus in `closing` reopens; focus during `opening` does not restart (opens at 600) | WithoutAction | — | — | equal |
| 11 | Escape when open: closes at once, focus on the trigger; Escape in `closing`: open at +200, closed at +300 | WithoutAction | — | — | equal (D5 copied) |
| 11 | One Escape with the title tooltip open | LongValues | card and tooltip close | the tooltip closes, the card stays; a second Escape closes it | expected (D6, not copied) |
| 12 | Focus-opened card (the pointer never entered), real time (`hovercard-outside-dbg.mjs`): press outside; press on the trigger; press inside the content | WithoutAction | closed; open; open | the same | equal. (The clocked run moved the mouse off the trigger first, so both cards were in `closing`, where a press is ignored, D5: open on both, also equal) |
| 13 | Keyboard-open, script focus elsewhere, real time | WithoutAction | `closed` | `closed` | equal |
| 14 | Page scroll by 50: card follows; window blur keeps it open | WithoutAction | 50, open | 50, open | equal |
| 15 | Touch `pointerover`/`pointerenter`: nothing for 1200 ms; tap; the tap focus opens it at 600 | WithoutAction | 0, open | 0, open | equal |
| 16 | WithTooltip: link attributes (no `type`), tooltip at 400 / card at 600 with the tooltip closed, card under the trigger, tooltip off over header → trigger | WithTooltip | — | — | equal (R127: no `type` on the `<a>`) |
| 16 | Next hover after the card closed shows the tooltip at 400, real time | WithTooltip | shown | shown | equal (the paused-clock run kept the Ark card mounted: artifact, as row 5) |
| 17 | InTable row 4: no `role=tooltip` at 400 or 600, card open, one trigger | InTable | — | — | equal |
| 18 | LongValues title tooltip: shown on first hover, topmost over the card, description scope present | LongValues | — | — | equal (the DS first hover opened too in this run) |
| 18 | Pointer resting over the in-card title tooltip keeps the card open (e2e `:133`) | InTable | — | — | equal |
| 19 | Inside a Drawer or Dialog | — | — | — | deferred: no lab Dialog yet |
| 20 | Reduced motion, computed styles of content, header, title, description and action; element screenshot pixel diff | Agent, User, Loading, Unavailable, LongValues | — | — | equal (5/5): 0 px, same size (320×230, 199, 169, 82, 309) |
| 21 | Analytics ids on the trigger child, the row Link and the Action; none on the content | Analytics | — | — | equal |
| 22 | Test ids under the root | WithoutAction | — | adds `--positioner` | expected (named in API.md) |
| 22 | Explicit trigger test id inside Avatar / AgentItem | User, Agent | — | — | equal |
| 23 | Reduced motion: the exit unmounts with no `animationend` | WithoutAction | unmounted a frame later | unmounted at once | equal in effect (the Ark frame is faked by the paused clock) |
| 24 | Page errors, console errors and warnings | all opened | none | none | equal |

## Task 12: OTPInput

Probe `$SP/step9/probes/otp.mjs` (output `otp.out`), headless Chromium against :6007: DS
`inputs-otpinput--*` against the lab half of `behaviors-lab-components-otpinput--*`, the same
steps on each side. 48 checks pass, 0 fail; two of them (`name`, and `autoFocus` / `blurOnComplete` /
`selectOnFocus`) use URL args Storybook drops, so they compare nothing (rows 5 and 11). Ids, `dir`, `data-scope` / `data-part`,
`data-ownedby`, inline `style` and the kernel `data-slot`s below the root are left out of the DOM
compare (expected: dropped Zag markup, named in `lab/InputOTP/API.md`).

| # | Check (recon §5) | Stories / args | DS | Lab | Verdict |
|---|---|---|---|---|---|
| 1 | DOM: tags, sorted classes, attributes and values of every node; root `data-slot`; hidden input visually hidden; label `for` = hidden id, `data-required` | all 6 | — | — | equal (6/6) |
| 2 | Cell 0 computed border, ring, opacity, z-index, position at rest, hover, focus | Basic, WithError, Disabled | — | — | equal (3/3) |
| 2 | Root element screenshot pixel diff | Basic, Disabled, WithError, Numeric, Masked | — | — | equal (5/5): 0 px |
| 3 | e2e `:47-127`: type A, type `5A1W0B`, AB + Backspace, click focus, disabled, numeric rejects A, arrows | Basic, Disabled, Numeric | — | — | equal (7/7) |
| 4 | Tab entry → 0; type Z, Tab out, Shift+Tab → cell 1; click past the first empty → 3; click a filled cell → it | Basic | — | — | equal |
| 4 | Focus moves a microtask later (sync 0, after a microtask 1) | Basic | — | — | equal |
| 5 | Same-char advance, overwrite, Backspace filled / empty (splice), Delete (splice, stay) | Basic | `ABC`→`AXC`→`AC`→`C`→`` | the same | equal |
| 5 | Home, ArrowRight ×3 (capped), ArrowLeft ×3 (clamped), End (last filled) on `AC` | Basic | 0,1,2,2,1,0,0,1 | the same | equal |
| 5 | Ctrl / Meta + key ignored | Basic | — | — | equal |
| 5 | Enter + `name` + complete submits | `name:code` | — | — | not reachable: Storybook drops a URL arg with no control (`name` stays empty on both); unit-pinned on the primitive |
| 6 | `alphabetic` rejects `1` | `type:alphabetic` | — | — | equal |
| 7 | Paste `1234` in cell 0; `99999999` in cell 1 of `1234` → `199999`, focus 5; `789` in cell 3 of `12` → `12789_`; `12 34` rejected | Basic | — | — | equal (4/4) |
| 7 | A dispatched paste: nothing in the same tick, `1234__` and focus 4 after a frame | Basic | — | — | equal |
| 8 | Hidden input `input` events for A, B, Backspace | Basic | 3 | 3 | equal |
| 9 | Masked: `password` cells, `123456`, tab stop on cell 5 | Masked | — | — | equal |
| 10 | Label click, then type `5` | WithField | the hidden input is focused; it gets `5`, the cells stay empty | cell 0 is focused; the cells get `5_____`, focus 1, hidden `5` | expected (O2 not copied) |
| 11 | `readOnly`: Backspace then Delete on cell 5 of `123456` | Masked, `readOnly:!true` (the DS half of the lab story) | `readonly` on the cells, yet `12345_` then `1234__` | `readonly`, the value stays `123456` | expected (O4 confirmed in the oracle, not copied) |
| 11 | DOM with `count:4`; `count:5;groupSize:3`; `count:5;groupSize:0`; `separator:*` | Basic | — | — | equal (4/4) |
| 11 | `autoFocus`, `blurOnComplete`, `selectOnFocus` | URL args | — | — | not reachable (no controls, dropped by Storybook on both); unit-pinned on the primitive |
| 12 | Controlled, the parent refuses: type `3` in cell 2 of `12` | Controlled `accept:!false` (lab only) | — | `12____`, hidden `12` | pinned (the cells follow the parent value) |
| 12 | Controlled, the parent accepts: type `34` | Controlled `accept:!true` | — | `1234__`, the value text `1234` | pinned |
| — | Page errors and console errors | all opened | none | none | equal |

## Task 13: final rerun on the whole tree

All seven scripts (`pagination`, `stepper`, `avatar`, `progress`, `hovercard`, `otp`,
`tooltip-type`) rerun against :6007 on the final tree (HEAD `a53063e2`), plus a new
`step9/probes/pixdiff.mjs`: on every lab story page it screenshots the lab half's content
(`[data-testid=lab] > :nth-child(2)`) and the DS half's (`[data-testid=ark|ds] > :nth-child(2)`),
boxes snapped to whole pixels, animations paused at 0, HoverCard pages with `reducedMotion:
'reduce'`, and counts the pixels whose RGB differs. Shots in `step9/shots/`, not committed. Changed
pixels are given as `count (max channel delta)`; anything with a max delta of 1–5 is anti-aliasing at a
different page offset (the halves sit at different y), as Tasks 4 and 6 showed for the DS half
against itself.

Every verdict from Tasks 2–12 holds on the final tree. No check that passed in its own task fails
now, so Step 2 (regressions) had nothing to fix. Two first-run differences, both on the DS side or
in the sampling, are explained in the Pagination table. `tooltip-type.mjs` gives the same Ark DOM
as Task 0 (no `type` on the HoverCard `<a>` trigger; Pagination Previous `type="button"` +
`disabled` + `data-disabled`, no `aria-disabled`).

### Pagination

| Scenario | DS | Lab | Verdict |
|---|---|---|---|
| `pagination.mjs`, 20 checks (Task 2 table) | — | — | equal 19/20 on the first run; the 20th below |
| 7–8 Playground: outside click closes the page size list, run 1 and run 2 | 3 options still open | closed | DS-side probe timing: the script reopens the Ark Select 100 ms after a pick. A variant that settles 500 ms after the pick and 300 ms after the reopen (`pagination-settled.mjs`): equal 2/2, closed on both. Opened fresh (`pg-outside-dbg.mjs`), the Ark list closes on a press at three body points in both the DS story and the embedded Ark half, as does the lab |
| 5–6 Full: focus read "at once" after Enter on Next onto page 12 (settled run 2 only) | `next page`, then `BODY` 300 ms later | `BODY` already | sampling race on the immediate read (whether the commit that disables Next lands before the read); 4 of 5 runs equal, and `BODY` at +300 ms on all (O3) |
| Pixel diff, 9 stories | — | — | 0 px on 8; InTable 10 (max 1): anti-aliasing |
| Console errors and warnings | none | none | equal |
| Oracle | DS `Pagination.test.tsx:13-426` (28 cases), e2e `Pagination.e2e.ts:18-90` (13), Zag `getRange` (`range-cmp.mjs`, 0 diffs over 8432 cases) | lab `Pagination.test.tsx` (50 cases) | ported |

Summary: equal; O1–O7 as named in `lab/Pagination/API.md`.

### Stepper

| Scenario | DS | Lab | Verdict |
|---|---|---|---|
| `stepper.mjs`, 46 comparisons (Task 4 table) | — | — | the same 43 equal, U7 and the 2 WithFooter probe/anti-aliasing rows as Task 4 |
| Pixel diff, 10 stories | — | — | 0 px on WithDescription and InDrawer; Basic 24, StepTypes 8, Navigation 8, LongLabel 8, CustomIndicator 16, WithFooter 25 (max 1–2), SixSteps 71 (max 5): anti-aliasing. AnalyticsAndTestIds: the DS story wraps more than the stepper (383 vs 100 px high), so its `[data-slot=stepper]` roots are compared instead: 24 (max 1) |
| Console | 1 `[Stepper] current step 3 is out of range` (uncontrolled shrink) | the same warn on 2 renders | DS-equivalent (per render, as the DS); no other lab warning |
| Oracle | DS `Stepper.test.tsx` (43 cases), `Stepper.a11y.test.tsx` (17), `Stepper.analytics.test.tsx` (7), `Stepper.testid.test.tsx` (7), e2e `Stepper.e2e.ts:22-231` (21) | lab `Stepper.test.tsx` (91 cases) | ported |

Summary: equal; Q1, Q3 copied, Q2 not copied, D5 and U7 named in `lab/Stepper/API.md`.

### Avatar

| Scenario | DS | Lab | Verdict |
|---|---|---|---|
| `avatar.mjs`, 65 comparisons (Task 6 table) | — | — | the same 45 equal and the same 20 other rows (14 expected: Zag markup, ids, U7; 4 pixel noise: Sizes, WithName, WithDescription, Agent; 1 tab-stop probe artifact; 1 info row, the status log) |
| Pixel diff, 11 paired stories (StatusCallback is lab only) | — | — | 0 px on 9; Sizes 66, WithName 8 (max 1): anti-aliasing, as Task 6 |
| Console | the `/does-not-exist.png` 404 | the same | equal |
| Oracle | DS `Avatar.test.tsx` (33 cases, status `:86-151`), `Avatar.a11y.test.tsx` (8), `Avatar.analytics.test.tsx` (3), `Avatar.testid.test.tsx` (5), `Avatar.upload.test.tsx` (7), `AgentItem.test.tsx` (7), e2e `Avatar.e2e.ts:65-130` (8) | lab `Avatar.test.tsx` (75 cases) | ported |

Summary: equal; D3, D6 and the FileUpload-inherited id named in `lab/Avatar/API.md`.

### Progress

| Scenario | DS | Lab | Verdict |
|---|---|---|---|
| `progress.mjs`, 422 checks | — | — | 421 pass; the recon's absolute 70 → 10 series fails on both halves alike, as in Task 7 (this run `145,82,49,31,25,25` on DS and lab) |
| null → 40, indeterminate sweep (normal and reduced motion) | — | — | equal, in phase |
| Pixel diff, 6 stories | — | — | 0 px on 6/6 |
| Console | Values: the three `exceeds the max/min value` page errors (OB-1) and React's NaN `data-value` warning (OB-7) | none | expected (OB-1, OB-7 not copied); Basic's Storybook "Control of type color" warning is the controls addon, not either half |
| Oracle | no DS unit test or e2e; Zag `progress` machine and the recon §2 value table | lab `Progress.test.tsx` (15 cases) | pinned |

Summary: equal; OB-1 and OB-7 not copied, OB-2 … OB-6 copied, named in `lab/Progress/API.md`.

### HoverCard

| Scenario | DS | Lab | Verdict |
|---|---|---|---|
| `hovercard.mjs`, 37 rows (Task 10 table) | — | — | the same 22 `EQ` and 10 `DIF` lines as Task 10, each explained there (expected, or a paused-clock artifact confirmed by the real-time reruns); the reopen-mid-exit opacity series start from the exit frame on both |
| Open card, reduced motion, element pixel diff (check 20) | — | — | 0 px, 5/5 (Agent, User, Loading, Unavailable, LongValues) |
| Closed halves, reduced motion, pixel diff, 9 stories | — | — | 0 px on 5; User, Loading, Unavailable, LongValues 15 (max 1): anti-aliasing |
| Console | none | none | equal |
| Oracle | DS `HoverCard.test.tsx` (16 cases), `HoverCard.analytics.test.tsx` (4), `HoverCard.testid.test.tsx` (4), e2e `HoverCard.e2e.ts:86-258` (12; `:133` the in-card tooltip hold) | lab `HoverCard.test.tsx` (41 cases) | ported |

Summary: equal; H1 and D6 not copied, D5 copied, `ids` gone, named in `lab/HoverCard/API.md`.

### OTPInput

| Scenario | DS | Lab | Verdict |
|---|---|---|---|
| `otp.mjs`, 48 checks (Task 12 table) | — | — | 48 pass, 0 fail; O2 and O4 rows as named; `name` / `autoFocus` / `blurOnComplete` / `selectOnFocus` still not reachable through URL args |
| Pixel diff, 6 paired stories (Controlled is lab only) | — | — | 0 px on 6/6 |
| Console | none | none | equal |
| Oracle | DS e2e `OTPInput.e2e.ts:15-113` (13 cases; no DS unit test), Zag `pin-input` 1.43.3 machine | lab `OTPInput.test.tsx` (34 cases) | ported |

Summary: equal; O1, O2, O4 not copied, O3 copied, R5 and ids named in `lab/InputOTP/API.md`.

### Deferred checks

- HoverCard check 19: a card inside a Drawer or Dialog. There is no lab Dialog yet.
- OTPInput `name` + Enter submit, `autoFocus`, `blurOnComplete`, `selectOnFocus`: no Storybook
  control, so not reachable by URL args; unit-pinned on the primitive.
- Pagination `count=0`, a controlled page past the end, and analytics: no story; unit-pinned.
