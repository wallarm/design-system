# Behaviors Lab, step 3: layers, Tooltip, Popover

Parent specs:
- `docs/superpowers/specs/2026-11-15-behaviors-kernel-design.md`, §6.4 Layers. This spec overrides its Zag bridge part (see §4).
- `docs/superpowers/specs/2026-11-15-behaviors-lab-step1-design.md`: the layout, story, gate and API rules all carry over unchanged.

## 1. Intent

The kernel gets its own layer stack, and the first two overlays are built on it: Tooltip and Popover. The user then checks them by hand in Storybook, as in step 1. Layers come first because Menu, nested Select, Dialog, Drawer and Toaster (steps 4 and 5) all stand on them. Canvas and Slider (step 2) move after this step (decided by the user).

## 2. Goals, non-goals, anti-goals

### Goals

- **Kernel, framework-agnostic** (`packages/behaviors/src/behaviors/`):
  - **layer stack:**
    - one stack shared by every copy of the package (`globalThis[Symbol.for('wds.layers@1')]`);
    - each layer has a logical `parent`, so nesting does not depend on where its DOM sits;
    - Escape closes the top layer only; a popover that refuses Escape still takes the key, a tooltip that refuses passes it down;
    - listeners go on `document` in the capture phase, like Zag, so a window listener can handle a key or press first;
    - a mouse press outside dismisses on `pointerdown` plus one frame (measured on Ark); a touch press waits for its `click`, so a scroll never dismisses;
    - focus moving outside dismisses a popover (measured on Ark), with the reason `'focus-outside'` and the option `dismissOnFocusOutside`;
    - an outside press or focus dismisses every layer it is outside of, down to the first that contains it; only layers open when the press or focus began count;
    - three dismiss reasons: `'escape'`, `'outside-press'`, `'focus-outside'`;
    - presets `popover` and `tooltip`.
  - **positioning:** a thin wrapper over `@floating-ui/dom` that sets `data-side` and `data-align`, plus the `--available-width`, `--available-height` and `--transform-origin` CSS variables. It takes the same options DS uses today: `placement`, `gutter`, `offset`, `flip`, `shift`, `sameWidth`.
  - **presence:** the content stays mounted until its exit animation ends. Promote the logic the lab Accordion already has (it handles `animationend` and `animationcancel`) into a shared behavior. Accordion then uses the shared one.
  - **z-order:** the `--layer-index` variable, so DS's `calc(50 + var(--layer-index) * 20)` and `syncLayerZIndex` keep working.
- **React surface** (`./react`): a `Portal` part and a `LayerParentContext` for logical nesting. Primitives bind layers in their slot `bind`, so no separate `useLayer` hook (plan-time call: it would have no consumer).
- **Primitives:** `tooltip` and `popover`, each with an unstyled example story.
- **Lab components:** `Tooltip` (`TooltipTrigger`, `TooltipContent`) and `Popover` (`PopoverTrigger`, `PopoverContent`). Each one looks and behaves like its DS counterpart, 1:1. The API follows step 1 §5.6.
  - The state triad is `open` / `defaultOpen` / `onOpenChange(open, details)`, and `details.cancel()` vetoes the change.
  - `positioning` is a DS-owned type, not Ark's.

### Non-goals

- **Modality:** the Tab trap, `inert` outside the layer and scroll lock. They move to step 5 with Dialog, where they have a consumer and can be checked.
- **Any bridge to Zag/Ark layers** (see §4).
- **The top-layer strategy** (`popover="manual"`), as in the kernel spec.
- Changing a shipped DS overlay, and exports, e2e or screenshots for lab stories. All of these are as in step 1.

### Anti-goals

- A lab overlay that only works when it is not mixed with Ark overlays and nobody notices. The story that mixes them must say so (§5.3).
- Any Zag or Ark import in `packages/behaviors` or in lab code. As in step 1, stories may import the Ark DS component for comparison.

## 3. Constraints

All the constraints in step 1 §3 apply. In addition:
- `@floating-ui/dom` becomes a runtime dependency of `@wallarm-org/behaviors`. It is the only one. Use the version already in the lockfile (1.8.0, which comes through Zag).
- Nothing may require the Popover API or the browser top layer. The browser minimum is unknown (kernel spec §3).
- **Behavior parity** follows the rule from step 1 review: no differences in behavior. That covers keyboard, mouse, hover, focus and animation. Measure Ark first, with Playwright against the dev Storybook, then match it. A clear Ark bug is not copied; it is named in the story overview and in the report. What may differ is the API, ARIA wiring that changes nothing the user does, and test ids.

## 4. Approaches (decided)

The kernel spec planned a Zag bridge (`src/lib/layers/zagBridge.ts`) so that our layers and Ark layers could nest during a gradual migration. **The user dropped it:** when overlays migrate, every DS component with an overlay moves to the new stack in one go, so the two stacks never meet in the DS.

**What this costs:**
- Until the migration, a lab overlay does not nest correctly inside an Ark overlay, or the other way round. Expect wrong outside-press, Escape and focus handling.
- After the migration, the same holds for a consumer app that uses Ark or Zag overlays directly next to DS overlays. The migration note must say so.

**What it saves:** bridge items 1–5 of kernel spec §6.4, including the Toaster ordering constraint, and the coexistence Playwright suite.

Kernel spec §6.4 gets a line pointing here.

## 5. Design

### 5.1 Layout

As in step 1 §5.1.

`packages/behaviors/src/behaviors/` gains:
- `layers.ts`;
- `position.ts`;
- `presence.ts`.

`packages/behaviors/src/primitives/` gains `tooltip/` and `popover/`.

`packages/design-system/src/lab/` gains `Tooltip/` and `Popover/`, plus their primitive stories.

### 5.2 Behavior to match (measure each on Ark, then pin it with a test)

**Tooltip**
- Opens on hover after `openDelay` and on keyboard focus. It does not open on pointer focus.
- Closes after `closeDelay`. Also, depending on the prop:
  - `closeOnPointerDown` closes it on pointer down;
  - `closeOnEscape` on Escape;
  - `closeOnScroll` on scroll.
- `interactive` keeps it open while the pointer is over the content.
- `disabled` stops it from opening.
- Moving between two tooltips with a delay pending opens the second one at once. Measure whether Ark's shared "warm" delay does this.
- Only one tooltip is open at a time.
- It never takes focus.
- ARIA: `aria-describedby` points to the content.

**Popover**
- Click on the trigger toggles it.
- Escape and outside press close it, and focus returns to the trigger.
- Focus moves into the content on open. Measure where it goes in Ark.
- Tab out of the content: measure whether Ark closes it.
- Ark's options and their DS defaults are `lazyMount`, `unmountOnExit`, `gutter: 8` and `offset.mainAxis: 12`.
- Controlled `open` / `onOpenChange` works.
- ARIA: `aria-expanded` and `aria-controls` on the trigger, `role="dialog"` on the content.

**Both**
- `data-side` and `data-state` drive the existing enter and exit animation classes. Exit plays in full before the content unmounts.
- Placement flips at the viewport edge, as Ark does with DS positioning defaults.
- Content portals to `document.body`, or to `PortalContainerContext` when one is given, as DS `lib/portal/Portal.tsx` does.
- Nesting: a tooltip inside a popover sits above it, and Escape closes the tooltip first.

### 5.3 Stories

One lab story per DS story, with lab and Ark side by side, as in step 1 §5.4.

| DS story | Lab story |
|---|---|
| Tooltip `Basic`, `WithDescription`, `WithKbd` | Paired with the Ark story. |
| Tooltip `WithNestedDialog` | **No lab story in this step.** It needs a Dialog, which arrives in step 5. Nesting the lab tooltip in an Ark Dialog would fail, as §4 explains. The lab Tooltip overview says so. |
| Popover `Basic`, `MinMaxWidth`, `MinMaxHeight` | Paired with the Ark story. |
| Popover `WithTooltip` | Lab Tooltip and lab Popover on one trigger. Today's DS composes the triggers through a shared `ids.trigger`; the lab composes them through nested `asChild`. The way the two triggers are composed is the builder's call. What the user sees must match: the tooltip is disabled while the popover is open. |

### 5.4 Gates

The gates are those of step 1 §5.5. Overlays add these:
- **`checkPattern`.** It uses the `tooltip` pattern for Tooltip, and the `dialog` pattern for Popover, run non-modal. Where the checker has no pattern for non-modal Popover, use the closest one, set it in our test, and name it in the report.
- **Kernel unit tests:**
  - stack order with a logical parent;
  - Escape goes to the top layer only;
  - outside press ignores clicks inside child layers;
  - `--layer-index` values;
  - presence waits for `animationend` and handles `animationcancel` and "no animation".
- **Single-copy test:** two module instances share one stack through the `globalThis` key.
- **Parity:** extend the parity script to cover hover with delays, focus by Tab versus by pointer, Escape, outside press, focus return, `data-side` and exit animation. It samples visibility over time. Every story shows ✓, or each ✗ is named as story content or a documented Ark bug.

## 6. Calls made while writing the spec (open to correction)

- **Where the UI SDK source comes from.** UI SDK is not vendored. The design is ported from [vercel-labs/ui](https://github.com/vercel-labs/ui) at commit `220c1a0`, the commit the kernel spec studied. The builder makes a shallow clone into the session scratchpad, reads `foundation/platform/layers.ts`, `popups/popup-behavior.ts` and `motion/presence.ts` there, and never copies the clone into the repo.
  - `plan()` is UI SDK's function that decides which layers close on Escape or on an outside press: the top one, and its children before it.
  - Deferred click-dismiss was the spec-time call: a pointerdown outside arms, the click dismisses. Task 1 measured Ark and replaced it: a mouse press dismisses on `pointerdown` plus one frame, once the press has moved focus; a touch press waits for its `click`. A drag that starts inside still keeps the layer, because the pointerdown was inside.
- **Outside press is DOM-blind about Ark.** A press outside the lab layer and every one of its logical children closes it, the way Ark closes on any outside press. Nothing filters Ark layer roots. In side-by-side stories, a click on the Ark half closes an open lab popover, and the reverse also holds. That matches today's DS.
- **z-order.** The lab stack sets `--layer-index` on its own content. It starts from 0, like Zag. The lab positions its content itself and has no Zag positioner, so `syncLayerZIndex` is neither used nor changed. A lab layer and an Ark layer never stay open together: each one's outside press closes the other. So their indices cannot visibly collide.
- **Where logic lives.**
  - **Kernel** (`behaviors/`) holds `layers`, `position` and `presence`, plus the shared tooltip warm-delay record. That record sits on the same `globalThis` stack record.
  - **Primitive configs** hold the open/close state and the triggers. For the tooltip that covers the hover delays, keyboard-versus-pointer focus and `interactive`. For the popover it covers toggle, dismiss and focus return. Unit tests sit next to them.
  - **React parts** call `useLayer` and render the portal.
  - Lab components only style the primitive and map props.
- **Ark bugs.** As in step 1: the builder decides what counts as a clear bug, does not stop to ask, and lists each one in the story overview and in the report. The user reviews the list in Storybook.
- **Popover `WithTooltip`.** The DS story stays as it is. The lab story composes the triggers its own way. Parity is judged only on what the user sees: open and close, the tooltip disabled while the popover is open, and focus return.

## 7. Left to the builder

- Internal shape of the layer record and `plan()`, port from UI SDK `foundation/platform/layers.ts` with the `any` types removed.
- Where shared tooltip delay state lives. It belongs in the layer stack's `globalThis` record or in a module of its own, but must survive two package copies.
- Names of the props inside `positioning`, as long as they are DS-owned and cover what DS stories pass today.
