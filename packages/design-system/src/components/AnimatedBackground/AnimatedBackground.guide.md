---
examples: [Pixel, PixelWithCard, Blur, BlurWithCard]
---

## About

AnimatedBackground is the moving backdrop behind screens that have no frame of their own: sign-in, the splash screen, the assistant. It fills its container and centers its children above the animation.

It is decoration. It carries no content, takes no clicks and is hidden from screen readers.

| Option | What it gives |
| --- | --- |
| `variant='pixel'` | The default: a light sweep across a grid of dots. The console's backdrop |
| `variant='blur'` | Soft color blobs drifting under a frosted layer. The assistant's backdrop |
| `excludeCardSize` | Pixel only. Keeps the dots clear behind a card of that size |
| `game` | Pixel only. A hidden mini-game. While it is on, the backdrop takes clicks |
| `palette='chat'` | Blur only. The colors tuned for the narrow assistant panel |

## Best practices

- Do: Use behind a full-screen surface with one card or one message in the middle: sign-in, loading, an error page.
- Do: Give it a size through `className`, for example the full screen. It fills what it is given.
- Do: Pass `excludeCardSize` with the pixel variant when a card sits on top, so no dots show through its edges.
- Do: Keep one background a screen.
- Don't: Put it behind a working page with tables or forms. Motion behind dense content tires the eye; use the plain page background.
- Don't: Build an error page from it by hand. Use `UtilityPage` instead: it brings this backdrop with it.
- Don't: Turn `game` on where the backdrop sits behind real controls.

## Accessibility

AnimatedBackground is decorative and stays out of the way of the keyboard and screen readers.

### Screen readers

- The animation layers are hidden from screen readers. Only the children are read.
- The children are a normal part of the page: their focus order and names are their own.
- Under reduced motion both variants stand still.

### Your part

- Do: Check that text placed directly on the backdrop keeps its contrast in both themes. A card under the text is the safe choice.
- Do: Put the real content in the children, with its own heading.
- Don't: Use the backdrop to signal a state such as loading or an error. Say it in text.

## Related

- `SplashScreen`: the loading screen, shown over this backdrop.
- `UtilityPage`: full-page errors and empty states on the same backdrop.
- [Auth page](/patterns/auth-page): the sign-in layout it sits behind.
