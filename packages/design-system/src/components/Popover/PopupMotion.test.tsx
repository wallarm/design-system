import { describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { HoverCard, HoverCardContent, HoverCardTrigger } from '../HoverCard';
import {
  NotificationCenter,
  NotificationCenterContent,
  NotificationCenterTrigger,
} from '../NotificationCenter';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { tooltipContentVariants } from '../Tooltip/classes';
import { popoverSurfaceClassNames } from './classes';
import { Popover, PopoverContent, PopoverTrigger } from './index';

describe('popup motion composition', () => {
  it.each([
    popoverSurfaceClassNames,
    tooltipContentVariants({ hasNonTextEnd: false }),
    tooltipContentVariants({ hasNonTextEnd: true }),
  ])('uses the transition recipe and anchor origin without keyframe overrides', classes => {
    expect(classes.split(' ')).toContain('motion-popup');
    expect(classes.split(' ')).toContain('origin-(--transform-origin)');
    expect(classes).not.toMatch(/animate-|fade-(?:in|out)|zoom-|slide-in-from-/);
  });

  it('passes the recipe through Popover, Tooltip, HoverCard and NotificationCenter content', async () => {
    await act(async () => {
      render(
        <>
          <Popover open data-testid='popover'>
            <PopoverTrigger asChild>
              <button>Popover</button>
            </PopoverTrigger>
            <PopoverContent>Content</PopoverContent>
          </Popover>
          <Tooltip open data-testid='tooltip'>
            <TooltipTrigger asChild>
              <button>Tooltip</button>
            </TooltipTrigger>
            <TooltipContent>Content</TooltipContent>
          </Tooltip>
          <HoverCard open data-testid='card'>
            <HoverCardTrigger>
              <button>Card</button>
            </HoverCardTrigger>
            <HoverCardContent>Content</HoverCardContent>
          </HoverCard>
          <NotificationCenter open data-testid='notifications'>
            <NotificationCenterTrigger />
            <NotificationCenterContent>Content</NotificationCenterContent>
          </NotificationCenter>
        </>,
      );
    });
    for (const id of ['popover', 'tooltip', 'card', 'notifications']) {
      const content = screen.getByTestId(`${id}--content`);
      expect(content).toHaveClass('motion-popup', 'origin-(--transform-origin)');
      expect(content.className).not.toMatch(/animate-|fade-(?:in|out)|zoom-|slide-in-from-/);
    }
  });
});
