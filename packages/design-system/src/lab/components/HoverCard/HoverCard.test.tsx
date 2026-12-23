// The DS HoverCard suites (HoverCard.test, .testid and .analytics) ported onto the lab parts with
// the lab Tooltip and the lab Avatar, plus the lab-only cases: Review Focus 3 (controlled open,
// reopen mid-exit), the trigger and root data-slots, the e2e scenarios that run in jsdom, type and
// export parity, and look parity. Replaced DS cases (they pin Ark internals):
// - `ids.trigger` on the one link (`:199`) → "nests both asChild triggers on the one link"
//   (`ids` is dropped, R126);
// - AvatarName "no data-scope=tooltip" (`:263`) → no tooltip trigger state on the name and no
//   tooltip on hover (the lab Tooltip sets no data-scope).
import { type FC, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, type Mock, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AgentAvatar } from '../../../components/AgentAvatar';
import { Attribute, AttributeLabel, AttributeValue } from '../../../components/Attribute';
import * as DsAvatar from '../../../components/Avatar';
import { Badge } from '../../../components/Badge';
import { FormatDateTime } from '../../../components/FormatDateTime';
import * as DsIndex from '../../../components/HoverCard';
import * as DsStories from '../../../components/HoverCard/HoverCard.stories';
import { Link } from '../../../components/Link';
import * as DsOverflowTooltip from '../../../components/OverflowTooltip';
import { Separator } from '../../../components/Separator';
import { HStack } from '../../../components/Stack';
import { Tag } from '../../../components/Tag';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { defined } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import { parentLayer } from '../../testing/parentLayer';
import type { Equals } from '../../testing/typeEquals';
import * as LabAvatar from '../Avatar';
import * as LabOverflowTooltip from '../OverflowTooltip';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import * as LabStories from './HoverCard.stories';
import type {
  HoverCardActionProps,
  HoverCardContentProps,
  HoverCardDescriptionProps,
  HoverCardHeaderProps,
  HoverCardOpenChangeDetails,
  HoverCardOpenChangeReason,
  HoverCardProps,
  HoverCardTitleProps,
  HoverCardTriggerProps,
} from './index';
import * as LabIndex from './index';
import {
  HoverCard,
  HoverCardAction,
  HoverCardContent,
  HoverCardDescription,
  HoverCardHeader,
  HoverCardTitle,
  HoverCardTrigger,
} from './index';

const { AgentItem, Avatar, AvatarContent, AvatarFallback, AvatarName } = LabAvatar;

type OnOpenChange = (open: boolean, details: HoverCardOpenChangeDetails) => void;

const flushMicrotasks = () => act(() => Promise.resolve());

const advance = async (ms: number) => {
  await flushMicrotasks();
  await act(async () => {
    rs.advanceTimersByTime(ms);
  });
};

// requestAnimationFrame stays real.
const nextFrame = () =>
  act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));

const mouse = { pointerType: 'mouse' };
const pointerEnter = (el: Element) => fireEvent.pointerEnter(el, mouse);
const pointerLeave = (el: Element) => fireEvent.pointerLeave(el, mouse);
const pointerMove = (el: Element) => fireEvent.pointerMove(el, mouse);

const withFakeTimers = () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    rs.useRealTimers();
    document.head.querySelector('style[data-test]')?.remove();
  });
};

interface CardProps {
  onFocus?: () => void;
  onPointerEnter?: () => void;
  onClick?: () => void;
}

const renderCard = (props: CardProps = {}, root: Partial<HoverCardProps> = {}) =>
  render(
    <>
      <button type='button' data-testid='before'>
        before
      </button>
      <HoverCard data-testid='card' {...root}>
        <HoverCardTrigger>
          <a href='#ada' {...props}>
            Ada Lovelace
          </a>
        </HoverCardTrigger>
        <HoverCardContent>
          <HoverCardHeader>
            <AgentAvatar agent='wally' size={56} seed='wally' data-testid='agent' />
            <HoverCardTitle variant='agent'>Wally</HoverCardTitle>
          </HoverCardHeader>
        </HoverCardContent>
      </HoverCard>
      <button type='button' data-testid='after'>
        after
      </button>
    </>,
  );

const trigger = () => screen.getByTestId('card--trigger');
const content = () => screen.queryByTestId('card--content');

describe('HoverCard — behaviour', () => {
  withFakeTimers();

  it('should not mount the content before open', () => {
    renderCard();
    expect(content()).toBeNull();
  });

  it('should mount the content 600 ms after pointerenter on the trigger', async () => {
    renderCard();
    pointerEnter(trigger());
    await advance(599);
    expect(content()).toBeNull();
    await advance(1);
    expect(content()).toBeInTheDocument();
    expect(screen.getByTestId('agent')).toBeInTheDocument();
  });

  it('should mount the content 600 ms after focus on the trigger', async () => {
    renderCard();
    act(() => trigger().focus());
    await advance(599);
    expect(content()).toBeNull();
    await advance(1);
    expect(content()).toBeInTheDocument();
  });

  it('should unmount the content and its AgentAvatar after leave and the close delay', async () => {
    renderCard();
    pointerEnter(trigger());
    await advance(600);
    expect(screen.getByTestId('agent')).toBeInTheDocument();

    pointerLeave(trigger());
    await advance(299);
    expect(trigger()).toHaveAttribute('data-state', 'open');
    await advance(1);
    expect(trigger()).toHaveAttribute('data-state', 'closed');
    await nextFrame();
    expect(content()).toBeNull();
    expect(screen.queryByTestId('agent')).toBeNull();
  });

  it('should stay open when the pointer moves from the trigger onto the card', async () => {
    renderCard();
    pointerEnter(trigger());
    await advance(600);

    pointerLeave(trigger());
    pointerEnter(defined(content(), 'content'));
    await advance(1000);
    expect(trigger()).toHaveAttribute('data-state', 'open');
  });

  it('should unmount the content on Escape', async () => {
    renderCard();
    pointerEnter(trigger());
    await advance(600);
    expect(screen.getByTestId('agent')).toBeInTheDocument();
    await nextFrame();
    await advance(0);

    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await advance(0);
    await nextFrame();
    expect(content()).toBeNull();
    expect(screen.queryByTestId('agent')).toBeNull();
  });

  it('should still fire the trigger child onFocus, onPointerEnter and onClick', async () => {
    const onFocus = rs.fn();
    const onPointerEnter = rs.fn();
    const onClick = rs.fn();
    renderCard({ onFocus, onPointerEnter, onClick });

    pointerEnter(trigger());
    act(() => trigger().focus());
    fireEvent.click(trigger());

    expect(onPointerEnter).toHaveBeenCalledOnce();
    expect(onFocus).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledOnce();
    // The kernel's own handlers ran too: the card still opens.
    await advance(600);
    expect(content()).toBeInTheDocument();
  });
});

// One element, two roots: the asChild triggers nest on the one link (`ids` is dropped, R126).
const renderWithTooltip = (order: 'card-outer' | 'tooltip-outer') => {
  const link = <a href='#ada'>Ada Lovelace</a>;
  return render(
    <HoverCard data-testid='card'>
      <Tooltip data-testid='tip'>
        {order === 'card-outer' ? (
          <HoverCardTrigger>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
          </HoverCardTrigger>
        ) : (
          <TooltipTrigger asChild>
            <HoverCardTrigger>{link}</HoverCardTrigger>
          </TooltipTrigger>
        )}
        <TooltipContent>Signed in 5 minutes ago</TooltipContent>
      </Tooltip>
      <HoverCardContent>
        <HoverCardTitle>Ada Lovelace</HoverCardTitle>
        <Tooltip data-testid='inner-tip'>
          <TooltipTrigger data-testid='inner-tip--trigger'>Role</TooltipTrigger>
          <TooltipContent>Admin</TooltipContent>
        </Tooltip>
      </HoverCardContent>
    </HoverCard>,
  );
};

describe('HoverCard — trigger shared with a Tooltip', () => {
  withFakeTimers();

  for (const order of ['card-outer', 'tooltip-outer'] as const) {
    it(`nests both asChild triggers on the one link, with no id or type (${order})`, () => {
      renderWithTooltip(order);
      const links = screen.getAllByRole('link');
      expect(links).toHaveLength(1);
      expect(links[0]).not.toHaveAttribute('id');
      expect(links[0]).not.toHaveAttribute('type');
      expect(links[0]).not.toHaveAttribute('data-slot');
    });

    it(`should show the tooltip first, then the card with the tooltip closed (${order})`, async () => {
      renderWithTooltip(order);
      const link = screen.getByRole('link', { name: 'Ada Lovelace' });
      pointerEnter(link);
      pointerMove(link);

      await advance(400);
      expect(screen.getByTestId('tip--content')).toHaveAttribute('data-state', 'open');
      expect(screen.queryByTestId('card--content')).toBeNull();

      await advance(200);
      expect(screen.getByTestId('card--content')).toBeInTheDocument();
      await advance(0);
      await nextFrame();
      expect(screen.queryByTestId('tip--content')).toBeNull();

      // Stays off while the card is up.
      pointerMove(link);
      await advance(1000);
      expect(screen.queryByTestId('tip--content')).toBeNull();
      expect(screen.getByTestId('card--content')).toBeInTheDocument();
    });
  }

  it('should show the trigger tooltip again on the next hover after the card closed', async () => {
    renderWithTooltip('card-outer');
    const link = screen.getByRole('link', { name: 'Ada Lovelace' });
    pointerEnter(link);
    pointerMove(link);
    await advance(600);
    expect(screen.getByTestId('card--content')).toBeInTheDocument();

    pointerLeave(link);
    await advance(300);
    await nextFrame();
    await advance(0);
    expect(screen.queryByTestId('card--content')).toBeNull();

    pointerEnter(link);
    pointerMove(link);
    await advance(400);
    expect(screen.getByTestId('tip--content')).toHaveAttribute('data-state', 'open');
  });

  it('should keep tooltips inside the card live', async () => {
    renderWithTooltip('card-outer');
    pointerEnter(screen.getByRole('link', { name: 'Ada Lovelace' }));
    await advance(600);

    const inner = screen.getByTestId('inner-tip--trigger');
    pointerEnter(inner);
    pointerMove(inner);
    await advance(400);
    expect(screen.getByTestId('inner-tip--content')).toHaveAttribute('data-state', 'open');
  });

  it('should render AvatarName with no overflow tooltip on the trigger side', async () => {
    render(
      <HoverCard>
        <Avatar data-testid='person'>
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger>
                <a href='#ada'>Ada Lovelace</a>
              </HoverCardTrigger>
            </AvatarName>
          </AvatarContent>
        </Avatar>
      </HoverCard>,
    );
    const name = screen.getByTestId('person--name');
    // No tooltip trigger around it: the kernel tooltip trigger would set data-state.
    expect(name).not.toHaveAttribute('data-state');
    Object.defineProperties(name, {
      scrollWidth: { configurable: true, value: 300 },
      clientWidth: { configurable: true, value: 100 },
    });
    pointerEnter(name);
    pointerMove(name);
    await advance(400);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});

describe('HoverCardTitle', () => {
  it('should use the pixel font for the agent variant', () => {
    render(
      <HoverCardTitle data-testid='title' variant='agent'>
        Wally
      </HoverCardTitle>,
    );
    const title = screen.getByTestId('title');
    expect(title).toHaveClass('font-pixel');
    expect(title).not.toHaveClass('font-sans-display');
  });

  it('should use the display font by default', () => {
    render(<HoverCardTitle data-testid='title'>Ada Lovelace</HoverCardTitle>);
    const title = screen.getByTestId('title');
    expect(title).toHaveClass('font-sans-display');
    expect(title).not.toHaveClass('font-pixel');
  });
});

describe('HoverCardAction', () => {
  it('should render a button with the preset classes', () => {
    render(<HoverCardAction data-testid='action'>Open profile</HoverCardAction>);
    const action = screen.getByTestId('action');
    expect(action.tagName).toBe('BUTTON');
    expect(action).toHaveClass('bg-states-primary-default-alt', 'h-24', 'w-full');
  });

  it('should render an <a> with the preset classes with asChild', () => {
    render(
      <HoverCardAction asChild>
        <a href='/agents/wally'>Open agent</a>
      </HoverCardAction>,
    );
    const link = screen.getByRole('link', { name: 'Open agent' });
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '/agents/wally');
    expect(link).toHaveClass('bg-states-primary-default-alt', 'h-24', 'w-full');
  });
});

const noop = rs.fn();

describe('HoverCard — test ids', () => {
  it('should cascade --trigger, --content, --header, --title, --description and --action', () => {
    render(
      <HoverCard data-testid='card' open onOpenChange={noop}>
        <HoverCardTrigger>
          <a href='#ada'>Ada Lovelace</a>
        </HoverCardTrigger>
        <HoverCardContent>
          <HoverCardHeader>
            <span>media</span>
            <HoverCardTitle>Ada Lovelace</HoverCardTitle>
            <HoverCardDescription>ada@example.com</HoverCardDescription>
          </HoverCardHeader>
          <HoverCardAction>Open profile</HoverCardAction>
        </HoverCardContent>
      </HoverCard>,
    );

    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute(
      'data-testid',
      'card--trigger',
    );
    expect(screen.getByTestId('card--content').tagName).toBe('DIV');
    expect(screen.getByTestId('card--header')).toBeInTheDocument();
    expect(screen.getByTestId('card--title')).toHaveTextContent('Ada Lovelace');
    expect(screen.getByTestId('card--description')).toHaveTextContent('ada@example.com');
    expect(screen.getByTestId('card--action').tagName).toBe('BUTTON');
  });

  it.each([
    ['title', 'A very long name'],
    ['description', 'a.very.long@example.com'],
  ])(
    'should scope the truncated %s tooltip under its part, not the card content',
    async (part, text) => {
      render(
        <HoverCard data-testid='card' open onOpenChange={noop}>
          <HoverCardTrigger>
            <a href='#ada'>Ada</a>
          </HoverCardTrigger>
          <HoverCardContent>
            <HoverCardHeader>
              <span>media</span>
              <HoverCardTitle>A very long name</HoverCardTitle>
              <HoverCardDescription>a.very.long@example.com</HoverCardDescription>
            </HoverCardHeader>
          </HoverCardContent>
        </HoverCard>,
      );

      const el = await screen.findByTestId(`card--${part}`);
      Object.defineProperties(el, {
        scrollWidth: { configurable: true, value: 300 },
        clientWidth: { configurable: true, value: 100 },
      });
      await userEvent.hover(el);

      expect(
        await screen.findByTestId(`card--${part}--content`, {}, { timeout: 2000 }),
      ).toHaveTextContent(text);
      await waitFor(() => expect(screen.getAllByTestId('card--content')).toHaveLength(1));
    },
  );

  it('should keep an explicit trigger id inside Avatar, which re-provides the cascade', () => {
    render(
      <HoverCard data-testid='user-card'>
        <Avatar data-testid='user'>
          <AvatarFallback name='Ada Lovelace' />
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='user-card--trigger'>
                <a href='#ada'>Ada Lovelace</a>
              </HoverCardTrigger>
            </AvatarName>
          </AvatarContent>
        </Avatar>
        <HoverCardContent>Body</HoverCardContent>
      </HoverCard>,
    );

    const link = screen.getByRole('link', { name: 'Ada Lovelace' });
    expect(link).toHaveAttribute('data-testid', 'user-card--trigger');
    expect(screen.queryByTestId('user--trigger')).toBeNull();
  });

  it('should keep an explicit trigger id inside AgentItem, which re-provides the cascade', () => {
    render(
      <HoverCard data-testid='agent-card'>
        <AgentItem agent='wally' data-testid='agent'>
          <AvatarContent>
            <AvatarName>
              <HoverCardTrigger data-testid='agent-card--trigger'>
                <a href='#wally'>Wally</a>
              </HoverCardTrigger>
            </AvatarName>
          </AvatarContent>
        </AgentItem>
        <HoverCardContent>Body</HoverCardContent>
      </HoverCard>,
    );

    const link = screen.getByRole('link', { name: 'Wally' });
    expect(link).toHaveAttribute('data-testid', 'agent-card--trigger');
    expect(screen.queryByTestId('agent--trigger')).toBeNull();
  });

  it('should render no data-testid without a root id', async () => {
    render(
      <HoverCard open onOpenChange={noop}>
        <HoverCardTrigger>
          <a href='#ada'>Ada Lovelace</a>
        </HoverCardTrigger>
        <HoverCardContent>
          <HoverCardHeader>
            <span>media</span>
            <HoverCardTitle>Ada Lovelace</HoverCardTitle>
            <HoverCardDescription>ada@example.com</HoverCardDescription>
          </HoverCardHeader>
          <HoverCardAction>Open profile</HoverCardAction>
        </HoverCardContent>
      </HoverCard>,
    );

    await screen.findByRole('button', { name: 'Open profile' });
    expect(document.body.querySelector('[data-testid]')).toBeNull();
  });
});

describe('HoverCardTrigger — analytics', () => {
  it('should keep data-analytics-id and props on the child after the asChild merge', () => {
    const payload = '{"feature":"users","place":"row-name"}';
    render(
      <HoverCard data-testid='card'>
        <HoverCardTrigger>
          <a href='#ada' data-analytics-id='users.row-name' data-analytics-props={payload}>
            Ada Lovelace
          </a>
        </HoverCardTrigger>
        <HoverCardContent>Body</HoverCardContent>
      </HoverCard>,
    );

    expect(trigger().tagName).toBe('A');
    expect(trigger()).toHaveAttribute('data-analytics-id', 'users.row-name');
    expect(trigger()).toHaveAttribute('data-analytics-props', payload);
  });

  it('should resolve the trigger click through closest()', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <HoverCard data-testid='card'>
        <HoverCardTrigger>
          <button type='button' data-analytics-id='users.row-name'>
            <span data-testid='label'>Ada Lovelace</span>
          </button>
        </HoverCardTrigger>
        <HoverCardContent>Body</HoverCardContent>
      </HoverCard>,
    );

    await userEvent.click(screen.getByTestId('label'));
    expect(captured).toHaveBeenCalledWith('users.row-name');
  });
});

describe('Clicks inside HoverCardContent', () => {
  it.each([
    [
      'HoverCardAction',
      <HoverCardAction key='a' data-testid='target' data-analytics-id='card.action'>
        Open profile
      </HoverCardAction>,
      'BUTTON',
    ],
    [
      'HoverCardAction asChild',
      <HoverCardAction key='a' asChild>
        <a href='#profile' data-testid='target' data-analytics-id='card.action'>
          Open profile
        </a>
      </HoverCardAction>,
      'A',
    ],
    [
      'a row Link',
      <Link key='a' href='#app' data-testid='target' data-analytics-id='card.action'>
        Checkout API
      </Link>,
      'A',
    ],
  ])('should resolve a %s click and not dismiss the card', async (_, target, tagName) => {
    const onOpenChange = rs.fn();
    const onClick = rs.fn();
    render(
      <HoverCard data-testid='card' open onOpenChange={onOpenChange}>
        <HoverCardTrigger>
          <a href='#ada'>Ada Lovelace</a>
        </HoverCardTrigger>
        <HoverCardContent onClick={onClick}>{target}</HoverCardContent>
      </HoverCard>,
    );

    const el = await screen.findByTestId('target');
    expect(el.tagName).toBe(tagName);
    const captured = captureAnalyticsClicks();

    await userEvent.click(el);

    expect(captured).toHaveBeenCalledWith('card.action');
    expect(onClick).toHaveBeenCalledOnce();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('should not put analytics attributes on the content wrapper', async () => {
    render(
      <HoverCard data-testid='card' open onOpenChange={noop}>
        <HoverCardTrigger>
          <a href='#ada' data-analytics-id='users.row-name'>
            Ada Lovelace
          </a>
        </HoverCardTrigger>
        <HoverCardContent>
          <HoverCardAction data-analytics-id='card.action'>Open profile</HoverCardAction>
        </HoverCardContent>
      </HoverCard>,
    );

    expect(await screen.findByTestId('card--content')).not.toHaveAttribute('data-analytics-id');
  });
});

describe('Tooltip inside HoverCardContent', () => {
  it('should stack the tooltip above the card', async () => {
    render(
      <HoverCard data-testid='card' open onOpenChange={noop}>
        <HoverCardTrigger>
          <a href='#ada'>Ada Lovelace</a>
        </HoverCardTrigger>
        <HoverCardContent>
          <Tooltip data-testid='tip' open onOpenChange={noop}>
            <TooltipTrigger>3 hours ago</TooltipTrigger>
            <TooltipContent>Nov 12, 2026 10:00</TooltipContent>
          </Tooltip>
        </HoverCardContent>
      </HoverCard>,
    );

    const card = await screen.findByTestId('card--content');
    const tip = await screen.findByTestId('tip--content');
    expect(card.className).toContain('var(--drawer-positioner-z-index)');
    expect(card.className).toContain('var(--layer-index,0)');
    // The kernel layer sets --layer-index on the card, as Zag does (its value: see below).
    await waitFor(() => expect(card.style.getPropertyValue('--layer-index')).toMatch(/^\d+$/));
    expect(tip).toHaveClass('z-(--tooltip-z-index)');
    expect(card.contains(tip)).toBe(false);
  });
});

// Hides the content with a CSS exit animation, so a close keeps it mounted until animationend.
const fadeOut = () => {
  const sheet = document.head.appendChild(document.createElement('style'));
  sheet.dataset.test = '';
  sheet.textContent =
    '[data-slot=hover-card-content][data-state="closed"] { animation-name: out; }';
};

describe('Review Focus 3: controlled open and reopen mid-exit (R124, R125)', () => {
  withFakeTimers();

  const Controlled: FC<{ onOpenChange: (open: boolean) => void }> = ({ onOpenChange }) => {
    const [open, setOpen] = useState(false);
    const handleOpenChange = (next: boolean) => {
      onOpenChange(next);
      setOpen(next);
    };
    const handleOpen = () => setOpen(true);
    const handleClose = () => setOpen(false);
    return (
      <>
        <button type='button' data-testid='open' onClick={handleOpen}>
          open
        </button>
        <button type='button' data-testid='close' onClick={handleClose}>
          close
        </button>
        <HoverCard data-testid='card' open={open} onOpenChange={handleOpenChange}>
          <HoverCardTrigger>
            <a href='#ada'>Ada Lovelace</a>
          </HoverCardTrigger>
          <HoverCardContent>Body</HoverCardContent>
        </HoverCard>
      </>
    );
  };

  it('a parent-set open mounts and positions the content; open={false} unmounts it after the exit', async () => {
    fadeOut();
    const onOpenChange = rs.fn();
    render(<Controlled onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByTestId('open'));
    const el = defined(content(), 'content');
    expect(el).toHaveAttribute('data-state', 'open');
    expect(el.parentElement).toHaveAttribute('data-slot', 'hover-card-positioner');
    await advance(0);
    await nextFrame();
    expect(el).toHaveAttribute('data-placement', 'bottom-start');
    expect(el.style.getPropertyValue('--layer-index')).toBe('0');

    fireEvent.click(screen.getByTestId('close'));
    expect(el).toHaveAttribute('data-state', 'closed');
    expect(content()).toBe(el);
    fireEvent.animationEnd(el);
    expect(content()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('a re-hover during the exit reopens at 0 ms without unmounting, animated once from the exit frame', async () => {
    fadeOut();
    const original = HTMLElement.prototype.animate;
    const animate = rs.fn<typeof original>();
    HTMLElement.prototype.animate = animate;
    try {
      const onOpenChange = rs.fn();
      render(<Controlled onOpenChange={onOpenChange} />);
      pointerEnter(trigger());
      await advance(600);
      const el = defined(content(), 'content');
      pointerLeave(trigger());
      await advance(300);
      expect(el).toHaveAttribute('data-state', 'closed');
      expect(animate).not.toHaveBeenCalled();

      pointerEnter(trigger());
      await advance(0);
      expect(content()).toBe(el);
      expect(el).toHaveAttribute('data-state', 'open');
      expect(el).toHaveClass('animate-none!');
      expect(animate).toHaveBeenCalledOnce();
      const [keyframes, timing] = defined(animate.mock.calls[0], 'animate call');
      if (!Array.isArray(keyframes)) throw new Error('keyframes is not a list');
      expect(Object.keys(defined(keyframes[0], 'first keyframe')).sort()).toEqual([
        'opacity',
        'transform',
      ]);
      expect(keyframes[1]).toEqual({ opacity: 1, transform: 'none' });
      expect(timing).toEqual({ duration: 150, easing: 'ease' });
      expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false, true]);

      // The next close plays the CSS exit again.
      pointerLeave(trigger());
      await advance(300);
      expect(el).not.toHaveClass('animate-none!');
    } finally {
      HTMLElement.prototype.animate = original;
    }
  });

  it('a re-enter onto the fading content reopens it too', async () => {
    fadeOut();
    renderCard();
    pointerEnter(trigger());
    await advance(600);
    const el = defined(content(), 'content');
    pointerLeave(trigger());
    await advance(300);
    pointerEnter(el);
    await advance(0);
    expect(content()).toBe(el);
    expect(el).toHaveAttribute('data-state', 'open');
  });

  it('no onOpenChange(false) for a card that never opened (H1)', async () => {
    const onOpenChange = rs.fn();
    renderCard({}, { onOpenChange });
    pointerEnter(trigger());
    await advance(300);
    pointerLeave(trigger());
    await advance(1000);
    act(() => trigger().focus());
    await advance(300);
    act(() => trigger().blur());
    await advance(1000);
    expect(content()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe('defaultOpen, open-change details and the veto (R141)', () => {
  withFakeTimers();

  const reasons = (fn: Mock<OnOpenChange>) =>
    fn.mock.calls.map(([open, details]) => [open, details.reason]);

  const openByHover = async () => {
    pointerEnter(trigger());
    await advance(600);
    await nextFrame();
    await advance(0);
  };

  it('defaultOpen mounts the content with no hover; a leave plus 300 ms unmounts it', async () => {
    const onOpenChange = rs.fn();
    renderCard({}, { defaultOpen: true, onOpenChange });
    expect(content()).toHaveAttribute('data-state', 'open');
    expect(onOpenChange).not.toHaveBeenCalled();

    pointerEnter(trigger());
    pointerLeave(trigger());
    await advance(300);
    await nextFrame();
    expect(content()).toBeNull();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
      false,
      expect.objectContaining({ reason: 'trigger-hover' }),
    );
  });

  it('reports a window blur as window-blur, a reason of the public type', async () => {
    const onOpenChange = rs.fn<OnOpenChange>();
    renderCard({}, { onOpenChange });
    await openByHover();
    fireEvent.blur(window);
    await advance(0);
    await nextFrame();
    expect(content()).toBeNull();
    expect(reasons(onOpenChange)).toEqual([
      [true, 'trigger-hover'],
      [false, 'window-blur'],
    ]);
  });

  it('reports pointer, focus, escape and outside-press; never imperative', async () => {
    const onOpenChange = rs.fn<OnOpenChange>();
    renderCard({}, { onOpenChange });
    await openByHover();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await advance(0);
    await nextFrame();
    expect(content()).toBeNull();

    act(() => trigger().focus());
    await advance(600);
    await nextFrame();
    await advance(0);
    fireEvent.pointerDown(screen.getByTestId('after'), mouse);
    await nextFrame();
    expect(content()).toBeNull();

    expect(reasons(onOpenChange)).toEqual([
      [true, 'trigger-hover'],
      [false, 'escape-key'],
      [true, 'trigger-focus'],
      [false, 'outside-press'],
    ]);
    expect(defined(onOpenChange.mock.calls[0], 'first call')[1]).toHaveProperty('event');
  });

  it('details.cancel() on open keeps the card unmounted (uncontrolled)', async () => {
    const handleOpenChange = (_open: boolean, details: HoverCardOpenChangeDetails) =>
      details.cancel();
    renderCard({}, { onOpenChange: handleOpenChange });
    pointerEnter(trigger());
    await advance(600);
    await nextFrame();
    expect(content()).toBeNull();
    expect(trigger()).toHaveAttribute('data-state', 'closed');
  });

  it('details.cancel() on Escape keeps it open (uncontrolled)', async () => {
    const onOpenChange = rs.fn<OnOpenChange>((open, details) => {
      if (!open) details.cancel();
      expect(details.canceled).toBe(!open);
    });
    renderCard({}, { onOpenChange });
    await openByHover();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await advance(0);
    await nextFrame();
    expect(content()).toHaveAttribute('data-state', 'open');
    expect(reasons(onOpenChange)).toEqual([
      [true, 'trigger-hover'],
      [false, 'escape-key'],
    ]);
  });

  it('a vetoed reopen mid-exit leaves the exit alone and unmounts at animationend (Review Focus 2)', async () => {
    fadeOut();
    const original = HTMLElement.prototype.animate;
    const animate = rs.fn<typeof original>();
    HTMLElement.prototype.animate = animate;
    try {
      let veto = false;
      const handleOpenChange = (open: boolean, details: HoverCardOpenChangeDetails) => {
        if (open && veto) details.cancel();
      };
      renderCard({}, { onOpenChange: handleOpenChange });
      pointerEnter(trigger());
      await advance(600);
      const el = defined(content(), 'content');
      pointerLeave(trigger());
      await advance(300);
      expect(el).toHaveAttribute('data-state', 'closed');

      veto = true;
      pointerEnter(trigger());
      await advance(0);
      expect(el).toHaveAttribute('data-state', 'closed');
      expect(el).not.toHaveClass('animate-none!');
      expect(animate).not.toHaveBeenCalled();
      fireEvent.animationEnd(el);
      expect(content()).toBeNull();
    } finally {
      HTMLElement.prototype.animate = original;
    }
  });

  it('a vetoed close leaves an in-flight reopen animation alone', async () => {
    fadeOut();
    const original = HTMLElement.prototype.animate;
    const animate = rs.fn<typeof original>();
    HTMLElement.prototype.animate = animate;
    try {
      const handleOpenChange = (open: boolean, details: HoverCardOpenChangeDetails) => {
        if (!open && details.reason === 'escape-key') details.cancel();
      };
      renderCard({}, { onOpenChange: handleOpenChange });
      pointerEnter(trigger());
      await advance(600);
      const el = defined(content(), 'content');
      pointerLeave(trigger());
      await advance(300);
      pointerEnter(trigger());
      await advance(0);
      await nextFrame();
      expect(el).toHaveClass('animate-none!');

      fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
      await advance(0);
      expect(el).toHaveAttribute('data-state', 'open');
      expect(el).toHaveClass('animate-none!');
      expect(animate).toHaveBeenCalledOnce();
    } finally {
      HTMLElement.prototype.animate = original;
    }
  });
});

describe('data-slot', () => {
  it('a Link trigger child gains none; a lab Avatar child keeps avatar', () => {
    render(
      <>
        <HoverCard>
          <HoverCardTrigger>
            <Link href='#docs' data-testid='link'>
              Docs
            </Link>
          </HoverCardTrigger>
          <HoverCardContent>Body</HoverCardContent>
        </HoverCard>
        <HoverCard>
          <HoverCardTrigger>
            <Avatar aria-label='Ann Lee' data-testid='avatar'>
              <AvatarFallback>AL</AvatarFallback>
            </Avatar>
          </HoverCardTrigger>
          <HoverCardContent>Body</HoverCardContent>
        </HoverCard>
      </>,
    );
    expect(screen.getByTestId('link')).not.toHaveAttribute('data-slot');
    expect(screen.getByTestId('link')).toHaveAttribute('data-state', 'closed');
    expect(screen.getByTestId('avatar')).toHaveAttribute('data-slot', 'avatar');
    expect(screen.getByTestId('avatar')).toHaveAttribute('data-state', 'closed');
  });

  it('content hover-card-content, positioner hover-card-positioner', () => {
    render(
      <HoverCard data-testid='card' open onOpenChange={noop}>
        <HoverCardTrigger>
          <a href='#ada'>Ada</a>
        </HoverCardTrigger>
        <HoverCardContent>Body</HoverCardContent>
      </HoverCard>,
    );
    const el = defined(content(), 'content');
    expect(el).toHaveAttribute('data-slot', 'hover-card-content');
    expect(el.parentElement).toHaveAttribute('data-slot', 'hover-card-positioner');
    expect(el.parentElement?.parentElement).toBe(document.body);
  });
});

describe('E2E scenarios in jsdom (HoverCard.e2e.ts:99-243)', () => {
  withFakeTimers();

  it('stays open over the card for three close delays', async () => {
    renderCard();
    pointerEnter(trigger());
    await advance(600);
    pointerLeave(trigger());
    pointerEnter(screen.getByTestId('card--header'));
    await advance(900);
    expect(content()).toHaveAttribute('data-state', 'open');
  });

  it('closes 300 ms after the pointer leaves', async () => {
    renderCard();
    pointerEnter(trigger());
    await advance(600);
    pointerLeave(trigger());
    await advance(300);
    expect(content()).toBeNull();
  });

  it('touch opens nothing within 1200 ms', async () => {
    renderCard();
    fireEvent.pointerEnter(trigger(), { pointerType: 'touch' });
    await advance(1200);
    expect(content()).toBeNull();
  });

  it('opens on focus; blur away closes a focus-opened card at once', async () => {
    renderCard();
    act(() => trigger().focus());
    await advance(600);
    expect(content()).toBeInTheDocument();
    act(() => screen.getByTestId('after').focus());
    expect(content()).toBeNull();
  });

  it('Escape closes it and keeps focus on the trigger', async () => {
    renderCard();
    act(() => trigger().focus());
    await advance(600);
    await nextFrame();
    fireEvent.keyDown(trigger(), { key: 'Escape' });
    await advance(300);
    expect(content()).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it('adds no ARIA: the trigger keeps its name, the content has no role and tabindex=-1', async () => {
    renderCard();
    pointerEnter(trigger());
    await advance(600);
    expect(trigger()).toHaveAccessibleName('Ada Lovelace');
    expect(trigger()).not.toHaveAttribute('aria-haspopup');
    expect(trigger()).not.toHaveAttribute('aria-expanded');
    expect(trigger()).not.toHaveAttribute('type');
    expect(content()).not.toHaveAttribute('role');
    expect(content()).toHaveAttribute('tabindex', '-1');
    // Focus never moves into the card.
    expect(document.activeElement).toBe(document.body);
  });
});

// The same fixtures on both kits: the lab parts, lab Avatar and lab OverflowTooltip, or the DS ones.
type LabKit = typeof LabIndex & typeof LabAvatar & typeof LabOverflowTooltip;
type DsKit = typeof DsIndex & typeof DsAvatar & typeof DsOverflowTooltip;
type Kit = { [N in keyof LabKit & keyof DsKit]: LabKit[N] | DsKit[N] };
const LAB: Kit = { ...LabIndex, ...LabAvatar, ...LabOverflowTooltip };
const DS: Kit = { ...DsIndex, ...DsAvatar, ...DsOverflowTooltip };

const WEEK_AGO = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

const withoutAction = (K: Kit) => (
  <K.HoverCard data-testid='card'>
    <K.AgentItem agent='lens' size={20}>
      <K.AvatarContent>
        <K.AvatarName>
          <K.HoverCardTrigger data-testid='card--trigger'>
            <Link href='#' size='md'>
              Lens
            </Link>
          </K.HoverCardTrigger>
        </K.AvatarName>
      </K.AvatarContent>
    </K.AgentItem>
    <K.HoverCardContent>
      <K.HoverCardHeader>
        <AgentAvatar agent='lens' size={56} state='idle' seed='lens' />
        <K.HoverCardTitle variant='agent'>Lens</K.HoverCardTitle>
        <Badge variant='dotted' type='secondary' color='green'>
          On duty
        </Badge>
        <K.HoverCardDescription>API Inventory Reviewer</K.HoverCardDescription>
      </K.HoverCardHeader>
      <Separator spacing={6} />
      <Attribute orientation='horizontal' data-testid='card--runs'>
        <AttributeLabel>Runs</AttributeLabel>
        <AttributeValue>
          <HStack gap={4} wrap='wrap' className='min-w-0'>
            <Tag>Every day at 09:00</Tag>
          </HStack>
        </AttributeValue>
      </Attribute>
      <Attribute orientation='horizontal' isEmpty data-testid='card--latest-run'>
        <AttributeLabel>Latest run</AttributeLabel>
        <AttributeValue />
      </Attribute>
    </K.HoverCardContent>
  </K.HoverCard>
);

const LONG_NAME = 'Konstantin Aleksandrovich Konstantinopolsky';

const longValues = (K: Kit) => (
  <K.HoverCard data-testid='card'>
    <K.Avatar size='sm'>
      <K.AvatarFallback name={LONG_NAME} />
      <K.AvatarContent>
        <K.AvatarName>
          <K.HoverCardTrigger data-testid='card--trigger'>
            <Link href='#' size='md'>
              {LONG_NAME}
            </Link>
          </K.HoverCardTrigger>
        </K.AvatarName>
      </K.AvatarContent>
    </K.Avatar>
    <K.HoverCardContent>
      <K.HoverCardHeader>
        <K.Avatar size='xl'>
          <K.AvatarFallback name={LONG_NAME} />
        </K.Avatar>
        <K.HoverCardTitle>{LONG_NAME}</K.HoverCardTitle>
        <Badge variant='dotted' type='secondary' color='w-orange'>
          Invite expired
        </Badge>
        <K.HoverCardDescription>
          konstantin.aleksandrovich.konstantinopolsky@security-operations.example.com
        </K.HoverCardDescription>
      </K.HoverCardHeader>
      <Separator spacing={6} />
      <Attribute orientation='horizontal' data-testid='card--team'>
        <AttributeLabel>Team</AttributeLabel>
        <AttributeValue>
          <K.OverflowTooltip>
            <K.OverflowTooltipTrigger>
              <span className='truncate'>Security Operations Center, EMEA night shift</span>
            </K.OverflowTooltipTrigger>
            <K.OverflowTooltipContent>
              Security Operations Center, EMEA night shift
            </K.OverflowTooltipContent>
          </K.OverflowTooltip>
        </AttributeValue>
      </Attribute>
      <Attribute orientation='horizontal' data-testid='card--last-active'>
        <AttributeLabel>Last active</AttributeLabel>
        <AttributeValue>
          <FormatDateTime value={WEEK_AGO} format='relative' />
        </AttributeValue>
      </Attribute>
      <K.HoverCardAction>View user</K.HoverCardAction>
    </K.HoverCardContent>
  </K.HoverCard>
);

// Hover the trigger and wait out the open delay. The lab hover card trigger and the lab overflow
// tooltip trigger (the Team value) carry no slot, as Ark's: name them as lookParity names the Ark
// parts (`hover-card-trigger`, `tooltip-trigger`), to pair them.
const hoverOpen = async () => {
  pointerEnter(screen.getByTestId('card--trigger'));
  await advance(600);
  await nextFrame();
  expect(screen.getByTestId('card--content')).toHaveAttribute('data-state', 'open');
  const unslotted = (selector: string) =>
    document.querySelectorAll(`${selector}:not([data-scope]):not([data-slot])`);
  for (const el of unslotted('[data-testid="card--trigger"]'))
    el.setAttribute('data-slot', 'hover-card-trigger');
  for (const el of unslotted('[data-testid="card--team"] .truncate'))
    el.setAttribute('data-slot', 'tooltip-trigger');
};

describe('Look parity with components/HoverCard', () => {
  withFakeTimers();

  it('WithoutAction, open', async () => {
    expect(await lookParity(withoutAction(LAB), withoutAction(DS), { prepare: hoverOpen })).toBe(
      '',
    );
  });

  it('LongValues, open', async () => {
    expect(await lookParity(longValues(LAB), longValues(DS), { prepare: hoverOpen })).toBe('');
  });
});

describe('Public API parity with components/HoverCard', () => {
  it('has a lab story for every DS story', () => {
    expect(Object.keys(LabStories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports the DS value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('keeps the DS props; ids is dropped, defaultOpen and the details argument are new (R141)', () => {
    type Drops = 'ids' | 'onOpenChange';
    type Pins = [
      Equals<
        Pick<HoverCardProps, Exclude<keyof DsIndex.HoverCardProps, Drops>>,
        Omit<DsIndex.HoverCardProps, Drops>
      >,
      Equals<Exclude<keyof HoverCardProps, keyof DsIndex.HoverCardProps>, 'defaultOpen'>,
      Equals<HoverCardProps['defaultOpen'], boolean | undefined>,
      Equals<
        Parameters<NonNullable<HoverCardProps['onOpenChange']>>,
        [boolean, HoverCardOpenChangeDetails]
      >,
      Equals<
        HoverCardOpenChangeReason,
        | 'trigger-hover'
        | 'trigger-focus'
        | 'focus-out'
        | 'escape-key'
        | 'outside-press'
        | 'parent-close'
        | 'imperative'
        | 'window-blur'
        | 'anchor-hidden'
      >,
      Equals<HoverCardOpenChangeDetails['reason'], HoverCardOpenChangeReason>,
      Equals<Extract<keyof HoverCardOpenChangeDetails, 'reopen'>, never>,
      Equals<Exclude<keyof HoverCardTriggerProps, keyof DsIndex.HoverCardTriggerProps>, never>,
      Equals<Exclude<keyof DsIndex.HoverCardTriggerProps, keyof HoverCardTriggerProps>, never>,
      Equals<HoverCardTriggerProps['children'], DsIndex.HoverCardTriggerProps['children']>,
      Equals<HoverCardTriggerProps['ref'], DsIndex.HoverCardTriggerProps['ref']>,
      Equals<HoverCardTriggerProps['value'], string | undefined>,
      Equals<HoverCardContentProps, DsIndex.HoverCardContentProps>,
      Equals<HoverCardTitleProps, DsIndex.HoverCardTitleProps>,
      Equals<HoverCardDescriptionProps, DsIndex.HoverCardDescriptionProps>,
      Equals<HoverCardHeaderProps, DsIndex.HoverCardHeaderProps>,
      Equals<HoverCardActionProps, Omit<DsIndex.HoverCardActionProps, 'as'>>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
    // The DS props without ids fit the lab props as they are: a DS `(open: boolean) => void`
    // handler ignores the details argument.
    const dsHandler: NonNullable<DsIndex.HoverCardProps['onOpenChange']> = noop;
    const ds: Omit<DsIndex.HoverCardProps, 'ids'> = { children: null, onOpenChange: dsHandler };
    const lab: HoverCardProps = ds;
    expect(lab.children).toBeNull();
  });
});

describe('Logical parent close (step 10, R149)', () => {
  it('closes with parent-close when its kernel dialog-preset parent layer is removed', async () => {
    const { layer, wrap } = parentLayer();
    const onOpenChange = rs.fn();
    render(
      wrap(
        <HoverCard defaultOpen onOpenChange={onOpenChange}>
          <HoverCardTrigger>
            <a href='#ada'>Ada Lovelace</a>
          </HoverCardTrigger>
          <HoverCardContent>Card</HoverCardContent>
        </HoverCard>,
      ),
    );
    await waitFor(() => expect(screen.getByText('Card')).toBeInTheDocument());
    act(() => layer.remove());
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'parent-close' }),
    );
  });
});
