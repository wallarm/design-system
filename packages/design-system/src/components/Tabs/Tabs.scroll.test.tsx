import { afterEach, expect, it, rs } from '@rstest/core';
import { render, screen, cleanup } from '@testing-library/react';

import { Tabs, TabsList, TabsTrigger } from './index';
afterEach(() => {
  cleanup();
  rs.restoreAllMocks();
});
it('reveals an off-screen default selection and preserves the Tabs cascade', () => {
  const scrollBy = rs.spyOn(HTMLElement.prototype, 'scrollBy').mockImplementation(() => {});
  rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    return this.getAttribute('data-testid') === 'last'
      ? new DOMRect(200, 0, 40, 20)
      : new DOMRect(0, 0, 100, 20);
  });
  render(
    <Tabs data-testid='tabs' defaultValue='last'>
      <TabsList>
        <TabsTrigger value='first'>First</TabsTrigger>
        <TabsTrigger value='last' data-testid='last'>
          Last
        </TabsTrigger>
      </TabsList>
    </Tabs>,
  );
  expect(scrollBy).toHaveBeenCalledWith({ left: 140, behavior: 'instant' });
  expect(screen.getByTestId('tabs--trigger')).toHaveTextContent('First');
  expect(screen.getByTestId('tabs--list-viewport')).toHaveAttribute('tabindex', '-1');
  for (const side of ['previous', 'next']) {
    expect(screen.getByTestId(`tabs--list-${side}`)).toBeDisabled();
    expect(screen.getByTestId(`tabs--list-${side}`)).toHaveAttribute('tabindex', '-1');
  }
});
