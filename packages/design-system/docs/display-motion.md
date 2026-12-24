# Display interaction motion

Clickable Badge, Tag and NumericBadge use hover and pressed colour tokens. Badge
reserves `::before` for its dot and draws the interaction tint on `::after`.
Clickable non-native badges are keyboard reachable with Enter and Space; native
slotted controls keep their own activation. Consumer handlers and analytics
attributes reach the interactive node, and clicks bubble.

Card and Attribute action surfaces transition colour, border, shadow and opacity.
Cards and notification rows do not scale on press. ParameterPath adds hover,
pressed and focus feedback only when truncation makes expansion available.
FileUpload retains its shared field transition and adds a pressed dropzone tint;
loading text and icon colours also transition.

Avatar keeps its overlay laid out and fades its opacity over `duration-hover`.
The fallback content fades without removing its plate. Disabled avatars suppress
the overlay unless `visible` explicitly forces it. The existing avatar press
scale is disabled under reduced motion.

Copyable keeps both icons and both labels in shared grid cells and cross-fades
over `duration-fade`, preserving width. Only the active label is exposed to
assistive technology. Icon attributes and refs follow the active glyph.

Notification unread dots and counters use Ark Presence with `motion-popup`,
scale fixed at 1, and the `fade` / `fade-exit` duration overrides (150ms / 90ms).
They remain mounted during exit, then are removed so the resting layout is
unchanged. The last positive counter stays visible during its exit, while the
trigger's accessible name updates immediately. Reopening retargets the current
opacity. Reduced motion preserves these opacity fades.

Verify colour transitions, copy/check overlap, notification exit retention and
interrupted fades in a real browser. DOM-only tests cover keyboard activation,
attribute forwarding and accessible labels; they cannot establish timing.
