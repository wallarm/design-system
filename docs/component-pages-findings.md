# Component pages: findings from the guide pass

Problems in the components themselves that surfaced while writing the docs-site guides
(`/component-page`, pass of 2026-12-09). Read from code, not all confirmed in a browser. Nothing
here was fixed: the pass only wrote guides. Sort into tickets in a batch.

## Keyboard cannot reach it

- `PasswordInput`: the eye button is `tabIndex={-1}`, so a keyboard user cannot reveal the password. The Basic story says the toggle is reachable by keyboard.
- `SearchInput`: the Clear button is `tabIndex={-1}`, `Esc` does not clear, and Clear does not return focus to the input.
- `SegmentedControl`: every segment is a tab stop and arrow keys do nothing, though the root is a radio group. Focus lands on a `<label>` with no role.
- `Tabs`: `TabsTrigger` hardcodes `tabIndex={0}`, so every tab is a tab stop. `SegmentedTabs` keeps the roving order, so the two siblings differ.
- `SegmentedTabs`: the three-dot menu of a pill is a `span` with `tabIndex={-1}`, shown on hover only, nested inside a `role="tab"` button.
- `TreeView`: no Up/Down navigation between rows; in a `selectable` tree a branch without an `id` cannot be opened from the keyboard; rows have no focus ring of their own.
- `Tree`: the collapsible header has no `aria-expanded` and no focus-visible style.
- `Tag`: always `tabIndex=0` on a `div` with no role and no Enter/Space, so a tag with `onClick` is focusable but not operable. `TagClose` has no focus ring.
- `Badge` with `onClick`: pointer cursor only, no role, tab stop or keys; it also calls `stopPropagation()`, against the metrics contract.
- `Card` with `onClick`: gets `tabIndex=0` but no role and no key handler.
- `Table`: `onMasterCellClick` is a click on the `<td>`, mouse only. The column resize handle is `tabIndex={-1}`.
- `InlineCodeSnippet`: copyable mode is a click handler on `<code>`, mouse only.
- `AttributeActionsTarget`: a `div` menu trigger with no `tabIndex` and no role.
- `IpList`: the "+N" controls are a `Link` with no `href` and a `Badge` used as a popover trigger.
- `FilterInput`: committed chip segments have `role='button'` but no `tabIndex` and no key handler.
- `SelectInput`: the clear-all control is an `<svg>` used as the clear trigger.
- `OverflowTooltip`: overflow detection starts on `pointerenter`, so it never opens on keyboard focus. Same for the truncation tooltips in `Alert`, `Banner`, `Toast`, `FormatDateTime`, `FormatDuration`, `FormatNumber`, `AttributeLabelInfo`.
- `TableOfContents`: the minimized popover opens on hover or tap only.
- `ConversationContent`: the log is `tabIndex={-1}`, so a history with nothing focusable cannot be scrolled from the keyboard.
- `ScrollArea`: the viewport is focusable only when content overflows on both axes, and has `outline-none`.
- `ChatInput` `disabled`: extra actions in the box get `pointer-events-none` but stay operable by keyboard.
- `MessageActions`: a hidden row is `opacity-0` but stays clickable by mouse while invisible.
- `InlineEdit`: after Enter or Esc no code returns focus to the preview.
- `DrawerResizeHandle`: a focusable button with no name, no visible focus, mouse-only resizing.

## No name or wrong role for screen readers

- `DateInput`, `TimeInput`, `DateRangeInput`: no accessible name. They do not read `Field` context and `aria-label` lands on a role-less div. Read-only segments are `aria-hidden`.
- `InputOTP`: passes `invalid={error}` with `error` defaulting to `false`, which overrides `Field`'s invalid state; cells are not tied to the label.
- `Switch` (and `ChatPermissionsItem`): the hidden input is a checkbox with no `role="switch"`.
- `Progress`: the accessible name is the value itself; no prop to name the operation.
- `Loader`, `Logo`, `WallyIcon`: bare SVGs with no role, name or `aria-hidden`; this carries into `SplashScreen` and `UtilityPage`.
- `Alert`: `role='alert'` for every color, so info and success interrupt the screen reader.
- `AlertClose`, `BannerClose`: `aria-label='close'` after `{...props}`, so it cannot be overridden. `DialogClose` is `DrawerClose`, so a dialog's close button says "Close drawer".
- `ToggleButton`: never sets `aria-pressed`; on and off is color only.
- `PasswordComplexity`: met / not met is color, icon and strikethrough only.
- `AgentAvatar`, `AgentGlyph`: the state (needs you, failed) lives only in the eyes. `AgentGlyph` silently drops `aria-label` and `role`.
- `SearchModal`: the dialog has no accessible name; the highlighted option is not announced.
- `Popover`: no title part, so the dialog has no name unless the consumer adds `aria-label`.
- `HoverCard`: content has no role and no link to its trigger.
- `FilterInput`: no `aria-controls` / `aria-activedescendant` on the combobox; its name is the placeholder.
- `SelectionItem` and the `Table` selection checkboxes: no accessible name.
- `Field`: the root is always `role='group'`, also around one input. `InputGroup` and its addons are unnamed groups.
- `EmptyState`: the title is a `<p>`; `role='status'` sits on a root that can hold buttons.
- `Accordion`: triggers are not wrapped in a heading.
- `FormatNumber`: `aria-label` on a role-less `span`. `Country`: the name is announced twice when flag and name are composed.
- `PaginationPrevious` / `Next`: the visible label differs from the accessible name.
- `BreadcrumbsScopeSwitcher`: `aria-haspopup='dialog'` but it opens a menu. The current breadcrumb is always a focusable button.
- `Link`: no visible keyboard focus (`outline-none`, no ring). A disabled `Link` still navigates on click.
- Hard-coded English names with no i18n prop: `MessageActions`, `UserMessage`, `WallySkeleton`, `Chat`, `AssistantMessage`.

## Behavior and API

- `ToggleButton`: `defaultValue?: boolean` collides with the native button `defaultValue`, so `<ToggleButton defaultValue>` fails type-check. `className` is silently dropped.
- `Copyable`: `onCopied` fires on click, not on success; `copied` is set unconditionally.
- `Resizable`: `autoSaveId` is documented as layout persistence but only becomes an `id`; nothing is saved.
- `SearchModal`: Cmd/Ctrl+K only calls `onOpenChange`; uncontrolled, the shortcut does nothing.
- `Drawer` non-modal: still closes on the first outside click (`closeOnOutsideClick` defaults to true), against the NonModal story.
- `FeedbackPulse`: the timeout runs only on the thank-you step and pauses on hover, not on focus.
- `NumberInput`: Home/End jump to MIN/MAX_SAFE_INTEGER when no `min`/`max` is set.
- `DateRangeInput`: no `minValue` / `maxValue` / `name` / `isRequired`, unlike its siblings. `showTimeDropdown` blocks typing digits in time segments.
- `InlineEdit`: during an uncontrolled async commit the preview spinner never shows; tooltip says "Discard", the label says "Cancel".
- `UserMessage`: `showMore={null}` on long text clips at 11 lines with no way to expand.
- `Stack`: silently drops bare string children.
- `InputGroup`: `size` does not reach the `Input` inside. `InputGroupInput.tsx` is an empty file.
- `Country`: default size is `small` in props and `medium` in context.
- `Kbd`, `KbdGroup`, `Heading`: `className` is silently dropped. `Text`: `ref` typed as heading on a `<p>`; `md` and `sm` are both 14/20. `Code` renders a `<p>` and never uses its `ref`.
- `SplashScreen`: no timeout and no minimum display time.
- `FileUploadTrigger` defaults to primary / brand / large, so a default picker competes with Save.
- `SegmentedTabs` `indicator`: the dot shows only while the pill is selected, but the story says it marks saved views.
- `AgentLookBuilder` is not a component (data and functions only); its Properties tab is odd.

## Look and tokens

- `Link`: `active:text-link-default` points at a missing utility (probably `text-text-link-default`).
- `TabsListScrollButton`: literal `bg-white`, `from-white`, `var(--color-slate-200)`; wrong in dark and branded themes.
- `Field`: `group-data-[disabled=true]` and `data-[invalid=true]` selectors look dead (Ark sets the attribute empty), so a disabled field's label is probably not dimmed.
- `AssistantMessageMarkdown`: `strong` is `font-semibold`, against the no-bold rule.
- `BannerTitle`, `Text`: `line-clamp-${n}` built at runtime; check the class is generated.
- No reduced-motion handling: `Loader`, indeterminate `Progress`, the `AppShell` first-load entrance.
- Missing `data-slot`: `Loader`, `Heading`, `Text`, `Code`, the line `Separator`.

## Stale docs and stories

- `AgentAvatar`: `shadow` says "96 px and up"; there is no 96 size.
- `Alert`: JSDoc says a default clamp of 4 lines (there is none) and names a non-existent `AlertActions`.
- `FilterCascadeTrigger`: JSDoc describes a "·" separator the code does not render.
- `Field` story description lists three inputs that read field context; seven do. `Basic` uses "Evil Rabbit".
- `TabsButton` JSDoc describes SegmentedControl; `SegmentedControl` JSDoc says "controlled".
- `OverflowTooltip` NestedElements story claims behavior the code does not have.
- `FeedbackPulse` description says a timeout dismisses an ignored question; it does not.
- `Skeleton` story calls the default "transparent"; it draws a shimmer.
- `Breadcrumbs` WithTruncation story ships a tooltip that says "WIP". `Tour` story: "Welcome on a board!".
- Toast position: three sources say three things (bottom right, bottom center, the Toaster classes).
- British spelling and em dashes in story descriptions (`AgentLookBuilder`, the display family, `Chat`, the filter family); `Chat` story text has Figma node ids. `FileUpload` and `FilterCascade` product copy has em dashes.
- `OverflowTooltipTrigger.tsx` uses `any` three times.
- `FilterInput` metadata merges five story files, so `Default` repeats four times.
- Old agent guides on `origin/llm-design-context` are stale for: `Table` (recommends an actions column), `NumericBadge`, `NumberInput`, `InputOTP`, `Input`, `InputGroup`, `Textarea`, `Select`, `Field`, `Popover`, `Tour`, `EmptyState`, `Skeleton`, `FormatDateTime`, `Attribute`, `CodeSnippet`.

## Added by the reference check (2026-12-10)

Gaps that showed up when the guides were compared with Astryx, Geist, Carbon, Primer, Atlassian, Pajamas, Nord and others. The norm is in brackets.

- `Link`: no underline at rest in running text and no prop to turn it on, so an inline link differs by color alone (Carbon, Pajamas, Atlassian require the underline).
- `Copyable`: no live region, so the copy is not announced; a swapped label alone is not reliably read (Astryx, Primer).
- `TabsList`: accepts only `className` and `children`, so the tab list cannot be named with `aria-label` (Geist, Nord).
- `CardTitle`: renders a `div`, not a heading (Pajamas, Nord).
- `Textarea`: no built-in character counter (Astryx, Carbon, Atlassian, Nord ship one).
- `AppShell`: no skip link and no `<main>` landmark (Astryx, Carbon, Atlassian build them in).
- `TimeInput` with `showTimeDropdown`: typing is turned off (Atlassian keeps typing next to the list).
- `FormatDuration`: compact units ("1m") read badly in screen readers; no spelled-out label (Primer).
- `Attribute`: no programmatic tie between label and value (Astryx, Geist use term / definition markup).
- `HoverCard`: content cannot be reached from the keyboard (Geist, Astryx).
- `InlineEdit`: no clean setting for long text: `submitMode='enter'` discards on blur, `'none'` leaves a pointer-only Save.
- `Heading`: default weight is `bold`, against the Medium-only rule.
- No disabled-reason prop on `Checkbox`, `Radio`, `Switch` (Astryx has `disabledMessage`).
- `Selection`: the guide says not to color a bar action destructive, the `InsideDrawer` story does. Pick one.
- `SegmentedTabs` `WithIcons` story mixes icon-only and icon-with-text pills.
- `create-edit-forms` pattern story comment says the description stays with the error; the `Field` guide says the error replaces it.

Design decisions, settled by Artem on 2026-12-10:

- `ApprovalCard`: approve first stays.
- `Select`: a disabled option stays in the list when the user should know it exists (a paid feature); an irrelevant one is removed.
- `Text`: quiet by color first; a caption may also step down in size.
- `Link`: "don't disable a link" stays.
- `MessageActions`: hidden until hover stays.
- Loader / Progress threshold is about five seconds; a rare longer wait is fine.
