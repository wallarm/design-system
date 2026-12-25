// The lab Badge is the DS file re-exported. The DS has no unit suite for it; this pins the oracle
// (same exports, same look for every variant), the analytics contract on the root, the click
// behavior, and the badge counts the DS e2e asserts on its palette stories.

import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as DsIndex from '../../../components/Badge';
import { BadgeColorEnum, BadgeTypeEnum } from '../../../components/Badge/constants';
import { Check, Info } from '../../../icons';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as Stories from './Badge.stories';
import * as LabIndex from './index';
import { Badge, type BadgeProps } from './index';

describe('Badge', () => {
  it('is the DS component', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Badge).toBe(DsIndex.Badge);
    expect(LabIndex.badgeVariants).toBe(DsIndex.badgeVariants);
  });

  it('forwards consumer attributes and the ref to the root', () => {
    let node: HTMLElement | null = null;
    const ref = (el: HTMLDivElement | null) => {
      node = el;
    };
    render(
      <Badge
        ref={ref}
        id='b'
        data-testid='badge'
        data-analytics-id='status'
        data-analytics-props='{"a":1}'
        aria-label='Status'
      >
        Active
      </Badge>,
    );
    const badge = screen.getByTestId('badge');
    expect(badge.tagName).toBe('DIV');
    expect(badge).toHaveAttribute('data-slot', 'badge');
    expect(badge).toHaveAttribute('data-type', 'solid');
    expect(badge).toHaveAttribute('id', 'b');
    expect(badge).toHaveAttribute('data-analytics-id', 'status');
    expect(badge).toHaveAttribute('data-analytics-props', '{"a":1}');
    expect(badge).toHaveAttribute('aria-label', 'Status');
    expect(node).toBe(badge);
  });

  it('a click reaches the consumer handler and bubbles, and Enter clicks, as in the DS', async () => {
    const onClick = rs.fn();
    const onParentClick = rs.fn();
    render(
      // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a bare listener that proves the badge's click bubbles to document-level capture
      <div onClick={onParentClick}>
        <Badge data-testid='badge' onClick={onClick}>
          Clickable
        </Badge>
      </div>,
    );
    const badge = screen.getByTestId('badge');
    expect(badge).toHaveClass('cursor-pointer');
    expect(badge).toHaveAttribute('role', 'button');
    expect(badge).toHaveAttribute('tabindex', '0');
    await userEvent.click(badge);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onParentClick).toHaveBeenCalledTimes(1);
    badge.focus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('asChild puts the chip on the child', () => {
    render(
      <Badge asChild>
        <a href='#x' data-testid='link'>
          Link
        </a>
      </Badge>,
    );
    const link = screen.getByTestId('link');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('data-slot', 'badge');
  });

  it('the palette stories render the DS e2e counts', () => {
    renderStory(Stories.ColorVariants);
    // 21 colors × 5 types
    expect(screen.getAllByTestId('badge')).toHaveLength(105);
  });

  it('the content story renders the DS e2e count', () => {
    renderStory(Stories.ContentVariants);
    // 21 colors × 8 rows × 5 types + 6 muted
    expect(screen.getAllByTestId('badge')).toHaveLength(846);
  });

  it('the muted outline story keeps its test ids', () => {
    renderStory(Stories.MutedOutline);
    expect(screen.getByTestId('muted-outline-host')).toContainElement(
      screen.getByTestId('muted-outline'),
    );
  });
});

describe('look parity with components/Badge', () => {
  const cases: BadgeProps[] = [
    {},
    { variant: 'dotted' },
    { size: 'small' },
    { size: 'large' },
    { textVariant: 'code' },
    { type: 'solid', color: 'red', muted: true },
    { type: 'outline', color: 'slate', muted: true },
    { onClick: rs.fn() },
    ...Object.values(BadgeTypeEnum).flatMap(type =>
      Object.values(BadgeColorEnum).map(color => ({ type, color })),
    ),
  ];

  it.each(cases)('%o', async props => {
    expect(
      await lookParity(
        <Badge {...props}>
          <Check size='sm' />
          Label
        </Badge>,
        <DsIndex.Badge {...props}>
          <Check size='sm' />
          Label
        </DsIndex.Badge>,
      ),
    ).toBe('');
  });

  it('icon only', async () => {
    expect(
      await lookParity(
        <Badge>
          <Info size='sm' />
        </Badge>,
        <DsIndex.Badge>
          <Info size='sm' />
        </DsIndex.Badge>,
      ),
    ).toBe('');
  });
});
