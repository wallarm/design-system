# Reduced motion

Components respect the browser's `prefers-reduced-motion: reduce` setting while
keeping their resting layout and content unchanged.

- Accordion content opens and closes without a height animation.
- Tour spotlights do not pulse, and Tour videos do not autoplay.
- Loader continues indicating progress with a slower, three-second rotation.
- Indeterminate Progress keeps its indicator visible without sliding it.
- The pixel background's game HUD appears without entrance or catch animations.
- Tabs scroll buttons use the scroll area's CSS behavior, which becomes automatic
  under reduced motion.

CSS guards must have at least the specificity of the animation they override.
For Accordion this means matching the open/closed data-state selector in both
reduced-motion rules, not just adding an unqualified `animate-none` utility.

JavaScript-driven motion reads `utils/prefersReducedMotion.ts` when an interaction
starts. The same module supplies the media query for existing live subscriptions
in the pixel background and agent avatar runtime. It returns no preference during
SSR or when `matchMedia` is unavailable.

RemoteShell skips drill transitions. SplashScreen shows its loading content
immediately and settles or exits immediately when loading finishes. AppShell skips
boot motion and its reveal delay, and still calls `onRevealed` once. In normal
motion, AppShell also has a completion timeout if its transition event is missed.
Phase handlers ignore child animation events and unrelated transition properties.

Unit coverage includes both preferences, phase completion, event filtering,
AppShell timeout cleanup, and the shared helper's SSR fallback.

Table scroll controls set the body and mirrored header positions together. With
reduced motion they jump directly to the clamped destination; otherwise a new
click cancels the previous animation before starting another. Unmount cancels any
queued frame. Sorting and `scrollToRow` use automatic scrolling under reduced
motion, including virtualized rows, even if the caller requested smooth scrolling.
