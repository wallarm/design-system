import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { NotFoundLayout, SiteErrorBoundary } from '../UtilityPages';

rs.mock('@rspress/core/runtime', () => ({
  withBase: (path: string) => `/design-system${path}`,
  Head: () => null,
}));

// The real page paints a canvas background, which jsdom cannot; the states are what is tested.
rs.mock('@wallarm-org/design-system/UtilityPage', () => ({
  UtilityPage: ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

const Broken = (): never => {
  throw new Error('boom');
};

const online = (value: boolean) =>
  Object.defineProperty(window.navigator, 'onLine', { value, configurable: true });

describe('utility pages', () => {
  it('404 leads to the landing page', () => {
    render(<NotFoundLayout />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('404');
    expect(screen.getByRole('link', { name: 'Take me home' }).getAttribute('href')).toBe(
      '/design-system/',
    );
  });

  it('a crashed page shows Error with a reload and a way home', () => {
    online(true);
    rs.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <SiteErrorBoundary>
        <Broken />
      </SiteErrorBoundary>,
    );
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Error');
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Take me home' })).toBeTruthy();
  });

  it('a page that fails without a connection shows Offline', () => {
    online(false);
    rs.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <SiteErrorBoundary>
        <Broken />
      </SiteErrorBoundary>,
    );
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Offline');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    online(true);
  });
});
