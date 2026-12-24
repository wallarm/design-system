// X-11: an overlay that opened and closed, or unmounted, leaves no listener, frame, observer or
// layer behind, however often it happens.
import type { ReactElement } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render } from '@testing-library/react';
import { leaked, trackLeaks } from '@wallarm-org/behaviors/testing';

import { Command, CommandContent, CommandInput, CommandTrigger } from '../components/Command';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/Dialog';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '../components/Drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/DropdownMenu';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '../components/HoverCard';
import { Popover, PopoverContent, PopoverTrigger } from '../components/Popover';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectOption,
  SelectOptionText,
  SelectPositioner,
} from '../components/Select';
import { Toaster, toaster } from '../components/Toast';
import { Tooltip, TooltipContent, TooltipTrigger } from '../components/Tooltip';
import { Tour, type TourStep } from '../components/Tour';

interface Driver {
  name: string;
  render(open: boolean): ReactElement;
  /** Opens and closes what no `open` prop controls. */
  toggle?(open: boolean): void;
}

const fruit = createListCollection({ items: [{ value: 'apple', label: 'Apple' }] });
const steps: TourStep[] = [
  { id: 'one', title: 'One', target: () => document.querySelector('[data-testid=target]') },
];

const drivers: Driver[] = [
  {
    name: 'Dialog',
    render: open => (
      <Dialog open={open}>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Title</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    ),
  },
  {
    name: 'Drawer',
    render: open => (
      <Drawer open={open}>
        <DrawerTrigger>Open</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Title</DrawerTitle>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>
    ),
  },
  {
    name: 'Popover',
    render: open => (
      <Popover open={open}>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent aria-label='Details'>
          <button type='button'>One</button>
        </PopoverContent>
      </Popover>
    ),
  },
  {
    name: 'Tooltip',
    render: open => (
      <Tooltip open={open}>
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent>Saves the rule</TooltipContent>
      </Tooltip>
    ),
  },
  {
    name: 'HoverCard',
    render: open => (
      <HoverCard open={open}>
        <HoverCardTrigger>
          <a href='/ann'>Ann</a>
        </HoverCardTrigger>
        <HoverCardContent>About Ann</HoverCardContent>
      </HoverCard>
    ),
  },
  {
    name: 'DropdownMenu',
    render: open => (
      <DropdownMenu open={open}>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
  {
    name: 'Select',
    render: open => (
      <Select collection={fruit} open={open}>
        <SelectButton aria-label='Fruit' />
        <SelectPositioner>
          <SelectContent>
            {fruit.items.map(item => (
              <SelectOption key={item.value} item={item}>
                <SelectOptionText>{item.label}</SelectOptionText>
              </SelectOption>
            ))}
          </SelectContent>
        </SelectPositioner>
      </Select>
    ),
  },
  {
    name: 'Command',
    render: open => (
      <Command open={open}>
        <CommandTrigger>Search</CommandTrigger>
        <CommandContent>
          <CommandInput aria-label='Search' />
        </CommandContent>
      </Command>
    ),
  },
  {
    name: 'Toast',
    render: () => <Toaster />,
    toggle: open => {
      if (open) toaster.create({ id: 'saved', title: 'Saved' });
      else toaster.dismiss('saved');
    },
  },
  {
    name: 'Tour',
    render: open => (
      <>
        <button type='button' data-testid='target'>
          Target
        </button>
        <Tour steps={steps} open={open} />
      </>
    ),
  },
];

const WARM_UP = 3;
const CYCLES = 200;

describe('Leaks', () => {
  let track: ReturnType<typeof trackLeaks>;
  beforeEach(() => {
    rs.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'Date',
      ],
    });
    track = trackLeaks();
  });
  afterEach(() => {
    track.restore();
    rs.useRealTimers();
  });

  const settle = ({ toggle }: Driver) =>
    act(async () => {
      // Running every timer would run an open toast to its end.
      if (toggle) rs.advanceTimersByTime(1000);
      else rs.runAllTimers();
    });

  // What `cycle` leaves after `times` runs, past what it sets up once.
  const leaksOf = async (cycle: () => Promise<void>, times: number) => {
    for (let i = 0; i < WARM_UP; i++) await cycle();
    const before = track.read();
    for (let i = 0; i < times; i++) await cycle();
    return leaked(before, track.read());
  };

  const mountOf = async (driver: Driver, open: boolean) => {
    const { render: element, toggle } = driver;
    const view = render(element(open));
    const flip = async (next: boolean) => {
      view.rerender(element(next));
      if (toggle) act(() => toggle(next));
      await settle(driver);
    };
    if (toggle && open) act(() => toggle(true));
    await settle(driver);
    return { flip, unmount: view.unmount };
  };

  it.each(drivers)('$name: opening and closing 200 times leaves nothing behind', async driver => {
    const { flip } = await mountOf(driver, false);
    const cycle = async () => {
      await flip(true);
      await flip(false);
    };
    expect(await leaksOf(cycle, CYCLES)).toEqual([]);
    // It did open: what an open one holds is counted.
    const closed = track.read();
    await flip(true);
    expect(leaked(closed, track.read())).not.toEqual([]);
  });

  it.each(drivers)(
    '$name: mounting and unmounting 200 times leaves nothing behind',
    async driver => {
      const cycle = async () => {
        const { unmount } = await mountOf(driver, false);
        unmount();
        await settle(driver);
      };
      expect(await leaksOf(cycle, CYCLES)).toEqual([]);
    },
  );

  it.each(drivers)('$name: unmounting while open leaves nothing behind', async driver => {
    const cycle = async () => {
      const { unmount } = await mountOf(driver, true);
      unmount();
      driver.toggle?.(false);
      await settle(driver);
    };
    expect(await leaksOf(cycle, WARM_UP)).toEqual([]);
  });
});
