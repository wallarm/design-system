import { fireEvent } from '@testing-library/react';

export const transitionEnd = (element: Element, propertyName: string) => {
  const event = new Event('transitionend', { bubbles: true });
  Object.defineProperty(event, 'propertyName', { value: propertyName });
  fireEvent(element, event);
};
