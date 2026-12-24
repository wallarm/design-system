# Toast and FeedbackPulse progress

Both progress bars animate horizontal scale in CSS. Their container sets a single
runtime custom property, `--progress-duration`, through React's `style` prop.
All visual declarations stay in classes and the shared `ds-timed-progress`
keyframes. Passing milliseconds directly avoids depending on typed CSS `attr()`
support in consumer browsers.

The duration remains the full timeout while paused. In particular, Toast must not
inherit Zag's `--duration`, which changes to the remaining time on pause and would
rescale the running animation. Toast pauses through its root's `data-paused`
attribute; FeedbackPulse uses the same attribute on the progress container.

Changing a Toast's type or duration restarts its bar along with Zag's timer;
text-only updates preserve elapsed time. FeedbackPulse resets its bar and timeout
when the duration changes and preserves remaining time across pauses.

Reduced motion disables the scale animation and leaves a static bar. Completion
is independent of CSS animation events: Zag owns Toast dismissal, and
FeedbackPulse owns a pausable timeout, so both still complete under reduced motion.
