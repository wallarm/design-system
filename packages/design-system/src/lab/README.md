# Behaviors Lab

Each widget is built twice on the `@wallarm-org/behaviors` kernel. One build is an unstyled
primitive. The other is a DS-styled lab component with a redesigned API, shown next to today's
DS component. The lab is for local use only. It is not part of the published package.

Spec: `docs/superpowers/specs/2026-11-15-behaviors-lab-step1-design.md` (§5.6 API rules, §8 kernel
additions).

[`API_CONVENTIONS.md`](./API_CONVENTIONS.md) holds the public API rules every twin follows;
[`MIGRATION.md`](./MIGRATION.md) is the swap-time migration ledger.

The docs live in the lab Storybook under Behaviors, starting at Get started › Introduction, in UI SDK's
order (Get started, Guides, Core, Utilities, Behaviors, Tools); the primitive pages are the behaviors
Storybook's. [`DOCS.md`](./DOCS.md) says how to write a page. The agent guide is the `wallarm-ui` skill: [`packages/behaviors/skills/wallarm-ui/SKILL.md`](../../../behaviors/skills/wallarm-ui/SKILL.md).

## Run it

```sh
pnpm --filter @wallarm-org/design-system storybook:lab   # STORYBOOK_LAB=1, port 6007
```

Open the «Behaviors» section. The primitive pages are the behaviors Storybook's
(`packages/behaviors/stories`), composed here as the «Behaviors primitives» ref: run
`pnpm --filter @wallarm-org/behaviors storybook` (port 6008, or set `BEHAVIORS_STORYBOOK_URL`) first:
`storybook:lab` checks the ref when it starts, and a ref it can't reach then stays an error until a restart.
The docs pages' API tables read `@wallarm-org/behaviors/metadata/behaviors.json`: run
`pnpm --filter @wallarm-org/behaviors build` once before `storybook:lab`, and again when a
primitive's options, parts or tests change.
`Components/<Name>` shows the lab component above its DS counterpart, in the same state.

Lab stories and lab `.mdx` pages load only when `STORYBOOK_LAB=1` is set (`.storybook/main.ts`). Plain `storybook`,
`build-storybook`, the deployed site, the e2e build and the Claude Design export all leave them out.

How the lab is wired:

| Concern | Where |
| --- | --- |
| Kept out of `dist` | `rslib.config.ts` entry `!./src/lab/**`, `tsconfig.app.json` exclude; proved by `pnpm build && pnpm check:no-lab` |
| Typechecked | `tsconfig.lab.json` (last step of `pnpm typecheck`) |
| React Compiler | audited by `pnpm compiler:audit` (lab is not in its ignore list; 0 bailouts) |
| Tests | `pnpm exec rstest run src/lab src/patternBaseline.test.tsx` |
| Accessibility | `pnpm lab:a11y`, in a real browser ([below](#compare-with-ds-in-a-browser)) |
| Dependency | `@wallarm-org/behaviors` is a DS devDependency, used only here |
| Virtualization | kernel `createVirtualizer` (ported from UI SDK) through `useVirtualizer` (`@wallarm-org/behaviors/react`); the lab's turnkey window is `lib/virtual.tsx` (`VirtualRows`, the only caller); `@tanstack/react-virtual` is barred from the lab (`tests/noArk.test.ts`) |
| Paging, server search, find in page (step 8) | kernel `createLoadMore`, `createAsyncOptions` / `useAsyncOptions` and the virtualizer's `findable` (all ported from UI SDK); the status rows are `lib/listStatus.tsx`; probes in `docs/superpowers/specs/2026-11-30-behaviors-lab-step8-measurements.md` |

## Compare with DS in a browser

With `storybook:lab` running, `lab:a11y` opens every story a twin shares with its DS component, at
rest and opened, and compares axe violations, ARIA snapshots and the pattern's keys:

```sh
pnpm --filter @wallarm-org/design-system lab:a11y              # every twin; also writes the report
pnpm --filter @wallarm-org/design-system lab:a11y Popover Tabs # these twins
```

It fails when the twin is worse, or differs in a way `scripts/lab-a11y/accepted.ts` doesn't list.
Fix the twin, or add the difference there with why the twin isn't worse for it. A DS e2e scenario
that needs layout or real scrolling goes in `scripts/lab-a11y/scenarios.ts`; the others are tests of
the same title in `<Name>.scenarios.test.tsx`, and `coverage.test.ts` lists the missing ones. The
report: `docs/superpowers/specs/2026-12-03-agent-toolkit-phase4/a11y-parity.md`.

Lab Storybook loads Geist before rendering so both pages measure tags with the same font.
The comparison waits for Markdown Streaming to finish and replaces only the changing numbers
in the AgentAvatar frame meter. The motion scenarios count requests over 32 browser frames
so a slow runner can still verify that reduced motion stops the animation.

The «Direction» toolbar turns any lab story right to left.

## Layout

```
src/lab/
  README.md MIGRATION.md API_CONVENTIONS.md DOCS.md   this page, the migration ledger, the API rules, how to write a page
  guides/<Title>.mdx              Get started (Introduction, Installation) and the React guides (`Behaviors/Guides/…`),
                                  examples in guides/examples/
  docs/<section>/<slug>.mdx       Core, Utilities, Behaviors and Tools pages, examples in docs/<section>/examples/
                                  (DOCS.md › The docs tree)
  components/<DsPath>/            lab component (twin) at its DS path (`Radio`, `Table/EditableCell`): parts,
                                  index.ts (flat named exports), API.md (sketch + migration), <Name>.test.tsx
                                  (API types, behavior parity, look parity, checkPattern), <Name>.stories.tsx
                                  (side by side with the DS component); helpers in lib/, story-only code in
                                  stories/; lab-only twins: Canvas, Listbox, ToggleGroup, Toolbar
  components/Canvas/              the lab Canvas node editor: Canvas.tsx, index.ts, API.md (sketch; new widget, no
                                  migration), Canvas.test.tsx (API, behavior), Canvas.stories.tsx (alone: no DS
                                  counterpart, no look parity, no checkPattern); behavior checked against UI SDK
  components/Canvas/examples/     UI SDK canvas examples, one story each (`Behaviors/Canvas/<Example>`), with a small
                                  per-example primitive in `<example>.primitive.ts`
  AgentBuilt/<Name>/              components an agent built with the `wallarm-ui` skill (behaviors + DS recipes)
  Recipes/<Name>/                 whole screens' parts on behaviors and DS recipes (an attack log, a rule table…), written
                                  to be copied into an app: no DS component, no lab import; `compositions.test.tsx`
  lib/                            helpers shared by twins (virtual rows, list status, presence…)
  tests/                          the lab-wide gates (coverage, conventions, agentView, dsHalves, noArk, leaks) and
                                  their exemptions
  testing/                        lookParity (class + state-attribute diff against the DS component), typeEquals
```

PascalCase folders hold components, lowercase ones infrastructure; nothing else sits at the root.
No `@ark-ui` or `@zag-js` import appears outside stories.

A comparison story has two halves: `data-testid='lab'` captioned «Lab» and `data-testid='ds'`
captioned «DS». The DS half is the DS story's own tree, every DS part written `DS.<Export>` from
`import * as DS from '<…>/index'`, under a `// DS: <Story> (from components/<X>/<X>.stories.tsx)`
marker, so Show code prints the whole DS compound. `scripts/lab-ds-halves.ts --write <file>` writes
it; `tests/dsHalves.test.ts` runs its `--check` and fails when a DS story moved on, or when a lab
story imports a `*.stories` file. Hand choices go in `tests/dsHalvesExemptions.ts`.

## Widgets

| Widget | Primitive (`packages/behaviors/src/primitives/`) | APG pattern | Compared with |
| --- | --- | --- | --- |
| Tabs | `tabs` | `tabs` | `components/Tabs` (Ark) |
| SegmentedTabs | `tabs` (no own primitive) | `tabs` | `components/SegmentedTabs` (Ark) |
| Accordion | `accordion` | `accordion` | `components/Accordion` (Ark) |
| Checkbox, CheckboxGroup | `checkbox`, `checkboxGroup` | `checkbox` | `components/Checkbox`, `CheckboxGroup` (Ark) |
| RadioGroup | `radioGroup` | `radio-group` | `components/Radio` (Ark) |
| Switch | `switchPrimitive` (the checkbox config) | `switch` | `components/Switch` (Ark) |
| SegmentedControl | `radioGroup` (no own primitive) | `radio-group` | `components/SegmentedControl` (Ark) |
| ToggleButton | `toggle` | none (APG button, toggle: one native button) | `components/ToggleButton` (ButtonBase, not Ark) |
| ToggleGroup | `toggleGroup` | `toggle-group` (lab pattern) | none; look from `ToggleButton` |
| Toolbar | `toolbar` | `toolbar` | none; look from `Button` / `ToggleButton` |
| Listbox | `listbox` | `listbox` | none; look from the `SelectOption` recipes |
| TreeView | `tree` | `tree`, minus today's keys (a tab stop per row, no arrows between rows, no typeahead) | `components/TreeView` (hand-written, not Ark) |
| Popover | `popover` | `dialog` (non-modal: Tab may leave) | `components/Popover` (Ark) |
| DropdownMenu | `menu` | `menu` | `components/DropdownMenu` (Ark) |
| Select | `select` | `combobox` (select-only; `'moved DOM focus'` exempted), `listbox` | `components/Select` (Ark) flat, `components/FilterCascade` (Ark) nested |
| Tooltip | `tooltip` | `tooltip` | `components/Tooltip` (Ark) |
| Slider | `slider` | `slider`, minus ArrowUp/ArrowDown on a horizontal slider (Ark ignores them) | `components/Slider` (Ark) |
| Field (Field, FieldLabel, FieldDescription, FieldError, FieldLegend, FieldIndicator, FieldAction) | `field`, `fieldSet` (ported from UI SDK `components/field/*`) | none (no APG pattern; `group`, or a `<fieldset>` around a CheckboxGroup) | `components/Field` (Ark) |
| Input | `input` (`InputRoot`) + the Field's control attrs | none (native `textbox`) | `components/Input` (reads Ark's Field) |
| Textarea | `textarea` (`TextareaRoot`) + DS `useAutoResize` | none (native `textbox`) | `components/Textarea` (reads Ark's Field) |
| InputGroup | `inputGroup` (`InputGroup`) | none (`group`) | `components/InputGroup` (not Ark) |
| SearchInput | the lab InputGroup and Input + `InputClear` (`keepMounted="inert"`) | none (native `textbox`) | `components/SearchInput` (not Ark) |
| PasswordInput | `passwordInput` (`pressedState={false}`) + the lab Tooltip (R63) | none | `components/PasswordInput` (Ark Tooltip) |
| NumberInput | `numberInput` | `spinbutton` | `components/NumberInput` (Ark) |
| FileUpload | `fileInput` | none (a `role=button` dropzone over a native file input) | `components/FileUpload` (Ark) |
| NavRail | lab-local `navRail.primitive.ts` (`createRovingFocus`) + shortcut sequences | none (a `navigation` landmark; one tab stop over its links) | `components/NavRail` (`useArrowNav`, not Ark) |
| OverflowTooltip | `tooltip` (through the lab Tooltip) | `tooltip` | `components/OverflowTooltip` (Ark Tooltip) |
| Copyable | `createCopy` (`useCopy`) + the lab Tooltip | none (the child is the button) | `components/Copyable` (Ark Tooltip) |
| OverflowList | `bindOverflowFit` + the lab Popover | none (`dialog` for the "+N" popover) | `components/OverflowList` (Ark Popover) |
| ParameterPath | `bindOverflowFit` (`from: 'middle'`) + the lab Tooltip | none (`button` when folded and `expandable`) | `components/ParameterPath` (Ark Tooltip) |
| InlineEdit | `createInlineEdit` (`useInlineEdit`) + the lab Input, Textarea, NumberInput, Tooltip, Select, Calendar, TimeInput | none (`button` preview, native `textbox`) | `components/InlineEdit` (Ark editors) |
| EditableTextCell, EditableSelectCell (folder `EditableCell`) | `createInlineEdit` (`useInlineEdit`); the select cell is the lab Select's `trigger` slot (`usePart`) | none (`button` cell, native `textbox`; `combobox`) | `components/Table/EditableCell` (Ark Select); works in a plain `<td>`, no Table twin |
| FilterInput (FilterInput, FilterInputChip, FilterInputFieldMenu, FilterInputOperatorMenu, FilterInputValueMenu) | none of its own: DS's hooks and keyboard model on the lab DropdownMenu (+ kernel `anchor`), Popover (kernel root), Tooltip, ScrollArea, Calendar, OverflowTooltip | `menu` | `components/FilterInput` (Ark) |
| Attribute (Attribute, AttributeLabel, AttributeLabelInfo, AttributeValue, AttributeActions…) | none of its own: the DS parts re-exported, the actions on the lab DropdownMenu, the label info on the lab Tooltip, editors from the lab InlineEdit | `menu` (actions) | `components/Attribute` (Ark DropdownMenu, Tooltip) |
| Ip (Ip, IpAddress, IpCountry, IpList, IpPort, IpProvider) | none of its own: the DS parts re-exported, the address on the lab OverflowTooltip, the "+N" popovers on the lab Popover, the horizontal fit on `useOverflowItems` | none (`dialog` for the "+N" popover) | `components/Ip` (Ark Popover, Tooltip) |
| CodeSnippet (CodeSnippetRoot, CodeSnippetTabs, CodeSnippetTab, CodeSnippetContent, the copy / wrap / fullscreen buttons; the rest DS files) and InlineCodeSnippet | none of its own: the lab Tabs, ScrollArea, Button, ToggleButton, Copyable and Tooltip; fullscreen a `pushLayer` layer + `trapFocus` (no Zag) | `tabs` (tabs) | `components/CodeSnippet` (Ark Tabs, ScrollArea, Tooltip; Zag dismissable, focus-trap) |
| Canvas | `canvas` | none (no APG pattern; tests pin UI SDK's behavior) | none; UI SDK `canvas.tsx` is the oracle, look from DS tokens |
| Pagination | `pagination` (`paginationRange` ported from UI SDK) | none (navigation landmark) | `components/Pagination` (Ark) |
| Stepper | `stepper` | none | `components/Stepper` (Ark) |
| Avatar | `avatar` (image status ported from UI SDK) | none | `components/Avatar` (Ark) |
| Progress | `progress` (ported from UI SDK, on `gauge`; `valueText` only when named, a `live` value, `en-US`; clamps) | none (`progressbar`) | `components/Progress` (Ark) |
| SplashScreen | the lab Progress (DS's phase hooks and classes) | none | `components/SplashScreen` (no Ark; Ark Progress inside) |
| Timeline (Timeline, TimelineItem, TimelineConnector, TimelineIndicator, TimelineSeparator, TimelineContent, TimelineTitle, TimelineDescription) | `timeline` (ported from UI SDK; `interactive={false}`, the indicator a `decorative={false}` marker) + the lab Separator | none (`list`) | `components/Timeline` (no Ark) |
| Button, ButtonBase, Link | `button` (ported from UI SDK; `type="submit"` passed by Button, `loading` as `pending`) | none (native `button`; a link stays a link) | `components/Button`, `components/ButtonBase`, `components/Link` (no Ark) |
| ChainOfThought | `collapsible` (ported from UI SDK; the panel `keepMounted`, `data-state` written by the twin) | `disclosure` | `components/ChainOfThought` (no Ark) |
| Tree (the outline) | `collapsible` per collapsible item (the header's button the trigger) | `disclosure` | `components/Tree` (no Ark) |
| ResizablePanelGroup, ResizablePanel, ResizableHandle | `resizable` (ported from UI SDK; `step`/`largeStep` 5, `doubleClick: 'reset'`, layouts mapped by panel id, a number size as px, `data-separator` written by the twin) | `window-splitter` | `components/Resizable` (react-resizable-panels; oracle a browser recon of its stories) |
| Separator, FieldSeparator | `separator` (ported from UI SDK; `decorative` passed explicitly) | none (`separator`, or `none` when decorative) | `components/Separator`, `components/Field/FieldSeparator` (no Ark) |
| HoverCard | `hoverCard` | none | `components/HoverCard` (Ark) |
| OTPInput (folder `InputOTP`) | `otpInput` | none (native textboxes) | `components/InputOTP` (Ark) |
| ScrollArea | `scrollArea` (Zag's model, R156) | none (a native scroller) | `components/ScrollArea` (Ark) |
| Dialog | `dialog` (modal), with the shared panel core in `Drawer/lib/` (R152) | `dialog` | `components/Dialog` (Ark; the DS Drawer with `kind='dialog'`) |
| Drawer | `drawer` (side `right`, no swipe; its `size` triad is the width) on the shared panel core | `dialog` | `components/Drawer` (Ark) |
| Command | `dialog` (modal) + `command`, with the `bindShortcut` hotkey | `dialog` (content), `combobox` (input) | `components/Command` (Ark dialog, hand-written list) |
| Toast | `toast` store (`sharedToastStore`, realm-wide, R158) + `toastRegion` | none (a live region) | `components/Toast` (Ark) |
| Selection (Selection, SelectionAll, SelectionItem, SelectionBulkBar) | `createKeySelection` (`toggle` Shift ranges, K7) + the lab Checkbox + `whenExitEnds` presence | none (checkboxes; the bar a `toolbar` without its keys, as DS) | `components/Selection` (Ark Presence, Ark Checkbox) |
| FeedbackPulse | `rating` (ported from UI SDK; `max` 5, `loop` off) + a non-modal `pushLayer` + `createCountdown` | `radio-group` (the scale) | `components/FeedbackPulse` (Ark Presence) |
| Tour | `tour` (a page-level `dialog` layer, trap over the content and the target, R159) | `alertdialog` | `components/Tour` (Ark) |
| DateInput | `dateInput` | `spinbutton` | `components/DateInput` (react-aria) |
| TimeInput | `timeInput` | `spinbutton` | `components/TimeInput` (react-aria) |
| Calendar | `calendar` + `popover` | `grid` | `components/Calendar` (Ark) |
| DateRangeInput | `dateRangeInput` | `spinbutton` | `components/DateRangeInput` (react-aria) |
| FormatDateTime | none | none | `components/FormatDateTime` (date-fns, Ark Tooltip) |
| FormatDuration | none | none | `components/FormatDuration` (Ark Tooltip) |
| FormatNumber | none | none | `components/FormatNumber` (Ark Tooltip) |
| ImageCropper | `imageCropper` (frame-mode state from UI SDK, Zag's numbers; `cropImage` ported from UI SDK) | `slider` (a 2D slider on the selection; `patternProblems` pinned to six copied problems) | `components/ImageCropper` (Ark) |
| Code | none of its own: the DS file re-exported (Radix Slot for asChild) | none | `components/Code` (no Ark) |
| Heading | none of its own: the DS file re-exported (Radix Slot, no Ark) | none (native heading element) | `components/Heading` (no Ark) |
| Text | none (static typography: the DS file re-exported) | none (native `p`, or the `asChild` child) | `components/Text` (no Ark) |
| Stack (Stack, HStack, VStack) | none of its own: the DS files re-exported (layout) | none | `components/Stack` (no Ark) |
| Flex | none of its own: the DS file re-exported (layout) | none | `components/Flex` (no Ark) |
| Indicator | none of its own: the DS component re-exported (a styled span, no behavior) | none | `components/Indicator` (no Ark) |
| Kbd, KbdGroup | none (DS files re-exported; display-only) | none (`kbd`) | `components/Kbd` (no Ark) |
| List, ListItem, ListIcon | none: the DS parts re-exported (plain markup, CVA) | none (`list` / `listitem`) | `components/List` (no Ark) |
| Loader | none (the DS component re-exported) | none (decorative svg; a `role="status"` around it announces) | `components/Loader` (no Ark) |
| Logo | none of its own: the DS file re-exported (a static svg) | none | `components/Logo` (no Ark) |
| Overlay | none of its own: the DS file re-exported (a fixed scrim div) | none | `components/Overlay` (no Ark) |
| NumericBadge (NumericBadge) | none of its own: the DS component re-exported (a styled div / asChild Slot; Enter and Space activation are native key handlers with no state to own) | none (`button` when clickable) | `components/NumericBadge` (no Ark) |
| Badge | none of its own: the DS Badge re-exported (display chip; no role, keys or state) | none | `components/Badge` (no Ark) |
| HttpMethod (HttpMethod, HTTP_METHODS, HTTP_METHOD_COLOR, OTHER_METHOD_COLOR) | none of its own: the DS file re-exported (a DS Badge) | none | `components/HttpMethod` (no Ark) |
| ResponseCode (ResponseCode, getResponseCodeCategory, RESPONSE_CODE_COLOR) | none: the DS files re-exported (a DS Badge coloured by status class) | none | `components/ResponseCode` (no Ark) |
| WallyIcon | none of its own: the DS file re-exported (a static svg) | none | `components/WallyIcon` (no Ark) |
| WallySkeleton | none of its own: a copy of the DS file, the Chat parts imported by file to keep Ark out | none (`status`) | `components/WallySkeleton` (no Ark) |
| WallyAssistant (panel, data views, WallySuggestions, WallyPermissionsMenu, WallyCodeHighlighting; hooks, model, WallyContextChip the DS files) | none of its own: the DS files on the lab Chat, ChatInput, Conversation, ChatPermissions, Separator, AssistantMessage, MessageActions, Copyable, ChainOfThought, ApprovalCard, Button, SplitButton, DropdownMenu, CodeSnippet; relative time from lab/lib/formatDateTime | none (a region with a log; menu, switch, disclosure through its parts) | `components/WallyAssistant` (Ark through its parts) |
| UserMessage (UserMessage, UserMessageBubble, UserMessageShowMore) | none of its own: the DS parts re-exported; With Actions uses the lab Copyable and the lab MessageActions | none | `components/UserMessage` (no Ark) |
| AnimatedBackground (AnimatedBackground, PixelBackground, BlurBackground) | none of its own: the DS file re-exported (a canvas engine) | none (an `aria-hidden` canvas) | `components/AnimatedBackground` (no Ark) |
| UtilityPage | none of its own: the DS component re-exported (a card on the DS AnimatedBackground and Logo); stories pass lab Buttons | none | `components/UtilityPage` (no Ark) |
| AgentGlyph | none of its own: the DS component re-exported (a static `aria-hidden` svg) | none | `components/AgentGlyph` (no Ark) |
| EmptyState (EmptyState, EmptyStateIllustration, EmptyStateMessage, EmptyStateTitle, EmptyStateDescription, EmptyStateActions, EmptyStateLink) | none of its own: the DS parts re-exported, EmptyStateLink on the lab Link (`empty-state-api` #1) | none (`status`) | `components/EmptyState` (no Ark) |
| PasswordComplexity | none of its own: the DS file re-exported; the Interactive story types into the lab Input | none (`list`) | `components/PasswordComplexity` (no Ark) |
| Page (Page, PageHeader, PageHeaderGroup, PageTitle, PageDescription, PageActions, PageToolbar, PageContent, PageHostProvider) | none of its own: the DS parts re-exported; the stories put the lab Button, SearchInput and SegmentedTabs in the actions and toolbar | none (layout frame) | `components/Page` (no Ark) |
| Card (Card, CardHeader, CardTitle, CardContent, CardFooter) | none: the DS parts re-exported (plain markup, CVA, a delegated click) | none (a focusable div when it has a handler) | `components/Card` (no Ark) |
| Skeleton | none of its own: the DS component re-exported | none | `components/Skeleton` (no Ark) |
| SplitButton | none of its own: the DS file re-exported (a `group` div, CVA joins the facing corners); the halves are the lab Button, the menu half the lab DropdownMenuTrigger `asChild` | none (`group`) | `components/SplitButton` (no Ark) |
| TopHeader (TopHeader, TopHeaderLogo, TopHeaderActions, TopHeaderSeparator) | none (DS re-export; `TopHeaderLogo` `asChild` through Radix `Slot`) | none (`div`s, a link; the separator `role="none"`) | `components/TopHeader` (no Ark) |
| AgentAvatar | none of its own: the DS component re-exported | none (decorative svg, `role=img` with `label`) | `components/AgentAvatar` (no Ark) |
| ApprovalCard (ApprovalCard, ApprovalCardContent, ApprovalCardActions) | none of its own: the DS parts re-exported; stories compose the lab Button, SplitButton, DropdownMenu, CodeSnippet and Avatar | none (`group` named by the caption, `status` live region) | `components/ApprovalCard` (no Ark; the DS stories compose Ark DropdownMenu) |
| Tag, TagClose | none (DS file re-exported) | none (a focusable div; native remove button) | `components/Tag` (no Ark; the Selectable story's SelectButtonTag is the lab Select) |
| AgentLookBuilder (AGENT_SHAPES, AGENT_COLORS, AGENT_EYES, AGENT_PROPS, defaultLook, lookIssues, enableAgentLookLibrary) | none: the DS kit re-exported (data and functions, no component); the stories build the picker from the lab Select, Button, AgentAvatar and AgentGlyph | none | `components/AgentLookBuilder` (no Ark; the DS stories use the Ark Select) |
| Country (Country, CountryFlag, CountryName) | none of its own: the DS root and flag re-exported, the name on the lab OverflowTooltip | none (`tooltip` on a cut name) | `components/Country` (Ark Tooltip through CountryName) |
| Alert (Alert, AlertIcon, AlertContent, AlertTitle, AlertDescription, AlertControls, AlertClose) | none of its own: the root, icon, content and controls re-exported from DS; close on the lab Button and Tooltip, title and description on the lab OverflowTooltip | none (`alert`) | `components/Alert` (Ark Tooltip through Close, Title, Description) |
| Banner (Banner, BannerIcon, BannerContent, BannerTitle, BannerDescription, BannerLink, BannerControls, BannerClose) | none of its own: root, Content, Controls and Icon are the DS files re-exported; Close on the lab Button and Tooltip, Title and Description on the lab OverflowTooltip, Link on the lab Link | none (`status` region) | `components/Banner` (Ark Tooltip, OverflowTooltip) |
| Breadcrumbs (Breadcrumbs, BreadcrumbsItem, BreadcrumbsSeparator, BreadcrumbsEllipsis, BreadcrumbsScopeSwitcher) | shared DS trail with the lab DropdownMenu for folded levels and the scope switcher | `menu` (folded levels and scope switcher) | `components/Breadcrumbs` (Ark DropdownMenu) |
| MessageActions (MessageActions, MessageAction, MessageTimestamp) | none of its own: the row and timestamp are DS files re-exported; MessageAction is the lab Button in the lab Tooltip (no `ids`: the tooltip binds the trigger element) | none (`group` named "Message actions") | `components/MessageActions` (Ark Tooltip via the DS MessageAction) |
| ChatInput (ChatInput, ChatInputTextarea, ChatInputSubmit) | none of its own: the DS form and textarea re-exported, the submit on the lab Tooltip and Button | none (native textbox, button) | `components/ChatInput` (Ark Tooltip) |
| Chat (Chat, ChatHeader, ChatHeaderTitle, ChatHeaderActions, ChatBody, ChatFooter, ChatGreeting, ChatSuggestions, ChatSuggestion, ChatTrigger) | tooltip (ChatTrigger, via the lab Tooltip); the rest are the DS files re-exported | none (`region`, `log`, `group`, `button`) | `components/Chat` (no Ark but ChatTrigger) |
| CodeEditor (CodeEditorRoot, CodeEditorContent; the engine's find and replace panel; the rest DS files) | none of its own: the lab CodeSnippetFrame (kernel pushLayer + trapFocus) and CodeSnippet chrome; the search panel on the lab Input, ToggleButton, Button (engine index.ts and search.ts copied for that one import; `engine/testEngine.ts` mounts that copy for the DS engine tests) | none (textbox; search region) | `components/CodeEditor` (Zag via CodeSnippetFrame; Ark Field via Input) |
| ChatPermissions (ChatPermissions, ChatPermissionsTrigger, ChatPermissionsContent, ChatPermissionsItem) | none of its own: the lab Popover (root, content, PopoverTitle, usePopoverOpen), the trigger the lab Button in the lab Tooltip (no ids), rows the lab Switch; DS classes reused | dialog (non-modal), switch | components/ChatPermissions (Ark Popover, Tooltip, Switch) |
| NotificationCenter (NotificationCenter, NotificationCenterTrigger, NotificationCenterContent, NotificationCenterHeader, NotificationCenterTitle, NotificationCenterTabs, NotificationCenterBody, NotificationCenterItemTitle, NotificationCenterItemTime; list and item parts the DS file) | none of its own: the lab Popover (+ `PopoverTitle`, `usePopoverOpen`), Tabs, ScrollArea, Tooltip, Button, Separator and the lab formatter | `dialog` (non-modal), `tabs` | `components/NotificationCenter` (Ark Popover, Tabs, ScrollArea, Tooltip) |
| TableOfContents (TableOfContents, TableOfContentsItem) | none of its own: the DS item re-exported, the toggle on the lab Button, the Minimized popover on the kernel `PopoverRoot` + lab `PopoverContent` (`anchor`, `initialFocus='none'`, dashes press vetoed with `details.cancel()`) | none (`navigation` landmark; `dialog` for the popover) | `components/TableOfContents` (Ark Popover) |
| Conversation (Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton) | tooltip (ConversationScrollButton, via the lab Tooltip); the rest are the DS files re-exported | none (`log`, `button`) | `components/Conversation` (no Ark but the scroll button's Tooltip) |
| AssistantMessage (AssistantMessage, AssistantMessageContent, AssistantMessageLoader, AssistantMessageError, AssistantMessageMarkdown, AssistantMessageMarkdownCodeBlock, AssistantMessageMarkdownInlineCode, AssistantMessageMarkdownLink, AssistantMessageMarkdownTable) | none of its own: message, content, loader, error and table are DS files re-exported; the markdown renderer is the DS one with the code block and inline code on the lab CodeSnippet, links on the lab Link and hr on the lab Separator | none (article named "Wally", status loader, alert error) | components/AssistantMessage (Ark through the DS CodeSnippet) |
| RemoteShell (RemoteShell, RemoteShellPanel, RemoteShellBreadcrumb, RemoteShellContent) | none of its own: the DS shell, content, model, NavPanel and NavItemsList re-exported; the breadcrumb on the lab Breadcrumbs (scope switcher on the lab DropdownMenu), the panel's header actions on the lab Button and Tooltip | none (`navigation`; `menu` for the scope switcher) | `components/RemoteShell` (Ark Tooltip, Ark Menu through Breadcrumbs) |
| AppShell (AppShell, AppShellHeader, AppShellRail, AppShellRemote, AppShellAside) | none (DS re-export; stories' story-content rebuilt on the lab DropdownMenu, Command, NotificationCenter, Tabs, Tooltip, Avatar, NavRail, RemoteShell, ChatTrigger, WallyAssistant) | none (header, a region, aside landmark) | components/AppShell (no Ark; Ark only through its story content) |

Every lab component with an APG pattern passes `checkPattern` with 0 problems (Canvas has none: its
keys are pinned by unit tests and the UI SDK parity probe; TreeView with today's TreeView keys exempted;
Popover runs the `dialog` pattern non-modal; Slider without the Up/Down keys Ark ignores; Select runs `combobox` with the `'moved DOM focus'` exemption, because Ark moves DOM focus into the list and the lab follows it, ruling R16, and `listbox` with none (a content level is a dialog beside the tree, select-api #9); NumberInput runs `spinbutton`, R72; FileUpload has no pattern; step 10: Dialog and Drawer run `dialog`
on the content, Command `dialog` + `combobox`, Tour `alertdialog`; ScrollArea and Toast have
none; step 11: DateInput, TimeInput and DateRangeInput run `spinbutton` on a segment (TimeInput on a
24 hour hour, whose Home / End agree with its bounds); Calendar has no `grid` checker in
`testing/`, so explicit ARIA asserts pin its grid; FormatDateTime has no pattern; step 12: ImageCropper runs `slider` through `patternProblems`,
pinned to six copied problems: the vertical arrows move Y, ArrowRight moves the image right so the
X value falls, and Zag handles no Home / End). The step 9 twins (Pagination,
Stepper, Avatar, Progress, HoverCard, OTPInput) have no APG pattern and run no `checkPattern`: unit
tests and the probes in `docs/superpowers/specs/2026-12-01-behaviors-lab-step9-measurements.md` pin
them. Each `API.md` carries its migration table; `MIGRATION.md` is the cross-component ledger the
swap's migrator entries are written from.

## Differs from Ark (or from the counterpart)

These apply to every widget:

- `ref` and consumer props land on the interactive element (the `input`, `button` or `role="tab"`).
  `className`, `style` and `data-testid` stay on the visual wrapper, as the metrics contract asks.
- Inline `style` and CSS variables carry runtime geometry only, values measured at runtime (R160,
  which grows R93): virtual rows (each row's `top`, the sizer's `height`), scroll-area thumb,
  corner and `--scroll-area-overflow-*` vars (plus `user-select` on `html` during a thumb drag),
  Dialog/Drawer `width` and `--nested-same-kind-count`, toast stack vars, the measured toast
  height and the progress bar width, Tour clip path / spotlight / beacon, the kernel's
  `--layer-index`, the modal scroll lock on `html` (`overflow`, `scrollbar-gutter`,
  `--scrollbar-width`), and `autoPosition` output. A measured value is set with
  `el.style.setProperty` in a `bind`; a `width` prop may go through the React `style` prop.
  Everything else is Tailwind.
- Callbacks have the form `(value, details)` on every twin (`API_CONVENTIONS.md` §2; the older
  twins' gaps are in the backlog below). `details.cancel()` vetoes a change. Single-select takes `value: string | null`; `multiple` takes
  `string[]`. The step 9 twins' DS-shape callbacks were decided in step 9b (R132); each break is in
  `MIGRATION.md`.
- Ark/Zag types are gone from the Props. Where Ark had them, so is `ids` (and `readOnly` /
  `invalid` where a widget's API.md lists them as gone), along with
  `data-scope`/`data-part`, Zag ids and inline visually-hidden styles (the lab uses `sr-only`).
- Every lab form control reads the lab `Field`, not the DS (Ark) one: inside a DS `Field` it takes
  nothing. Own props win key by key, and `undefined` never erases the Field's value (R56).
- `aria-labelledby` and `aria-describedby` point only at a Label or Description that is mounted.
  Ark always points at its part id, so its references can dangle.
- Keyboard, clicks, focus and animations match the DS counterpart (measured with Playwright against
  the DS half of each story). The tab stops therefore follow the DS widget, per widget below.
  Only the widgets with no DS counterpart (Listbox, ToggleGroup, Toolbar, the Canvas nodes) have one tab stop
  with roving arrows.

Per widget:

- **Tabs**
  - The keyboard is the DS's: every enabled tab is a tab stop (the DS forces `tabIndex={0}` on
    every Ark trigger); arrows move and select, wrap and skip disabled tabs.
  - A panel is in the page only while selected, as Ark's (`keepMounted` keeps it from its first
    selection on); a tab's `aria-controls` is left out while its panel is out of the page.
  - The indicator is the primitive's `TabsIndicator` (Ark's inline position, `--left` / `--width`,
    a transition only while the selection moves).
  - `TabsList` takes a name, `ref` and props on the tablist.
  - New: `activationMode`, root `disabled`, `value: null`, `TabsContent keepMounted` (the DS
    `unmountOnExit={false}`, R207). Gone: `onChange` (now `onValueChange`), `lazyMount`,
    `unmountOnExit`.
  - Kept as in Ark: `TabsButton` and `TabsLineActions` sit inside the tablist (invalid ARIA) and have
    no `data-slot`. The lab stays horizontal only.
  - Parent CSS that selects Ark parts (`NotificationCenterTabs`, `CodeSnippetTabs`, Drawer) needs
    the `data-slot` selectors listed in Tabs/API.md → Parent CSS.
- **SegmentedTabs**
  - Everything listed for Tabs, except the tab stop. As in Ark, the selected tab is the only one,
    even when it is disabled (Tab then skips the tabs to the panel).
  - Not copied from Ark: with nothing selected (`value: null`) the first enabled tab takes Tab. In
    Ark no tab does, so the keyboard can't reach the tablist.
  - `SegmentedTabsList` can be named.
  - The root `data-slot` is the kernel's `tabs`, not `segmented-tabs`. Drawer's "Tabs follow the
    header" rule selects `+[data-scope=tabs]` and needs a `+[data-slot=tabs]` twin.
  - `fullWidth` sets `w-full` directly instead of using `[data-part]` selectors.
  - Kept as in Ark: `SegmentedTabsTriggerButton` sits inside the tab and is reachable by mouse only.
- **Accordion**
  - Each trigger sits in `role="heading"` with `aria-level` (`headingLevel`, default 3). Ark renders
    no heading and fails `checkPattern`.
  - `collapsible` is rejected together with `multiple`.
  - The open header that can't collapse (single, not `collapsible`) is `aria-disabled`; the click
    does nothing, as in Ark.
  - `disabled` and `value` belong on `AccordionItem`, not on the trigger.
  - The chevron is a `span`; Ark puts a `div` in a `button`.
- **Checkbox / CheckboxGroup**
  - The input is described by `CheckboxDescription` (new).
  - Gone: group `maxSelectedValues` and Ark `asChild` on the root. Group `readOnly` keeps the DS
    behavior (R213).
  - In a lab `Field` a single checkbox is the control part (the `FieldLabel` toggles it); in a
    group it takes nothing, and the group takes `disabled` / `invalid` from a fieldset-mode Field
    (Checkbox/API.md → In a lab Field).
  - Kept as in Ark: no `data-disabled` on the group, so the default variant's disabled CSS stays
    dead. That is a DS bug.
- **RadioGroup**
  - The keyboard is Ark's (the browser's native radio keys): Tab enters at the checked radio, else
    the first enabled one; arrows on both axes check the radio they reach and wrap; Home and End do
    nothing. The primitive does it, so it works without a `name`.
  - Without `name` nothing is submitted. Ark falls back to its generated id.
  - Group `readOnly` and `form` keep the DS behavior (R213). Gone: `data-focus` / `data-required`.
  - Known limit, same as Ark: a named group whose checked radio is disabled has no tab stop in the
    browser.
- **Switch**
  - The input has `role="switch"`. Ark renders a plain checkbox and fails `checkPattern switch`.
  - `a11yMode` becomes `SwitchIndicator variant='icons'`, and `SwitchControl` becomes
    `SwitchIndicator`.
  - Hover is tracked on `pointerenter`; Ark uses `pointermove`.
- **SegmentedControl**
  - The keyboard is Ark's: every enabled segment is a tab stop and arrows on it do nothing; Space or
    Enter checks it and focuses its radio, where arrows check and wrap.
  - Not copied from Ark: its focus ring vanishes once Space, Enter or a click focuses the radio
    inside the label. The lab keeps the ring while the label or its radio shows focus.
  - `onValueChange` replaces `onChange`.
  - The root `data-slot` is the kernel's `radio-group`.
  - Kept as in Ark: `vertical` orientation attributes on a horizontal row, and
    `SegmentedControlButton` as a second tab stop inside the radiogroup.
- **ToggleGroup**
  - With several items pressed, the tab stop is the first key of `value`, not the first pressed item
    in the DOM (Radix uses the DOM order).
  - No `aria-orientation` on the group, because `role="group"` does not allow it.
  - `deselectable` defaults to true.
  - Compared with `ToggleButton`: `aria-pressed` is added, `className` passes through, and variant,
    color and size are set per group.
- **Toolbar** (no Ark counterpart; Radix is the reference)
  - Disabled items are skipped and never hold the stop.
  - One `ToolbarItem` with `asChild` replaces Radix's Button and Link parts; `ToolbarInput` (a text
    field that keeps the arrows moving its caret) and `ToolbarGroup` (a disabled one disables its
    items) are UI SDK's. A nested lab ToggleGroup, ToggleButton or SegmentedControl joins the
    toolbar's roving through the primitive's `scope` (`useToolbarScope()`): it finds the toolbar
    through React context and, once mounted, joins only when it also sits inside it in the DOM, so
    one portalled out of the toolbar (a popover) keeps its own tab stop. A lab RadioGroup never
    joins (`scope={null}`), as UI SDK's Radio.
  - `type='button'` is the default.
- **Listbox** (compared with Ark Select options)
  - Focus moves into the option. There is no `data-highlighted` and no `aria-activedescendant`.
  - `multiple` adds Shift ranges and Ctrl/Cmd+A.
  - The entry stop is the first key of `value`.
  - `ListboxSeparator` is `role="none"`.
  - Out of scope: form participation, popup and trigger.
  - Virtualization (step 7, no oracle): `items` runs the keys over data, mounted or not; `virtual`
    windows the default rows, the Listbox being the scroller; the tab stop's row stays rendered
    (R89); PageUp / PageDown move ±10, virtual or not (R85).
  - Paging and find (step 8, no oracle; UI SDK has neither on its Listbox, R100): `onLoadMore` and
    `status` page the rows through the kernel gate. Focus on the last row (keys, not a click) or a
    scroll within 40 px of the end asks once, and the FilterCascade loading and error rows follow the
    last row. `virtual={{ findable: true }}` lets Ctrl/Cmd+F reach rows out of view (Chromium).
- **TreeView** (compared with today's hand-written `TreeView`)
  - Keys, tab stops, clicks and focus as today. Kept from today on purpose: Space on a checkbox
    checks it (today the row takes Space from its checkbox, so a keyboard can't check a branch).
  - Expansion lives on the root (`expanded` / `onExpandedChange`), and `value` is required on every
    item.
  - `selectedIds` becomes `value`, and `multiSelect` becomes `multiple`.
  - An item without an id becomes `selectable={false}`.
  - `TreeViewCheckbox` gives tri-state cascading checks (`checkStrategy`); it is the
    `role="checkbox"` (Ark's is a hidden input).
  - Names: `TreeView`, `TreeViewItem` and `TreeViewCheckbox` (DS `Tree` is a
    different component, R227); `TreeView.Item` is gone (flat exports);
    `data-slot` values stay `tree-view-*`, the slots look parity pairs with today's.
  - Not supported: `asChild` on `TreeView` and on `TreeViewItem`.
  - Flat mode (step 7, `items`; no oracle): UI SDK's keymap, not today's (R87): one tab stop,
    Up / Down / Home / End, Right / Left, `*` and typeahead over the visible rows, no page keys;
    `virtual` windows it, the TreeView being the scroller.
  - Paging and find (step 8, flat mode only; no oracle): `onLoadMore` and `status` page the root
    rows, as on Listbox; a nested-mode TreeView ignores `onLoadMore` with a dev warning, and its
    `status` error row has no Retry.
    `virtual={{ findable: true }}` finds the open rows; collapsed children are not rows.

- **Popover**
  - `onOpenChange(open, details)` and `defaultOpen`; `positioning` is the behaviors
    `PositionOptions`. `ids` is gone: a tooltip on the same button nests `TooltipTrigger asChild`
    around `PopoverTrigger asChild`, so the button shows the popover's `data-state`, as in Ark.
  - A consumer `data-slot` on `PopoverContent` does not replace the kernel's.
  - It does not nest with Ark overlays (spec step 3 §4): a press in one closes the other. With a
    modal it is worse (R155): a lab overlay inside an Ark modal cannot be clicked (Zag sets body
    `pointer-events:none`), and an Ark overlay inside a lab modal is `inert`. Lab modal stories
    therefore hold lab overlays only (Select, DropdownMenu, Popover, Tooltip, Tabs, Calendar:
    `WithNestedCalendar` holds the lab Calendar). This holds for every lab overlay below that says
    it does not nest with Ark overlays.
- **DropdownMenu** (checked side by side by a Playwright probe on the 10 stories with a DS half:
  213/224 rows match; the other 11 are the Ark bugs named below. Not probed: `NestedLayers`, which
  has no DS half, typing and Enter in a `DropdownMenuInput`, and Space on an item in Firefox.
  Enter and Space on an item click it, as Ark, checked by a probe on `Basic`)
  - Focus stays on the content (or on a `DropdownMenuInput`, which takes it on open), and the
    highlighted item is `aria-activedescendant` + `data-highlighted`, as in Ark. Keys, hover delays
    (200 ms open, 100 ms close), the submenu safe area, the 350 ms typeahead and the Tab trap are
    Ark's, measured (`docs/superpowers/specs/2026-11-18-behaviors-lab-step4-ark-measurements.md`).
  - Not copied from Ark: Escape in a submenu closing the whole chain (the lab closes one level),
    focus left on the body after a pointer select (the lab returns it to the trigger), a
    search field that can't type a space or move its caret, and typeahead that never reaches a
    checkbox item given no `value` (Ark matches its generated id; the lab matches its text).
  - Right to left comes from the trigger's computed direction, as the other lab composites:
    ArrowLeft opens a submenu, `left-start`. Today's menu has no `dir` from the DS, so it stays
    left to right.
  - `onOpenChange(open, details)`, `onHighlightChange(value, details)`, radio
    `onValueChange(value, details)`; `positioning` is `PositionOptions`. Gone: `ids`, `onRequestDismiss`
    (no layer event yet), and `id` on the trigger, context trigger, trigger item and content (the
    kernel owns those ids), and `modal` (it did nothing: Ark's menu is not modal).
  - The DS `ScrollArea` around the items is Ark's, so the content uses the lab `ScrollArea`.
  - It does not nest with Ark overlays, as Popover.
- **Select** (flat checked against `components/Select`, nested against `components/FilterCascade`,
  side by side by a Playwright probe on the 16 DS stories and the 6 nested and Apply stories:
  107/130 rows match; the other 23 are 22 runs into the Ark and FilterCascade bugs named below and
  R34, the search ARIA difference. The probe also checked SelectInput's "+N" folding against the
  DS, the nested panels' alignment against FilterCascade (with a scrolled previous panel, and after
  the highlight moves in the deepest level) and Tab in the levels. A second probe ran the 5 lazy,
  parent row and section stories (`ScopeFilter`, `Picked`, `ParentPicked`, `LoadError`,
  `NestedDisabled`) against FilterCascade's: 11/24 rows match, two of them after the kernel fixes
  it found; the other 13 are 7 runs into the FilterCascade bugs named below (L1c, E1, E2, E3, E4,
  R44 twice, one with R45), 3 × R53 (no pill trigger), the R37 list stop, and lab-only ARIA
  (`aria-selected` on the rows, no empty `aria-activedescendant`). Not probed: touch, forms,
  Firefox and Safari, and `ApplyFlat` / `ApplyNested`, which have no oracle and were checked
  alone)
  - A select-only combobox, as Ark's: DOM focus moves into the popup (the search field, else the
    listbox), and the highlighted option is `aria-activedescendant` + `data-highlighted`. Keys,
    typeahead (350 ms), Tab trap, outside press, focus return (a frame later) and the exit animation
    are Ark's, measured (`docs/superpowers/specs/2026-11-26-behaviors-lab-step5-ark-measurements.md`).
  - Nested: items with `children` and `SelectLevels`, one 320 px panel per open level, each lined up
    with the option that opened it, as FilterCascade's. `valueMode: 'path'` gives FilterCascade's
    `string[]`. `SelectApply` turns on a draft that Apply commits (no oracle).
  - Not copied from Ark: the highlight never scrolling into view, a highlight the search hides that
    keeps Enter and the arrows dead, Space after a finished typeahead read as typeahead, a selected
    value the search hides dropped from the hidden `<select>`, Enter on a footer button picking
    the highlighted option, the open after a chip's remove button highlighting the removed value,
    and a press on "+N" opening the select under its overflow popover.
  - Lazy levels (`hasChildren` + `loadChildren`) are the engine's: load on first highlight and on
    the picked path, dedupe, cache, Retry, abort on unmount, `aria-busy` and announcements. Also
    FilterCascade's parent row (`parentLabel`), `searchIn` / `searchThreshold`, a level render
    function with group labels and open-target rows, and sections with checkbox items.
  - Not copied from FilterCascade: the closed trigger without keys (R8), Space doing nothing in a
    level (R9), Enter on a search result storing one un-split key (R10), `aria-level` from 0 and
    `aria-expanded` on leaves (R26), an exit animation that never plays (always mounted, hidden
    at once), a loading or failed level that unmounts its highlighted parent row (R44), a click
    that loads a fresh branch twice (L1c), a Retry that submits forms (E1) and drops the focus
    to the body (E2) so the arrows go dead (E3), and Enter after ArrowRight on a failed branch
    picking its unmounted parent row (E4; the lab's is on screen), and a next panel lined up with
    an opener near the window's bottom pushed off screen, left behind when the previous panel
    scrolls (the lab clamps it to the window and re-aligns on panel scroll). `aria-busy` sits on
    the level, not an inner `div` (R45).
  - Not the same, documented: a nested search lists its matches as plain options outside any
    level; FilterCascade keeps them as treeitems in one level (R34; ARIA only: keys, pointer and
    picks match). Tab past the last stop stays in the popup, as in Ark's Select; FilterCascade's
    Tab leaves its open popup for the page (not copied), and skips the list between the search and
    a section row, where the lab keeps the list as a stop (R37: one Tab model in both modes).
  - Tab stops follow Ark's in Chromium: a list that scrolls with no stop inside is a stop after the
    list, as Chromium makes Ark's ScrollArea viewport keyboard-focusable. Firefox and Safari were
    not checked; a stop that refuses focus is skipped, so Tab never traps.
  - `value: string | null` single, `onValueChange(value, details)`, `onOpenChange(open, details)`,
    `onHighlightChange(value, details)`, `positioning` is `PositionOptions`. `disabled`,
    `invalid`, `required` and `readOnly` default to the lab `Field`'s (R65): the trigger takes
    the control id (a label click opens it, as UI SDK's), the label, description and error (Ark's trigger has no
    description). Gone: `ids`, `onSelect`, `loopFocus` and the rest listed in Select/API.md →
    Dropped.
  - Content levels (6c, R76–R81; no oracle, FilterCascade has none): an `isContent` node opens a
    `role=dialog` form level (`SelectLevels renderContent`, `SelectContentLevel toValue`) whose
    submit commits a custom value (`[...keys, contentKey, custom]` in path mode, single only). The
    `CustomRange` probe matched R79 on every step (keys, hover, Escape, Tab, commit). The fields
    reopen empty: `renderContent` gets no custom value yet.
  - Virtualization (step 7; no oracle, neither DS Select nor FilterCascade has one): `virtual`
    windows a flat `SelectContent` with no children and each `SelectLevels` panel (R91, R92), or
    a window written by hand with `useVirtualizer`, `SelectContent viewportRef` and
    `SelectOption index` (UI SDK's composition API). PageUp / PageDown go to the first / last row,
    virtual or not (R85; DS Select ignores them). See Select/API.md → Virtualization.
  - Paging and server search (step 8; UI SDK's Select is the oracle, `list.rows.spec.ts` "loading
    more", ported as the K, W and L probes; A1 probes the server search): `onLoadMore` and `status` page the flat list,
    the top panel and the search list (`data-load-more`), never a deeper panel (R103). The loading
    and error rows are FilterCascade's. `useSelectSearch(collection, { filter: false })` with
    `useAsyncOptions` keeps the server's results as they are (R106). `virtual.findable` works on
    the flat default rows only; in a popup Ctrl+F reaches only open content (R114).
  - The pill trigger (R53) and the search list as treeitems are the FilterCascade twin's (below).
  - `SelectSeparator` is the kernel `separator` (`role="none"`, `select-api` #8). The kernel select
    also has select-all, item and value icons, empty and status parts with result announcements
    (`query`, `announcement`), and `clears` / `alias` rows; the DS twin uses none of them but the
    separator, so it announces nothing (it passes no `query`).
- **FilterDropdown**
  - On the lab Select: the pill is `filterPillRecipe` / `filterPillTriggerRecipe` around the kernel
    trigger; «All» is a `clears` row and the "Selected" rows are `alias` rows, so the DS value
    mapping (`lib/values.ts`) is gone and the consumer, the form and an agent only ever see real
    values. The snapshot, the query's highlight reset, the locked width and the 16 e2e scenarios are
    DS's (`FilterDropdown/API.md`, `filter-dropdown-api` in MIGRATION.md).
  - It does not nest with Ark overlays, as Popover.
- **FilterCascade**
  - On the lab Select (`valueMode: 'path'`, nested levels) with DS's parts, slots, test ids and
    classes: the pill, the path segments and their tooltip, one panel per open level, the search
    list as one level of leaf `treeitem`s (the kernel's `inSearch`). Kernel keys are whole value
    paths, so values may repeat across levels. The DS bugs it does not copy are
    `filter-cascade-api` in MIGRATION.md; `FilterCascade/API.md` has the rest.
- **Tooltip**
  - Not copied from Ark: a disabled tooltip that never opens on hover again once enabled, and one
    Escape closing both a tooltip and the popover around it.
  - The trigger sets no id.

- **Slider**
  - Pointer, keys, focus and the `WithTooltip` bubble are Ark's, measured on all 14 stories:
    thumb presses keep their pixel grab offset, a track press jumps the closest thumb (ties go
    high, a stack at max moves its lowest thumb), large steps land on their own grid (63 Page Up is
    70), one change per pointermove, an end on release and after every handled key, focus a frame
    after the press, no pointer capture (`:hover` and the cursor follow the pointer).
  - A tick press is a track press; its click then lands the nearest thumb on the tick (a second
    end), as the DS `SliderMarks` on Ark.
  - Thumbs and ticks sit in a box inset by half a thumb inside `SliderControl` (Ark's "contain"
    alignment), placed with classes from the primitive's CSS variables instead of inline styles.
  - Gone: `thumbCollisionBehavior` (thumbs stop at each other, the DS default).
  - Not copied from Ark: on a quick click the `WithTooltip` bubble fades out at the page's top-left
    corner (Ark closes it before placing it).
  - In a lab `Field` the thumb is named by the `FieldLabel` and described by the
    `FieldDescription`, and `Field invalid` repaints it (`invalid || field.invalid`, the DS rule).
    `SliderInput` is the lab `Input` (Slider/API.md).
- **Field, Input, Textarea, PasswordInput** (checked side by side by a Playwright probe on 34
  paired stories, the 7 Field stories and every Input, Textarea and PasswordInput story with the
  wired Select, Slider, Checkbox and RadioGroup ones, plus the 2 primitive Field stories: DOM,
  look and behavior rows identical, or different only where it is named below. One ✗, a
  lab Tooltip crash under Storybook's accessor `focus`, was found and fixed in the kernel. Not
  probed: the Select search input in a Field (W6, pinned by a unit test), touch, Firefox and
  Safari)
  - Ark's DOM (R55): the ids `field::<id>`, `::label`, `::helper-text`, `::error-text`, the
    control `<id>`; `aria-describedby` and `aria-errormessage` only while the part is mounted (and
    the Field invalid, for the error).
  - Two control modes (R54): a lab control is the Field's control part; any other control inside,
    a native `<input>` too, is found and wired, keeping its own attributes. Ark wires only its own
    controls.
  - `own ?? field`, key by key (R56); an own `id` keeps the label's `for` on it (R57);
    `disabled` inherits from a fieldset-mode Field (R58); a direct `CheckboxGroup` child makes the
    Field a `<fieldset>` named by its legend (R59).
  - Not copied from Ark: `undefined` erasing the Field's value (the DS Select in a disabled Field
    stays enabled), the dangling `htmlFor` and legend `aria-labelledby`, `required` / `readOnly`
    on the `<fieldset>`, the duplicate `field::<id>::label` on the Checkbox and Switch label part,
    the Select trigger without a description, the Select search input taking the control id,
    `FieldIndicator` throwing outside a Field and `FieldAction` submitting its form.
  - Kept from DS: the dead `data-[invalid=true]` classes, `aria-invalid` / `aria-disabled` as
    `"true"` / `"false"` on Input and Textarea, the Textarea rows rule (a consumer `rows` is
    dropped without auto-resize), the PasswordInput toggle out of the Tab order (the DS story
    claims keyboard reach; it has none).
  - The Field stories `Basic` and `NumberInputs` (6c) hold the lab NumberInput; the probe matched
    both apart from the 6b-named differences, after one fix (an unnamed RadioGroup now gets a
    generated `name`, as Zag's).
- **NumberInput, FileUpload, OverflowTooltip** (6c; checked side by side by a Playwright probe on
  the 5 NumberInput, 13 FileUpload and 2 Field stories: 47 rows, 33 match, 10 differ only where a
  ruling or an oracle bug below names it, 3 were ✗ and fixed in the kernel (the number input
  group's `aria-invalid`, the caret at the end on mount, the unnamed radio group's `name`), and 1,
  N14 (an invalid Field with a `FieldError`), is in no story and pinned by unit tests. The 4
  primitive story checks match. Not probed: touch, paste, a real folder drop, Firefox and Safari)
  - NumberInput: Zag's keys (Alt steps by `smallStep`, no Page keys), hold timing (300 ms, then
    50 ms), the typed text and caret (R68) behind a `number | null` value (R216); the formats parse to Zag's values without
    `@internationalized/number` (R69). Callbacks take `(value, details)` (R67). Not copied: no
    `aria-errormessage` in an invalid Field (N14), the pre-clamp value in `onValueCommit` after a
    clamping blur, `onValueInvalid` on the way back into range, `data-focus` with no focus, and a
    `button.click()` that does nothing (NumberInput/API.md).
  - FileUpload: UI SDK's mechanics with Zag's rules and results (R73), the DS props and
    `data-slot`s unchanged. Not copied: a partly rejected pick submitted whole by a form (U4).
    A drop reads `dataTransfer.files` (no folders).
  - OverflowTooltip: the DS API on the lab Tooltip (R75). Not copied: the first hover ignored (U7);
    it also finds a truncated element inside its trigger.
  - Analytics and test ids stay at the DS's wrapper level (R71, NumberInput/ANALYTICS_GAPS.md).
- **Canvas** (no DS counterpart; UI SDK `canvas.tsx` at 220c1a0 is the oracle, checked step by step
  by a Playwright probe: 53/54 steps match, nothing skipped, the other is the message named below)
  - The control row is three plain buttons drawn like a ghost `Button`, each a tab stop, as in UI SDK.
  - Not copied from UI SDK: connecting a pair again announced "Connected …" while it disconnected
    (the one probe step); an edge change from a connection reported reason `imperative`; `1` and
    `c` acted with Ctrl, ⌘ or Alt held; the wheel went through React's passive `onWheel`, so Ctrl+wheel
    also zoomed the page and the wheel scrolled it (ours listens non-passively and prevents both).
  - The viewport is a triad (UI SDK keeps it internal); with none given, every node is fitted a
    frame after mounting, as in UI SDK.
  - The edges on screen mirror each change the kernel commits (UI SDK's root hands them to a
    render prop; our parts have none).
- **Step 9 twins** (Pagination, Stepper, Avatar, Progress, HoverCard, OTPInput). Each has the step
  9b API (`API_CONVENTIONS.md`); its breaks against DS are listed in `MIGRATION.md`. Zag markup
  is dropped on all of them (`data-scope` / `data-part`, `dir`, Zag ids);
  `data-orientation="horizontal"` stays where Ark had it. Probed side by side in
  `docs/superpowers/specs/2026-12-01-behaviors-lab-step9-measurements.md`.
  - Pagination: Zag's range (UI SDK `paginationRange`, pinned to Zag `getRange`), page count and
    page size reset after the commit (R117). Copied: the fixed "previous page"/"next page" labels
    (O2), focus dropping to the body when a step disables under the keyboard (O3), 0 pages (O4), no
    reset on a `total` change (O5). Not copied: `type='link'` / `getPageUrl` (O1, left out), the
    dropped part test ids (O6), the root `id` eaten as the Zag scope (O7: the root takes
    `ComponentProps<'nav'>`). The details gain `reason`.
  - Stepper: the raw step stored and clamped on read (Q1, copied); native `disabled` on
    `StepperPrevious` / `StepperNext` with the focus drop (Q3, copied). Not copied: a child
    `type="submit"` beating `type="button"` (Q2). Named: `aria-disabled` on a non-disableable
    `asChild` Previous/Next host (D5); `data-disabled` on a disabled Previous/Next; the kernel's
    `aria-current` and `role="group"` win over a consumer's; `data-complete` / `data-current` /
    `data-incomplete` dropped.
  - Avatar: Zag's status rules (initial `loading`, no `idle`, one callback per transition, removing
    `AvatarImage` gives `error` with no callback, R122); the image is checked again a microtask
    after bind, so a cached image paints no fallback frame. Named: the `asChild` merge order (D3:
    the Avatar's `data-slot` / `type` / `role` win over the child's), `loading='lazy'` under `hidden`
    (D6, copied), the `…-trigger` id inherited from the lab FileUpload.
  - Progress (since rebuilt on the `progress` primitive, which clamps: OB-3, OB-4 and OB-7 fixed; see `Progress/API.md`): no primitive at first (R123); Zag's value rules copied (midpoint default, unclamped, "NaN%" at
    `min == max`, `complete` only at `max`, the sweep ignores reduced motion: OB-2 … OB-6). Not
    copied: the mount throw out of range (OB-1) and `data-value="NaN"` (OB-7). Width from
    `--progress-value`; rest props land on the `progressbar` track (new). The value text is `showValue` in the
    `progress-value` slot.
  - HoverCard: Zag's timing (600 / 300 ms, any focus opens, Escape and outside press ignored while
    closing: D5, copied, R124); a re-hover during the exit reopens without unmounting. Not copied:
    `onOpenChange(false)` for a card that never opened (H1, R125), one Escape closing an in-card
    tooltip and the card (D6). `ids` is gone (nest `TooltipTrigger asChild`); the positioner gets
    a `{id}--positioner` test id (new); lab Tooltips under the card are held closed (R126). Check
    19 (inside a Drawer or Dialog) is deferred until a lab Dialog exists.
  - OTPInput: Zag's pin-input model (N cells plus a hidden input, microtask focus, paste after a
    frame, splice on Backspace / Delete, R128). Not copied: an invalid Field ignored (O1), a label
    click focusing the hidden input (O2), `readOnly` not blocking edits (O4). Copied: the
    description on the `aria-hidden` hidden input (O3). `id` lands verbatim on the root; `dir` is
    not a prop (R5). Analytics stay at wrapper level (`InputOTP/ANALYTICS_GAPS.md`).
  - The OverflowTooltip inside Stepper, Avatar and HoverCard opens on the first hover (U7, lab
    OverflowTooltip).
- **ScrollArea** (step 10, `ScrollArea/API.md`, `MIGRATION.md` → `scroll-area-api`). Zag's
  model copied (hover-only thumb incl. touch, min thumb 20, strict overflow, 1000 ms
  `data-scrolling`, track press jumps, no Escape during a drag; O3 `min-width: fit-content`
  kept). Fixed: RTL follows the page (O1), the viewport tab stop (O2), content growth (O4), late
  bars (O5), the visibility rules scoped to the area's own parts (O6), no first-frame overflow
  flags (O7), line-mode wheels (O8). Zag's inline geometry is Tailwind; the root's test id is the
  base of its parts only (children keep the outer cascade). Lab DropdownMenu and Select draw their
  lists with it (internal `ScrollAreaRoot`, `tabStop={false}`), so they gain the thumb drag, track
  press, wheel forwarding and the corner.
- **Dialog** (step 10, `Dialog/API.md`, `MIGRATION.md` → `dialog-api`). The kernel `dialog`
  primitive: Tab trap, an `inert` page and a ref-counted scroll lock one frame after open (OB-M3,
  M12; DS uses `aria-hidden` + body `pointer-events:none`), Escape and outside press from open,
  return focus as Zag's. Fixed: content test id (O1), reactive `width` (O2), "Close dialog" (O4),
  `DialogClose asChild` test id (O5), no `DialogPositioner` (O6), no dangling aria refs (O7), only
  logical children close with it (O8). Copied: the close tooltip opens on hover only.
  `closeOnOutsideClick` is `closeOnInteractOutside`; veto with `details.cancel()`.
  - It does not nest with Ark overlays, as Popover (the modal case: R155).
- **Drawer** (step 10, `Drawer/API.md`, `MIGRATION.md` → `drawer-api`). The lab Dialog's machinery
  and panel core, with a right-aligned positioner, the 25 % slide from the right and the x-axis
  push-back. Width is a triad (R153): `defaultWidth` (today's read-once `width`), a controlled
  `width`, `onWidthChange` (cancelable) and `onWidthCommit` (the last accepted width; DS handle
  `onResizeEnd`). The resize handle keeps the DS mousedown contract (mouse only, no keys) and is
  named "Resize" (O1). Non-modal drawers return focus by the DS `useNonModalFocusReturn` rules
  (kernel bind). Copied: non-modal Escape closes the top layer whatever has focus.
- **Command** (step 10, `Command/API.md`, `MIGRATION.md` → `command-api`). The
  kernel `dialog` (as the lab Dialog: `inert` page, scroll lock, trap) around the kernel `command`
  list: focus stays in the input, rows are `tabIndex=-1`, the highlight is shown from open
  (`autoHighlight`) and named by `aria-activedescendant`, Enter `.click()`s it. Fixed: SM-B1…B14
  (the hotkey on other layouts, uncontrolled and without repeat; the query reset through
  `onQueryChange`; a disabled link; the box above its backdrop in a Drawer). No context hook.
- **Toast** (step 10, `Toast/API.md`, `MIGRATION.md` → `toast-api`). The kernel toast store and
  `toastRegion` under the DS look (only the toast selector changed). `toaster` is create, update,
  dismiss and isVisible; `useToast()` returns it; `update(id, o)` / `dismiss(id?)`. Fixed: O1–O4,
  O6, O8, O9, O11–O14 (real title ids, a hidden page pauses, the region label, Escape respects
  `closable`, toasts past three wait, the bar follows the timer, one region per page, focus
  restored after a removal, per-reason pauses). The region is a persistent layer: a press on a toast closes no lab
  overlay, and a lab modal never makes it inert.
- **Tour** (step 10, `Tour/API.md`, `MIGRATION.md` → `tour-api`). The kernel `tour` machine (3 s
  target lookup, `scrollIntoView` + 100 ms, effects that keep the previous step until `show()`),
  one page-level layer per shown tour, a trap over the content and the target, the spotlight and
  the backdrop hole; DS look. No hook: status rides on `onOpenChange` details (`completed`,
  `skipped`, `dismissed`, `not-found`), both callbacks vetoable. Fixed: `next()` on the last step
  completes (O1), one status per close (O2), Skip is `skip` (O3), no `aria-label` over visible
  labels (O4), a `fixed` backdrop on scrolled pages (O5), the progress and default buttons count
  the shown steps (O7), focus returns to where the tour started (O8), no dangling aria refs (O9),
  the content clickable above its backdrop at every level (OB-M11), Tab reaches the target
  (OB-T1). Dropped: `type: 'floating'` and `arrow` (O6). Named: while a beacon waits the content
  is in the page, `hidden` (OB-T2); Escape closes an in-step lab tooltip first.
- **DateInput** (step 11, `DateInput/API.md`, `MIGRATION.md` → `date-input-api`). The kernel
  `dateInput` primitive draws DS's markup and classes (the segment group is
  `div[data-slot=input][role=group]` of contenteditable spinbuttons). Values are ISO strings
  (`2026-01-01`, `2026-01-01T22:00`) and `onValueChange(value, details)` is cancelable; `invalid`,
  `required`, `min`, `max` replace `error`, `isRequired`, `minValue`, `maxValue`. Fixed: blur fits
  `30 Feb` to `28 Feb` and emits (OB-DI1), `name` submits (OB-DI2), out of range is invalid
  (OB-DI3), Clear focuses the first segment (OB-DI8), `id` / `aria-*` reach the group (OB-DI9), a
  value that turns partial emits `null` and a typed year emits once (OB-DI10, OB-DI11), read-only
  segments stay spinbuttons with `aria-readonly` (OB-DI15), AM/PM first where the locale writes it
  first (OB-DI17). TimeDropdown: labels follow the field's hour cycle (OB-DI4), the focused segment
  points at the list (OB-DI6), options are out of the Tab order (OB-DI7); copied: the closed-list
  swallow (OB-DI5), seconds zeroed on a pick (OB-DI13), Escape with the list open closing an
  enclosing lab Drawer or Dialog too (T18-R2). Named: the description on the first shown segment
  (T6-R1), its wording (T6-R2), AM/PM `inputmode="text"` (T6-R3); no U+2066 / U+2069 literals
  (OB-R10).
- **TimeInput** (step 11, `TimeInput/API.md`, `time-input-api`). The DateInput body on the
  `timeInput` primitive, values `HH:mm[:ss]`; DateInput's fixes, TimeDropdown items and named items
  apply. Copied: on a 12 hour clock Home / End give 12 / 11 against `aria-valuemin` / `-max` 1 / 12.
- **Calendar** (step 11, `Calendar/API.md`, `calendar-api`). The kernel `calendar` primitive in a
  kernel `popover` (inline when no `CalendarContent`), DS look. ISO values: `mode='single'` takes an
  `ISODate` (or an `ISODateTime` with `showTime`), `mode='range'` a `[start, end | null]` tuple; a
  `month` / `defaultMonth` / `onMonthChange` triad replaces Ark's `focusedValue` (OB-C10, which froze
  navigation). Fixed: Space selects (OB-C2), `allowUnavailable={false}` refuses uncontrolled and a
  refused end keeps the start (OB-C5), one local today (OB-C6), a hover never moves DOM focus
  (OB-C7), presets resolved at the press in the local zone (OB-C8, OB-D1, OB-D2), preset keys only
  in the focused calendar and never with a modifier (OB-C9), the content unmounted while closed
  (OB-C15), focus after Reset, Apply and jump to today (OB-C16, OB-C14, OB-C17), the calendar live
  inside a lab modal (T18-R1). Copied: Home / End to the visible range's ends (OB-C1), DS's grid
  markup (OB-C4), the preset labels (OB-D3). Named: the trigger's `aria-haspopup="dialog"` and own
  name, the grid `aria-label`, focus on the content after a read-only open, the header's typed-start
  alignment and its reversed-end refusal when uncontrolled.
- **DateRangeInput** (step 11, `DateRangeInput/API.md`, `date-range-input-api`). The kernel
  `dateRangeInput` primitive, one segment order across both ends, value `[start, end]` or `null`.
  The compound start / end parts are gone (`ANALYTICS_GAPS.md`). Fixed: a reversed range is invalid
  and not emitted (OB-R1), one change per finished segment (OB-R2), read-only spinbuttons (OB-R4), a
  controlled `null` clears a partial range after blur (OB-R5), a mouse pick keeps focus (OB-R8), no
  U+2069 span (OB-R10), Clear focuses the first segment (OB-R11); added: a form control (OB-R3).
  Copied: the duplicate addon test id (OB-R6), the double disabled opacity. Named: T16-R1…R4.
- **FormatDateTime** (step 11, `FormatDateTime/API.md`, `format-date-time-api`, report-only). The
  lab formatter (`lib/formatDateTime.ts`, `Intl` only) and the lab Tooltip. Fixed: a date-only
  string is local midnight (OB-D4), 28–30 days inside a month read `1 month ago` (OB-D5). Copied:
  the 24 h default (OB-D6), `—` for null and invalid (OB-D8), the year dropped under a year (OB-D9).
- **FilterInput date menu** (step 11, now internal to the FilterInput twin, `FilterInput/API.md` →
  Date value menu): the first FilterInput piece, the
  inline lab Calendar with presets and Apply. Fixed: the frozen view (OB-F1), DOM focus following
  the tab stop (T17-R1). Named: the typed text moves only the month (T17-R2); open focus waits for
  the FilterInput twin (FM9).
- **ImageCropper** (step 12, `ImageCropper/API.md`, `MIGRATION.md` → `image-cropper-api`). The kernel
  `imageCropper` primitive (state in source pixels) with DS's classes; `ImageCropperGrid` is the DS
  file. `aspectRatio` replaces `outputSize`; `onCropChange(crop, details)` (a notification) and the
  kernel `cropImage(source, crop, options)` replace `ImageCropperContext` / `getCroppedImage`;
  `onZoomChange(zoom, details)` is cancelable. A controlled zoom keeps its anchor: an accepted wheel
  or pinch lands where the pointer was, also for several events before one commit, and a rejected
  or cancelled one moves nothing (R185). `onCropChange` fires in the mount commit for a cached
  image, a named exception to conventions §1 "never fire on mount", since the crop is the only way
  to read it (R196). Fixed: `cursor-grabbing` while panning (OB-IC1), no `data-disabled` on the
  viewport and selection (OB-IC2), a `deltaY === 0` wheel does nothing (OB-IC3), Ctrl / Meta / Alt +
  `+` / `-` reach the browser (OB-IC4), the pinch anchor on the live rect (OB-IC5), `pointercancel`
  ends a pan (OB-IC6), a resize keeps zoom and crop and an aspect change re-centres once (OB-IC7),
  an exact export rect (OB-IC8), a consumer `preventDefault` vetoes keys and presses (OB-IC9), no
  root `aria-live` (OB-IC10), a source change asks for `clamp(defaultZoom)` before load (OB-IC11),
  arrows follow the page direction with no root `dir` (OB-IC14), pinch zoom and wheel / keys during
  a pan (OB-IC15), the root says `loading` whenever not ready (OB-IC16). Copied: the frame measured
  with `getBoundingClientRect` (OB-IC12), ±0.1 per wheel event (OB-IC13). Named: T3-R5 (the source
  change is seen one microtask after the commit), T4 (a selection press before ready is not
  prevented), T8-R1 (wheel events before one commit compound; DS applies one), T8-R2 (an `<img>`
  with no `src` is `error`; DS stays `loading`).
- Older twins' convention gaps: step 9b spec §6 (F1–F13).

## Modality (step 10)

Dialog, Drawer, Command and Tour share one kernel stack (`packages/behaviors/src/behaviors/`):

- `tabbable` (ported from UI SDK) finds the stops; `focusTrap` (`trapFocus`) wraps Tab, pulls a
  capture `focusin` outside back unless it lands in a logical child layer (a lab Select inside a
  Dialog) or a persistent layer, and returns focus to `finalFocus` → trigger → the element focused
  when it activated, else the nearest element that survived (`returnFocus`), only when focus is on
  the body, inside the closing content or inside an active trap (`insideActiveTrap`); `focusVisible`
  only after the keyboard (R150). Initial focus lands one frame after open.
- `modal` (ported from UI SDK): `lockScroll` and `inertOutside`, ref-counted across nested modals
  and released after the last close (R147, R148). The page is made `inert`, not `aria-hidden`
  (OB-M3): live regions, `[data-announcer]` and persistent layers are never inert, and a lab
  popover opened after the freeze is kept (`Layer.keep`). The scroll lock puts
  `overflow: hidden` and `scrollbar-gutter: stable` on `html` (OB-M2; DS pads the body). The
  Task 6 probe found the backdrop, positioner and content widths equal to DS's with a classic
  scrollbar, so the padding fallback is not used.
- `layers`: the `dialog` preset, and `modal: () => true` makes the layer a wall. A press outside a
  modal dismisses only the layers above it and the modal itself, never one below; focus-outside
  never reaches it. Removing a layer sends `parent-close` to its open logical descendants only,
  so a Dialog closing while a sibling Drawer mounts keeps the Drawer (O8). `closeOnEscape=false`
  still consumes Escape. `bindPersistentLayer` (the toast region) keeps an element live and
  inside every trap above every modal (OB-M4: a press on a toast closes nothing).
- `--layer-index` counts every layer on the stack, tooltips included, as Zag's does (R154,
  copied): a tooltip open below a modal raises the modal's index by one. The z-index formulas
  stay monotonic, so the order never changes.
- iOS scroll lock (`touchOwner`, M1) is a manual device check, not probed.

## Dates (step 11)

Spec: `docs/superpowers/specs/2026-12-02-behaviors-lab-step11-dates-design.md`; probes in
`docs/superpowers/specs/2026-12-02-behaviors-lab-step11-measurements.md`.

- The kernel `date/` module (`packages/behaviors/src/date/`, ported from UI SDK) holds plain-date
  arithmetic, weeks, time, zones, presets, `Intl` formatting and parsing. Values are ISO strings
  (`API_CONVENTIONS.md` §6): `ISODate` `YYYY-MM-DD`, `ISOTime` `HH:mm[:ss]`, `ISODateTime`
  `YYYY-MM-DDTHH:mm[:ss]` (local wall clock, no zone), `ISOMonth` `YYYY-MM`; empty is `null`. No
  local-midnight `Date` enters the arithmetic (`noLocalMidnight.test.ts`).
- No date library: `noArk.test.ts` rejects `@internationalized/*`, react-aria, react-stately,
  `date-fns`, `dayjs`, `moment`, `luxon`, js-joda and Temporal polyfills, type-only imports
  included, from `packages/behaviors/src` and `src/lab`. The lab validates consumer values at its
  boundary (invalid → `null` with one dev warning).
- DS facts kept: English month and weekday labels, Sunday-start weeks, variable week rows (4 to 6),
  segment placeholders and the default hour cycle from the browser's language (the kernel's
  `userLocale`, `en-US` before connect); `DateFormatProvider` (`order`, `hourCycle`) wins where set.
  No `locale`, `weekStartsOn`, `timeZone` or `hourCycle` prop on a public twin.
- Today is read on connect and again on open, in the local zone, never in render (R166, OB-C6);
  presets resolve at the press (OB-C8), so a page left open past midnight stays right.
- The segmented field is contenteditable spans: every native `beforeinput` is prevented, a
  composition is reverted, React alone writes the text, and a segment buffers until finished (one
  change for a typed year).
- The lab formatter (`lib/formatDateTime.ts`) equals the DS date-fns formatters over a
  300k-row-per-zone sweep, except OB-D4 and OB-D5 (`formatDateTime.parity.test.ts`).
- FilterInput is a full twin (`FilterInput/API.md`) with its date menu inside; InlineEdit dates are
  on the lab Calendar and TimeInput; NotificationCenter time and SimpleCharts wait for their twins.

## Image cropper (step 12)

Spec: `docs/superpowers/specs/2026-12-02-behaviors-lab-step12-image-cropper-design.md`; probes in
`docs/superpowers/specs/2026-12-02-behaviors-lab-step12-measurements.md`.

- The kernel state is in source pixels: `zoom` is stored exactly and the crop size is always
  `fullCrop / zoom`, never rounded except in ARIA text (R186). The viewport-px paint (viewport size,
  image `transform`, selection rect) is derived by a closed form; a seeded test drives random wheel,
  key, nudge, pan and pinch sequences through it and through Zag's offset model and compares them
  within 1e-9 px (`imageCropperGeometry.test.ts`). The probe found the frames of Avatar, Landscape
  and Geometry pixel-identical to DS.
- One pointer map on Pointer Events (R187): the pan follows the document with no capture; a second
  pointer on the viewport pinches with Zag's `clamp(scale, 0.5, 2)^2` curve, clamped once per move,
  about the live midpoint. DS's pinch is unreachable (OB-IC15): its two-finger gesture is a pan of
  the first finger.
- A controlled zoom runs a transaction in an `onOptions` listener, once per commit, never in
  `sync` (R195): a request stores `pending` and waits for the commit after it, which lands it with
  its anchor, drops it (rejected or cancelled), or re-centres for an unrelated value.
- Zag's static inline styles (`overflow`, `touch-action`, `user-select`, `pointer-events`,
  `will-change`, `visibility` before measuring) are kernel slot styles from pure state (R198); the
  lab adds no stand-in classes, and its inline styles are runtime geometry only (R160).
- `cropImage` is a kernel export (`packages/behaviors/src/image/`, ported from UI SDK): it takes an
  `<img>`, a `Blob` or a URL (both decode through an `<img>`) and resolves `Blob | null` at an exact
  output size (R189).
- `ImageCropperGrid` is the DS file, re-exported (it is Ark-free); it moves into the lab at the swap.

## Conventions (step 13)

Spec: `docs/superpowers/specs/2026-12-02-behaviors-lab-step13-conventions-design.md`.

- Kernel words, UI SDK's vocabulary: `item-press`, `clear-press`, `action` (Apply and Cancel),
  `remove-press`, `step-key`, `list-navigation`, `track-press`, `input-commit`, `escape-key`,
  `focus-out`, `trigger-hover`, `trigger-focus`, `item-hover`; ours on top: `range-overflow` /
  `range-underflow`, `zoom-press` / `fit-press`; no synonyms left (R202).

- `imperative` means a kernel api call only; every user path sends its own word (R203).
- Restored with DS semantics: CheckboxGroup `readOnly`, RadioGroup `readOnly` / `form`,
  `TabsContent` / `SegmentedTabsContent` `keepMounted` (R207, R213).
- NumberInput `value` is `number | null`; the typed text is kernel state (R216).
- FileUpload rejections carry kernel reasons (`file-type`, `too-many-files`, …), not Zag codes.
- `conventions.test.ts` fails on an unkeyed details name, an `error?:` prop or a method-syntax
  callback (R219).

## Input family (agent toolkit phase 3)

Spec: `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-design.md`.

- **Stories** (then `primitives/` with the DS recipes, R345; now `packages/behaviors/stories/`): Combobox (Single, CreateOption,
  Multiple, Virtualized, Levels), Autocomplete (Basic, InlineComplete, Fuzzy), TokenInput (Mentions,
  Submit, Filters), TriggerMenu (Textarea, InTokenInput), StickToBottom (BuildLog), and the Agent
  playground's `/` command menu (removed with the playground) fed by `agentCommands`. They are
  behaviors primitives, not twins.
- **One engine under four twins** (L1-18): the lab Command, Listbox, DropdownMenu and
  Select now move their highlight through the behaviors listbox engine (`createListboxEngine`;
  `oneEngine.test.ts` in behaviors fails if one stops importing it). Parity runs, with no lab test
  edited: command against `src/lab` (2606 passed, Command included); listbox against `src/lab` (2606 passed, Listbox and
  `virtual.test` included); menu against DropdownMenu; select against `src/lab/Select` and
  `src/lab/FilterInput` (217 passed) and `src/lab` (2606 passed). Listbox keeps its roving focus
  (R348); Select keeps its own highlight pipeline, fed by the engine (R334).
- **No new twin, a §8-exit exception (R342).** (Since then FilterInput has a twin on DS's own hooks,
  `FilterInput/API.md`; the tokenInput rewrite below stays a backlog row.) DS FilterInput is the counterpart of token input
  and the trigger menu, DS ChatInput of the trigger menu; each twin is a lab step of its own with an
  Ark measurements spec. `FilterInput/filterTokensFit.test.ts` round-trips DS `Condition` literals
  through filter tokens under DS `FieldMetadata`. Combobox and autocomplete have no DS counterpart.
  Backlog rows: "FilterInput twin on tokenInput + triggerMenu", "ChatInput `/` and `@` on
  triggerMenu".

## Better than UI SDK (agent toolkit phase 4)

Spec: `docs/superpowers/specs/2026-12-02-behaviors-agent-toolkit-design.md`; measurements:
`docs/superpowers/specs/2026-12-03-agent-toolkit-phase4/`.

- **Checked against DS in a browser**: `lab:a11y` (above) and the DS e2e scenarios ported as
  `<Name>.scenarios.test.tsx`. `leaks.test.tsx` opens and closes every overlay twin 200 times;
  `agentView.test.tsx` checks that an agent can reach what it lists in every story.
- **New on the twins**, off by default: `dismissible` / `onDismissAttempt` on Dialog, Drawer and
  Popover, and an async `action` on a Dialog's or Drawer's close part (`API_CONVENTIONS.md` §7).
- **Compositions** (`Recipes/`): AttackLog, RuleTable, IncidentTimeline and FilterBuilder. The MCP
  server serves them as `get_example({ component: 'compositions', example: 'AttackLog' })`.
- **Size**: `pnpm --filter @wallarm-org/design-system size:twins` compares each twin with its DS
  component; it only reports.

## Hand-written instead of a behavior

Several widgets repeat the same code, which makes each one a candidate for a behavior:

| Hand-written code | Where | Behavior that would replace it |
| --- | --- | --- |
| Hover / press / focus-visible tracking, plus "a keyboard move marks focus visible" | `checkbox` (also used by `switch`), `radioGroup` | a shared interaction / focus-modality behavior |
| Native form glue: syncing the `indeterminate` property, re-syncing after a cancelled click, `form.reset()` → `change(initial, 'reset')` | `checkbox`, `checkboxGroup`, `radioGroup`, `switch` | `formControl` |
| Lists of mounted parts (`labelled` / `described` / group labels), so idrefs never dangle | `checkbox`, `radioGroup`, `listbox` | a "part is mounted" kernel helper |
| Item scope: `Trigger`, `Content` and `Indicator` take the item's `value` / `disabled` again, and a checkbox inside a group is wired by hand through `useRoot` | `accordion`, `radioGroup`, `checkbox` | a kernel item scope, which is the parent spec's public `usePart` |
| Tabs: root `disabled` in a lab context; scroll overflow copied from `components/Tabs` | lab Tabs, SegmentedTabs | a root `disabled` option, a scroll-area behavior |
| Roving key from `useId` for keyless items | `toolbar` | slot `keys` (parent spec §12) |
| Normalizing `keysOf(value)` in render | `toggleGroup`, lab ToggleGroupItem | a pure `selectedKeys(value)` next to `createSelection` |
| Multi-select keys (Ctrl/Cmd+A, Shift+arrow ranges, reading the modifiers for `selection.press`) | `listbox` | a multi-select keyboard layer over roving + selection |
| Registry of mounted rows → a tree collection; a `shape` counter; clicks and keys that bubble through nested treeitems (each row takes its own keys, the rest go on to its ancestors, as today); wiring of checked state | `tree` | a mounted-parts registry; `treeChecks` |
| Loader markup copied from `ButtonBase` | lab ToggleGroupItem | a shared `ButtonBase` content helper |
| The panel aligner (`PANEL_INSET` 9, a layout effect after every render) copied from `FilterCascadeContent` | lab SelectLevels | a "line up with the opener" layout helper, shared with FilterCascade once it moves onto the engine |
| `SearchInput`'s markup (the `InputGroup`, search icon and clear button) redrawn around the lab `Input` (the DS `SearchInput` renders the DS `Input`, which reads Ark's Field) | lab SelectSearchInput | an Ark-free `SearchInput` on the lab Input |
| The FieldLabel, FieldDescription, FieldError (icon + `Text`), FieldIndicator, FieldLegend and FieldAction markup, redrawn because the DS parts read Ark's Field (FieldLegend for the legend slot, FieldAction for `type`); their classes come from `components/Field/classes.ts` | lab Field parts | the parts on a Field context the DS can share |
| `OverflowList` redrawn on `useOverflowItems`, its "+N" popover on the lab `Popover` (`OverflowListMore` is on Ark's) | lab SelectInput chips | an overflow-list behavior |
| Detecting the empty state and branches by `displayName` | lab TreeView | kept from today's component |
| Marks published to the root (layout effect) for the value text; the dev thumb-count guard | lab Slider | kept from today's component |
| The upload lock (a loading row blocks the pickers) | lab FileUpload (from `components/FileUpload/FileUpload.tsx`) | a `fileInput` option (`blocked`) |
| The single-mode edited-file replace (a re-pick Zag's rules call `file-exists`, but with a newer `lastModified`, replaces the held file) | lab FileUpload | a `fileInput` option (compare by `lastModified` in single mode) |
| The page drop guard (a drop outside the dropzone does not open the file) | lab FileUpload | a `fileInput` option (`preventDocumentDrop`, Zag's) |
| Swallowing a drag over the component outside the dropzone | lab FileUpload | a `fileInput` option (the root as a drop target) |
| Multi-mode Replace (a row's own hidden input, checked with `checkFile` first, keeping the original on failure) | lab FileUploadItemReplaceTrigger | a `fileInput` option (`replaceFile(index, file)` with the rules) |
| Focus after Delete (the next row's Delete, else the previous, else the picker) | lab FileUploadItemDeleteTrigger | a `fileInput` option (focus on remove) |
| `checkFile`, a copy of `components/FileUpload/lib/checkFile.ts` on the kernel `acceptsFile` (R74) | lab FileUpload `lib/checkFile.ts` | a kernel `checkFile(file, rules)` export next to `acceptsFile` |
| The DS NumberInput classes, imported from `components/NumberInput/classes` (Ark-free) | lab NumberInput | none: shared as is |
