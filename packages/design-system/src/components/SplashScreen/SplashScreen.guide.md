---
examples: [Toggle, ShrinkToCard, MeasuredHeight]
---

## About

SplashScreen is the full-screen entrance shown once while the app boots: the Wallarm `Logo` over a moving bar. It is for a cold start only: the first open or a full reload. Waits inside the app belong to `Loader`, `Skeleton` and `Progress`.

You drive one thing, `visible`. It is on while the app starts, and you turn it off when the app is ready. The fade in, the fade out and the unmount are handled inside.

| Option | What it gives |
| --- | --- |
| `visible` | On during boot. Turning it off starts the exit |
| no `shrinkTarget` | The splash fades out and is removed |
| `shrinkTarget` | The splash shrinks into a box of that width and shows its children inside, for example a sign-in card |
| `shrinkTarget.height` | Optional. Without it the height is measured from the children |
| `onPhaseChange` | Tells you which step of the animation is running |

## Best practices

- Do: Use once per entry to the app, while the shell and the first data load.
- Do: Turn `visible` off from real readiness, not from a timer.
- Do: Give it a parent with a size, usually the full screen. The splash fills its parent.
- Do: Use `shrinkTarget` when the first view is a small card, so the entrance becomes that card.
- Don't: Show it on a route change or between pages. Use `Skeleton` or `Loader` instead, in the region that loads.
- Don't: Use it as a veil over a slow action. Use `Loader` or `Progress` instead.
- Don't: Run it together with the first-load reveal of `AppShell`. Pick one.
- Don't: Replace the logo or the bar. That composition is the component.

## Accessibility

SplashScreen has nothing to operate, and it announces only its progress bar.

### Screen readers

- The bar inside is a `Progress` with no value, announced as a progress bar named "loading...".
- The logo has no accessible name.
- With `shrinkTarget`, the children stay invisible and cannot be clicked until the shrink starts.

### Your part

- Do: Move focus into the first view when the splash is gone, for example to the first field of the sign-in form.
- Do: Handle a boot that never finishes. The component has no timeout, so show an error page instead of an endless splash.
- Don't: Keep it on screen longer than the boot takes.

## Related

The entrance and shrink use `reveal` timing (400ms); the outgoing content uses
`reveal-exit` (250ms). With no shrink target, content stays mounted until its fade
finishes. Reduced motion settles the phase immediately without waiting for a
transition event. The revealed children use an opacity fade; auto height is not animated.

- `AppShell`: the frame of the app, with its own first-load reveal.
- `Loader`: a short wait inside the app.
- `Skeleton`: a page loading its layout.
- `UtilityPage`: the full-screen page for a boot that failed.
