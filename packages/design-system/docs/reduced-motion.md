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
