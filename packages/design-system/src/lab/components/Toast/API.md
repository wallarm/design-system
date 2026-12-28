# Lab Toast — API

DS `Toast` on the kernel toast primitives (R158): the realm store (`sharedToastStore`,
`wds.toaster@1`) holds the toasts, `toastRegion` runs the timers, the stack geometry (Zag's CSS
variables), the hotkey, the pause and the focus restore. The look is DS's: `toastVariants`, the
region class string (only the selector `[data-scope=toast][data-part=root]` → `[data-slot=toast]`),
`ToastIcon` (by path), `Text`, `Button`, `Loader`, the icons; the lab `OverflowTooltip` and
`Tooltip`. No Ark/Zag type or import.

## Sketch

```tsx
<Toaster />   // once, at the app root

const toast = useToast();          // the same object as `toaster`
const id = toast.create({ title: 'Saving', type: 'loading' });
toast.update(id, { title: 'Saved', type: 'success', duration: undefined });   // success default, 2000 ms
toast.create({
  title: 'Message sent',
  type: 'success',
  actions: (
    <ToastActions>
      <Button variant='secondary' size='small' color='neutral-alt' onClick={undo}>Undo</Button>
    </ToastActions>
  ),
});
toast.dismiss(id);
```

## Exports

```ts
interface ToasterApi {
  create(options: ToastOptions): string;                    // upsert by id
  update(id: string, options: ToastUpdateOptions): string;
  dismiss(id?: string): void;                               // animated (200 ms); no id = all
  isVisible(id: string): boolean;
}
const toaster: ToasterApi;
const useToast: () => ToasterApi;                           // returns `toaster`
type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading' | 'default';
type ToastVariant = 'simple' | 'extended';
interface ToastOptions { id?: string; title?: string; description?: string; type?: ToastType; variant?: ToastVariant;
  icon?: ReactNode; actions?: ReactNode; closable?: boolean; duration?: number }
type ToastUpdateOptions = Omit<ToastOptions, 'id'>;
interface ToasterProps extends TestableProps {}             // `data-testid` on the region
interface ToastActionsProps { children?: ReactNode }       // DS `ToastActions` has no Props export
const Toaster: (props: ToasterProps) => ReactElement | null;
const ToastActions: (props: ToastActionsProps) => ReactElement;
```

The `Toast` renderer is internal (`Toast.tsx`, not exported; row 5).

## Store rules

- `create`: `type` omitted or `undefined` is `'info'` (O5); a `description` forces `extended`;
  `duration ?? (extended ? 10000 : 5000)` from this call's options (DS `create`); `loading` and a
  duration that is non-finite or above 2^31−1 persist (`Number.MAX_SAFE_INTEGER`, `Infinity`).
  With a showing id it merges in place (Zag `{ ...toast, ...data }`) and restarts the timer only
  when the type or duration changed (a repeated "Copied" does not extend).
- `update(id, o)`: Zag `create({ ...toast, ...o })`. An absent `duration` key keeps the stored
  duration; a present `undefined` takes Zag's type default (success 2000, loading `Infinity`, else
  5000: DS `UpdateLoadingToSuccess`). An absent `type` keeps the stored type, an explicit
  `undefined` is `'info'`. A gone id is created again (O7, copied).
- `dismiss(id?)` closes now (`data-state="closed"`, the 150 ms CSS exit) and removes after
  `REMOVE_DELAY` (200 ms). `isVisible` is present and not closing.

## DOM

| Part | element | `data-slot` | test id |
| --- | --- | --- | --- |
| region | `div role=region tabindex=-1` (kernel `Portal`, the DS portal container) | `toast-region` | the `Toaster`'s `data-testid` |
| toast | `div role=status tabindex=0`, Zag's two `[data-ghost]` children | `toast` | its id |
| icon | DS `ToastIcon` | — | `{id}--icon` |
| title / description | DS `Text` (`p`) in the lab `OverflowTooltip` | `toast-title` / `toast-description` | `{id}--title` / `--description` |
| actions | `div` (`ToastActions`) | — | `{id}--actions` |
| close | DS ghost `Button aria-label="Close"` in the lab `Tooltip` "Close" | `toast-close` | `{id}--close` |

Kept by name for DS CSS: `data-state`, `data-type`, `data-first`, `data-stack`, `data-paused`,
`data-mounted`, the toast vars (`--x`, `--y`, `--scale`, `--z-index`, `--height`, `--opacity`,
`--offset`, `--index`, `--initial-height`, `--duration`, …) and the region's `--gap` /
`--first-height`. Gone (row 6): `data-scope` / `data-part`, `toast:<id>` element ids,
`toast-group:bottom`, `dir`, `data-placement` / `side` / `align` / `sibling` / `overlap`.

## Named items

Oracle bugs (recon `toast.md` §2; probe `2026-12-01-behaviors-lab-step10-measurements.md` → Task 12):

| id | DS | Lab |
| --- | --- | --- |
| O1 | `aria-labelledby` / `aria-describedby` name ids that are never rendered | the title and description carry real ids, referenced only while rendered |
| O2 | a hidden page never pauses (Zag `PAUSE_ALL` is unhandled) | a hidden page pauses every timer with the time kept |
| O3 | region label "Notifications, bottom (alt+T)" | "Notifications" + `aria-keyshortcuts="Alt+T"` |
| O4 | Escape on a focused toast dismisses a `closable: false` one | Escape respects `closable` (and a `defaultPrevented` press) |
| O5 | an omitted `type` is info, an explicit `undefined` has no icon | **copied** (info), with `undefined` normalised to info |
| O6 | toasts past three are hidden by CSS and expire unseen | they wait hidden at their stack place (behind three open toasts) with timers stopped, and slide in as one in front starts closing |
| O7 | `update` on a removed id creates it again | **copied** (upsert is the DS contract) |
| O8 | the progress bar keeps its own clock: not restarted with the timer, and sized by a stale default after an update (3 % vs the timer's 15 %, probe row 6) | the bar is the behaviors `ToastProgress` part: a CSS animation over `--toast-duration` (no rAF), seeked to the kernel timer, frozen on `data-paused`, back to 0 on a restart. A toast that never expires gets no bar (DS's never grows there) |
| O9 | a second `Toaster` (ClickToCopy stories) renders every toast twice | only the first mounted `Toaster` renders; the next takes over when it unmounts |
| O10 | a custom icon keeps its className color by a `'text-'` substring test (`text-sm` counts) | **copied** |
| O11 | focus inside a toast that is removed drops to `body` (Chrome sends no `focusout`) | one frame after a removal the region restores focus to where it came from (Task 11 ruling); while the pointer is still over the region (a mouse Close) the restore waits until it leaves, as Zag's `lastFocusedEl`, except when focus came from an open modal (`insideActiveTrap`): then it goes back at once, so focus never leaves the modal (Task 16 probe B7, equal to DS) |
| O12 | one store-wide pause: a pointer leave resumes even while focus is inside | pause reasons are separate: a leave with focus inside stays paused until focus leaves (Task 11 ruling) |
| O13 | the region re-collapses at one toast and never resumes while it stays collapsed | it collapses, stays paused while the pointer or focus is inside, and leaving resumes (Task 11 ruling) |
| O14 | touch taps expand and pause (Zag mouse events) | touch pointers are ignored, as UI SDK `watchAttention` (Task 11 ruling) |
| O15 | focus from a mouse press (a click on Close or an action that keeps the toast) pauses and expands like keyboard focus (Zag `focusin`) | **deliberate divergence** (UI SDK ea96a17d): only keyboard focus, Alt+T or focus restored by the keyboard pauses and expands; a mouse-focused button no longer holds the timers once the pointer leaves |
| O16 | a toast closing under the pointer moves away, the pointer falls out of the region and the stack collapses and resumes mid-exit | **deliberate divergence** (UI SDK ea96a17d): the stack stays expanded and paused until that toast is removed, then collapses if the pointer has left |

Actions: `actions` stays ReactNode in `ToastActions`. A button may opt into the behaviors
`ToastAction` (`<ToastAction asChild onAction={…}>`): it dismisses the toast after `onAction`, is
pending (`data-pending`, `aria-busy`, `aria-disabled`) while its Promise runs and holds the toast's
timer. DS buttons with their own `onClick` work as before.

Equal by design: `--duration` is the toast's full duration (`MAX_SAFE_INTEGER` for loading), as Zag
writes it; DS CSS never reads it. Not ported (spec §5): swipe, `promise`, `onDismiss`, typed
shortcuts, assertive announcements, placements other than bottom. The window-blur pause is the
behaviors region's `pauseOnWindowBlur`, off by default as in DS; the `Toaster` doesn't expose it or
`pauseOnHover` (on, as in DS).

Lab story notes: each lab story mounts the lab `Toaster`; the preview's DS `SingletonToaster` also
listens for Alt+T, so on a lab story page the two regions compete for focus (R5: probed with the DS
region removed). `CustomIconColors` uses `lab-custom-icon-<name>` ids beside DS's `custom-icon-<name>`;
`UpdateLoadingToSuccess` addresses its toast by a fixed id instead of a ref.

## Migration (`toast-api`, `../MIGRATION.md`)

| # | Change |
| --- | --- |
| 1 | `useToast().update({ id, ...o })` → `update(id, o)` |
| 2 | `dismiss({ id })` → `dismiss(id)` |
| 3 | `remove`, `getCount`, `pause` / `resume`, `expand` / `collapse`, `promise`, typed shortcuts, `getVisibleToasts`, `isDismissed`, `subscribe`, `attrs`, `__arkToaster` removed |
| 4 | `priority` removed |
| 5 | `Toast` renderer unexported |
| 6 | Ark DOM gone → `data-slot=toast` / `toast-region` |
| 7 | O1–O4, O6, O8, O9, O11–O16 |
| 8 | `UseToastReturn`, `CreateToastOptions`, `UpdateToastOptions`, `DismissToastOptions` → `ToasterApi`, `ToastOptions`, `ToastUpdateOptions` |
