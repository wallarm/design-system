import type { MouseEvent, MouseEventHandler } from 'react';

/** Whether the click was on a `<button>`: the only field a `<button>` click types otherwise. */
export const isButtonClick = (
  event: MouseEvent<HTMLElement>,
): event is MouseEvent<HTMLButtonElement> => event.currentTarget instanceof HTMLButtonElement;

/**
 * A `<button>` click handler as the lab Button's `onClick`, whose root may be another element
 * (`asChild`): it runs for a click on a `<button>`, which a Button without `asChild` always is.
 */
export const buttonClick = (handler: MouseEventHandler<HTMLButtonElement> | undefined) =>
  handler &&
  ((event: MouseEvent<HTMLElement>) => {
    if (isButtonClick(event)) handler(event);
  });
