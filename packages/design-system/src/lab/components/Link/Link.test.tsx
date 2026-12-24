// The DS Link suite (components/Link/Link.test.tsx) on the lab twin, the DS oracle (classes and look
// attributes for every type, size, weight and disabled), and what the button primitive brings.

import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Link as DsLink, type LinkProps as DsLinkProps } from '../../../components/Link';
import { lookParity } from '../../testing/lookParity';
import { Link } from './index';

describe('Attribute pass-through (the DS suite)', () => {
  it('forwards arbitrary data-* to the <a>', () => {
    render(
      <Link href='/docs' data-analytics-id='NAV_DOCS'>
        Docs
      </Link>,
    );
    expect(screen.getByRole('link', { name: /docs/i })).toHaveAttribute(
      'data-analytics-id',
      'NAV_DOCS',
    );
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'nav', target: 'docs' });
    render(
      <Link href='/docs' data-analytics-id='NAV_DOCS' data-analytics-props={payload}>
        Docs
      </Link>,
    );
    const a = screen.getByRole('link');
    expect(a).toHaveAttribute('data-analytics-id', 'NAV_DOCS');
    expect(a).toHaveAttribute('data-analytics-props', payload);
  });

  it('keeps href / disabled semantics alongside {...rest}', () => {
    render(
      <Link href='/docs' disabled data-analytics-id='X'>
        Docs
      </Link>,
    );
    const a = screen.getByRole('link');
    expect(a).toHaveAttribute('href', '/docs');
    expect(a).toHaveAttribute('aria-disabled', 'true');
    expect(a).toHaveAttribute('tabindex', '-1');
    expect(a).toHaveAttribute('data-analytics-id', 'X');
  });

  it('reaches the asChild target', () => {
    render(
      <Link asChild>
        <a href='/docs' data-analytics-id='CHILD_LINK'>
          Docs
        </a>
      </Link>,
    );
    expect(screen.getByRole('link')).toHaveAttribute('data-analytics-id', 'CHILD_LINK');
  });
});

describe('Link on the behaviors primitive', () => {
  it('stays a link: no role, no type, in the tab order', async () => {
    render(
      <Link href='/docs' data-testid='link'>
        Docs
      </Link>,
    );
    const a = screen.getByTestId('link');
    expect(a).not.toHaveAttribute('role');
    expect(a).not.toHaveAttribute('type');
    await userEvent.tab();
    expect(a).toHaveFocus();
  });

  it('a disabled link runs no onClick and no longer navigates (prevented)', () => {
    const onClick = rs.fn();
    render(
      <Link href='/docs' disabled onClick={onClick}>
        Docs
      </Link>,
    );
    expect(fireEvent.click(screen.getByRole('link'))).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('an <a> without href is a button with a tab stop, pressed by Enter', async () => {
    const onClick = rs.fn();
    render(<Link onClick={onClick}>Show more</Link>);
    const el = screen.getByRole('button', { name: 'Show more' });
    expect(el).toHaveAttribute('tabindex', '0');
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('look parity with components/Link', () => {
  const opts = { ignoreAttrs: { button: ['data-disabled'] } };
  const cases: Partial<DsLinkProps>[] = [
    {},
    { type: 'alt' },
    { type: 'muted', size: 'sm' },
    { type: 'table', weight: 'medium', size: 'xl' },
    { disabled: true },
    { className: 'text-xs' },
  ];
  for (const props of cases) {
    it(JSON.stringify(props), async () => {
      expect(
        await lookParity(
          <Link data-slot='button' href='/docs' {...props}>
            Docs
          </Link>,
          <DsLink data-slot='button' href='/docs' {...props}>
            Docs
          </DsLink>,
          opts,
        ),
      ).toBe('');
    });
  }
});
