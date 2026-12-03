// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.

/**
 * A key or input event, from the DOM or React (through `nativeEvent`).
 * @experimental
 */
type ComposingEvent =
  | { isComposing?: boolean; keyCode?: number }
  | { nativeEvent: Event | { isComposing?: boolean; keyCode?: number } };

/**
 * Whether an event belongs to an input method composing text, like Enter
 * choosing one of its candidates or an `input` event for a half-typed word, so
 * a handler leaves it alone. Safari ends a composition with `isComposing`
 * false, so key code 229 counts too. Takes a key or input event, from the DOM or React.
 * @experimental
 */
function isComposing(event: ComposingEvent): boolean {
  // React types a change's native event as a plain Event, though it's an InputEvent with `isComposing`.
  const key = ('nativeEvent' in event ? event.nativeEvent : event) as {
    isComposing?: boolean;
    keyCode?: number;
  };
  return key.isComposing === true || key.keyCode === 229;
}

export { type ComposingEvent, isComposing };
