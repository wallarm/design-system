// The lab TimeDropdown (R170) against DS TemporalCore/TimeDropdown: options and labels (recon
// date-core.md §8 row 10), the key capture (useTimeDropdownKeyCapture.ts, OB-DI5 copied), the pick
// (OB-DI13 copied, `item-press`), the named fixes (OB-DI4 labels follow the input's hour cycle,
// OB-DI6 the highlight on the focused segment, OB-DI7 options out of the Tab order), the DS
// TimeInput e2e "Time Dropdown Steps" scenario by test id, and the look against DS.
import type { ReactNode } from 'react';

import { Time } from '@internationalized/date';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { DateFormatProvider } from '../../../../components/DateFormatProvider';
import { HStack, VStack } from '../../../../components/Stack';
import { TimeInput as DsTimeInput } from '../../../../components/TimeInput';
import * as DsTimeStories from '../../../../components/TimeInput/TimeInput.stories';
import { defined } from '../../../testing/dom';
import { storyComponent } from '../../../testing/labStory';
import { lookParity } from '../../../testing/lookParity';
import { scrollAreaParity } from '../../../testing/scrollAreaParity';
import { Drawer, DrawerBody, DrawerContent } from '../../Drawer';
import { TimeInput } from '../../TimeInput';
import * as LabTimeStories from '../../TimeInput/TimeInput.stories';
import { DateInput } from '../index';

const seg = (type: string, id = 'ti') => screen.getByTestId(`${id}--segment-${type}`);
const list = (id = 'ti') => screen.getByTestId(`${id}--time-dropdown`);
const noList = (id = 'ti') => screen.queryByTestId(`${id}--time-dropdown`);
const labels = (id = 'ti') =>
  within(list(id))
    .getAllByRole('option')
    .map(el => el.textContent);
const highlighted = (type = 'hour', id = 'ti') => {
  const active = seg(type, id).getAttribute('aria-activedescendant');
  return active ? document.getElementById(active)?.textContent : null;
};
const focus = (el: HTMLElement) => act(() => el.focus());
const calls = (fn: ReturnType<typeof rs.fn>) =>
  fn.mock.calls.map(([value, details]: unknown[]) => [
    value,
    typeof details === 'object' && details !== null && 'reason' in details
      ? details.reason
      : undefined,
  ]);

const H24 = ({ children }: { children: ReactNode }) => (
  <DateFormatProvider order='day-first' hourCycle={24}>
    {children}
  </DateFormatProvider>
);
const H12 = ({ children }: { children: ReactNode }) => (
  <DateFormatProvider order='day-first' hourCycle={12}>
    {children}
  </DateFormatProvider>
);

describe('Options (recon date-core.md §8 row 10)', () => {
  it('48 options at a 30 minute step, 00:00 to 23:30 on a 24 hour clock', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown timeStep={30} />, { wrapper: H24 });
    await focus(seg('hour'));
    const all = labels();
    expect(all).toHaveLength(48);
    expect([all[0], all.at(-1)]).toEqual(['00:00', '23:30']);
  });

  it('96 options at 15, 12:00 AM to 11:45 PM on a 12 hour clock', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown timeStep={15} />, { wrapper: H12 });
    await focus(seg('hour'));
    const all = labels();
    expect(all).toHaveLength(96);
    expect([all[0], all.at(-1)]).toEqual(['12:00 AM', '11:45 PM']);
  });

  it('12:00 AM to 11:30 PM at 30 on a 12 hour clock', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown />, { wrapper: H12 });
    await focus(seg('hour'));
    const all = labels();
    expect([all[0], all.at(-1)]).toEqual(['12:00 AM', '11:30 PM']);
  });

  it('zero-pads a single-digit 12 hour label, as DS formatTime: 02:00 AM, 02:30 PM', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown />, { wrapper: H12 });
    await focus(seg('hour'));
    const all = labels();
    expect([all[4], all[29]]).toEqual(['02:00 AM', '02:30 PM']);
  });

  it('highlights the option closest to the value: 10:44 at 30 is 10:30', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown defaultValue='10:44' />, { wrapper: H24 });
    await focus(seg('hour'));
    expect(highlighted()).toBe('10:30');
  });

  it('marks the option equal to the value selected (aria-selected), the others not', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown defaultValue='10:30' />, { wrapper: H24 });
    await focus(seg('hour'));
    const selected = within(list())
      .getAllByRole('option')
      .filter(el => el.getAttribute('aria-selected') === 'true');
    expect(selected.map(el => el.textContent)).toEqual(['10:30']);
  });

  it('OB-DI4 fixed: with no provider the labels follow the input hour cycle (en-US: 12 h)', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown defaultValue='22:00' />);
    expect(seg('day-period')).toHaveTextContent('PM');
    await focus(seg('hour'));
    expect(labels()[0]).toBe('12:00 AM');
    expect(highlighted()).toBe('10:00 PM');
  });

  it('renders nothing without showTimeDropdown, or on a date-only DateInput', async () => {
    render(
      <>
        <TimeInput data-testid='ti' />
        <DateInput data-testid='di' showTimeDropdown />
      </>,
    );
    await focus(seg('hour'));
    expect(noList()).toBeNull();
    await focus(seg('day', 'di'));
    expect(noList('di')).toBeNull();
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

describe('Keys (useTimeDropdownKeyCapture.ts, OB-DI5 copied)', () => {
  it('opens on focus; ↓ from no highlight goes to the first option, ↑ wraps to the last', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown />, { wrapper: H24 });
    await focus(seg('hour'));
    expect(list()).toBeInTheDocument();
    expect(highlighted()).toBeNull();
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toBe('00:00');
    await userEvent.keyboard('{ArrowUp}');
    expect(highlighted()).toBe('23:30');
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toBe('00:00');
  });

  it('↑ from no highlight goes to the last option', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown />, { wrapper: H24 });
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowUp}');
    expect(highlighted()).toBe('23:30');
  });

  it('↑ while open moves the highlight and leaves the hour unchanged', async () => {
    const onValueChange = rs.fn();
    render(
      <TimeInput
        data-testid='ti'
        showTimeDropdown
        defaultValue='10:00'
        onValueChange={onValueChange}
      />,
      { wrapper: H24 },
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowUp}');
    expect(highlighted()).toBe('09:30');
    expect(seg('hour')).toHaveTextContent('10');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('←/→ are swallowed while open: focus stays on the hour', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown />, { wrapper: H24 });
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowRight}');
    expect(seg('hour')).toHaveFocus();
  });

  it('Enter picks the highlighted option, emits item-press and closes; focus stays', async () => {
    const onValueChange = rs.fn();
    render(
      <TimeInput
        data-testid='ti'
        showTimeDropdown
        defaultValue='10:00'
        onValueChange={onValueChange}
      />,
      { wrapper: H24 },
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(calls(onValueChange)).toEqual([['10:30', 'item-press']]);
    expect(noList()).toBeNull();
    expect(seg('hour')).toHaveFocus();
    expect(seg('minute')).toHaveTextContent('30');
  });

  it('Escape closes; then digits and ↑/↓ on time segments are swallowed; Enter reopens', async () => {
    const onValueChange = rs.fn();
    render(
      <TimeInput
        data-testid='ti'
        showTimeDropdown
        defaultValue='10:00'
        onValueChange={onValueChange}
      />,
      { wrapper: H24 },
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{Escape}');
    expect(noList()).toBeNull();
    await userEvent.keyboard('5{ArrowUp}{ArrowDown}');
    expect(seg('hour')).toHaveTextContent('10');
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    expect(list()).toBeInTheDocument();
  });

  it('digits type into the segment while the list is open', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown />, { wrapper: H24 });
    await focus(seg('hour'));
    await userEvent.keyboard('09');
    expect(seg('hour')).toHaveTextContent('09');
  });

  it('closed, a date segment takes digits (only time segments swallow them)', async () => {
    render(<DateInput data-testid='di' granularity='minute' showTimeDropdown />, { wrapper: H24 });
    await focus(seg('day', 'di'));
    expect(list('di')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}5');
    expect(seg('day', 'di')).toHaveTextContent('5');
  });
});

describe('Pick (OB-DI13 copied)', () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ['Date'] });
    rs.setSystemTime(new Date(2026, 6, 8, 12, 0));
  });
  afterEach(() => {
    rs.useRealTimers();
  });

  it('a date-time keeps its date and zeroes the seconds', async () => {
    const onValueChange = rs.fn();
    render(
      <DateInput
        data-testid='di'
        granularity='second'
        showTimeDropdown
        defaultValue='2026-01-01T22:15:30'
        onValueChange={onValueChange}
      />,
      { wrapper: H24 },
    );
    await focus(seg('hour', 'di'));
    expect(highlighted('hour', 'di')).toBe('22:00');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(calls(onValueChange)).toEqual([['2026-01-01T22:30:00', 'item-press']]);
  });

  it('an empty date-time takes today at that time', async () => {
    const onValueChange = rs.fn();
    render(
      <DateInput
        data-testid='di'
        granularity='minute'
        showTimeDropdown
        onValueChange={onValueChange}
      />,
      { wrapper: H24 },
    );
    await focus(seg('hour', 'di'));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(calls(onValueChange)).toEqual([['2026-07-08T00:30', 'item-press']]);
  });

  it('a mouse pick emits, closes and keeps focus on the segment (OB-R8: DS keeps it too)', async () => {
    const onValueChange = rs.fn();
    render(<TimeInput data-testid='ti' showTimeDropdown onValueChange={onValueChange} />, {
      wrapper: H24,
    });
    await userEvent.click(seg('hour'));
    const option = defined(
      within(list())
        .getAllByRole('option')
        .find(el => el.textContent === '14:30'),
      'the 14:30 option',
    );
    await userEvent.click(option);
    expect(calls(onValueChange)).toEqual([['14:30', 'item-press']]);
    expect(noList()).toBeNull();
    expect(seg('hour')).toHaveFocus();
  });

  it('a vetoed pick moves nothing (uncontrolled)', async () => {
    const veto = rs.fn((_value: string | null, details: { cancel(): void }) => details.cancel());
    render(
      <TimeInput data-testid='ti' showTimeDropdown defaultValue='10:00' onValueChange={veto} />,
      { wrapper: H24 },
    );
    await focus(seg('hour'));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(veto).toHaveBeenCalledTimes(1);
    expect(seg('minute')).toHaveTextContent('00');
  });
});

describe('ARIA and focus (OB-DI6, OB-DI7 fixed)', () => {
  it('the focused segment points at the list and its highlighted option', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown defaultValue='10:00' />, {
      wrapper: H24,
    });
    await focus(seg('hour'));
    const listbox = screen.getByRole('listbox', { name: 'Time selection' });
    // A spinbutton can't take `aria-expanded` (axe aria-allowed-attr).
    expect(seg('hour')).not.toHaveAttribute('aria-expanded');
    expect(seg('hour')).toHaveAttribute('aria-controls', listbox.id);
    const active = seg('hour').getAttribute('aria-activedescendant') ?? '';
    expect(document.getElementById(active)).toHaveAttribute('role', 'option');
    expect(seg('minute')).not.toHaveAttribute('aria-controls');
    await userEvent.keyboard('{Escape}');
    expect(seg('hour')).not.toHaveAttribute('aria-controls');
    expect(seg('hour')).not.toHaveAttribute('aria-activedescendant');
  });

  it('options are div[role=option] with no tabindex: Tab goes from the hour to the minute', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown />, { wrapper: H24 });
    await focus(seg('hour'));
    for (const option of within(list()).getAllByRole('option')) {
      expect(option.tagName).toBe('DIV');
      expect(option).not.toHaveAttribute('tabindex');
    }
    await userEvent.tab();
    expect(seg('minute')).toHaveFocus();
    expect(list()).toBeInTheDocument();
  });

  it('the scroller is out of the Tab order too (Chromium makes a bare scroller a Tab stop)', async () => {
    render(<TimeInput data-testid='ti' showTimeDropdown />, { wrapper: H24 });
    await focus(seg('hour'));
    // The one element with a tabindex inside the list is the scroller, at -1.
    const stops = [...list().querySelectorAll('[tabindex]')].map(el => el.getAttribute('tabindex'));
    expect(stops).toEqual(['-1']);
  });

  it('the list unmounts when focus leaves the field', async () => {
    render(
      <>
        <TimeInput data-testid='ti' showTimeDropdown />
        <button type='button' data-testid='after'>
          after
        </button>
      </>,
      { wrapper: H24 },
    );
    await focus(seg('minute'));
    expect(list()).toBeInTheDocument();
    await focus(screen.getByTestId('after'));
    expect(noList()).toBeNull();
  });
});

describe('Inside a lab Drawer (cross-widget, Task 18)', () => {
  const flush = async () => {
    await act(() => new Promise(resolve => requestAnimationFrame(resolve)));
    await act(() => new Promise(resolve => requestAnimationFrame(resolve)));
    await act(() => new Promise(resolve => setTimeout(resolve, 0)));
  };

  it('the inline list is live (not inert) and picks; Escape closes the list, then the drawer', async () => {
    const onValueChange = rs.fn();
    const onOpenChange = rs.fn();
    render(
      <Drawer data-testid='drawer' defaultOpen onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerBody>
            <DateInput
              data-testid='di'
              granularity='minute'
              showTimeDropdown
              defaultValue='2026-01-01T10:00'
              onValueChange={onValueChange}
            />
          </DrawerBody>
        </DrawerContent>
      </Drawer>,
      { wrapper: H24 },
    );
    await flush();
    await focus(seg('hour', 'di'));
    // Inline in the field (DS placement), inside the drawer content: no portal, no inert.
    expect(screen.getByTestId('drawer--content').contains(list('di'))).toBe(true);
    expect(list('di').closest('[inert]')).toBeNull();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(calls(onValueChange)).toEqual([['2026-01-01T10:30', 'item-press']]);
    expect(seg('hour', 'di')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(list('di')).toBeInTheDocument();
    // DS (Zag) closes the drawer and the list with one Escape, its listener at document capture.
    // The kernel layer hears Escape after the field (UI SDK f29cbc41): the list takes the first
    // Escape, the drawer the next (MIGRATION.md → `escape-routing`).
    await userEvent.keyboard('{Escape}');
    await flush();
    expect(noList('di')).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await flush();
    expect(onOpenChange.mock.calls.map(([open, details]) => [open, details.reason])).toEqual([
      [false, 'escape-key'],
    ]);
  });
});

describe('DS e2e scenarios (TimeInput.e2e.ts)', () => {
  it('Time Dropdown Steps: a click on the hour shows the "Time selection" listbox', async () => {
    const Lab = storyComponent(LabTimeStories, 'TimeDropdownSteps');
    render(<Lab />);
    await userEvent.click(seg('hour', 'time-dropdown-15-12h'));
    expect(list('time-dropdown-15-12h')).toBeVisible();
    expect(list('time-dropdown-15-12h')).toHaveAccessibleName('Time selection');
  });
});

// DS's listbox and options carry no data-slot (lookParity never pairs them): their classes are
// compared here, with the DS option `button` read as the lab `div` (OB-DI7).
describe('List and option classes against DS', () => {
  // The lab list moves dropdownMenuClassNames' viewport token onto its viewport (lookParity checks it).
  const VIEWPORT_TOKEN = '[&_[data-part=viewport]]:overscroll-none';
  const tokens = (el: Element) =>
    [...el.classList]
      .filter(token => token !== VIEWPORT_TOKEN)
      .sort()
      .join(' ');
  const read = (container: HTMLElement) => {
    const listbox = within(container).getByRole('listbox');
    return [tokens(listbox), ...within(listbox).getAllByRole('option').map(tokens)];
  };
  for (const hourCycle of [12, 24] as const) {
    it(`${hourCycle} h, a value, the highlight moved off it`, async () => {
      const Provider = hourCycle === 12 ? H12 : H24;
      const lab = render(
        <TimeInput data-testid='lab' showTimeDropdown timeStep={60} defaultValue='10:00' />,
        { wrapper: Provider },
      );
      await focus(seg('hour', 'lab'));
      await userEvent.keyboard('{ArrowDown}');
      const labLook = read(lab.container);
      lab.unmount();
      const ds = render(
        <DsTimeInput showTimeDropdown timeStep={60} defaultValue={new Time(10, 0)} />,
        { wrapper: Provider },
      );
      await focus(defined(within(ds.container).getAllByRole('spinbutton')[0], 'the hour'));
      await userEvent.keyboard('{ArrowDown}');
      expect(labLook).toEqual(read(ds.container));
    });
  }
});

describe('Look parity (open TimeDropdownSteps against DS)', () => {
  const DsSteps = storyComponent(DsTimeStories, 'TimeDropdownSteps');
  const scrollArea = scrollAreaParity();
  // The lab half of the TimeDropdownSteps story (the DS story's layout and fields).
  const LabSteps = () => (
    <HStack gap={24}>
      {([12, 24] as const).map(cycle => (
        <DateFormatProvider key={cycle} order='day-first' hourCycle={cycle}>
          <VStack gap={12}>
            <span className='sb-annotation'>{cycle}-hour format</span>
            {[15, 30, 60].map(step => (
              <TimeInput
                key={step}
                placeholder={`Every ${step} min`}
                showTimeDropdown
                timeStep={step}
              />
            ))}
          </VStack>
        </DateFormatProvider>
      ))}
    </HStack>
  );
  it('TimeDropdownSteps, the first field open', async () => {
    const openFirst = async () => {
      await focus(defined(screen.getAllByRole('spinbutton')[0], 'the hour'));
    };
    expect(
      await lookParity(<LabSteps />, <DsSteps />, {
        prepare: openFirst,
        ignoreSlots: [
          'time-input-segment',
          'time-input-literal',
          'time-input-description',
          'time-input-hidden-input',
          // DS's list and options carry none; compared by the class test above.
          'time-dropdown',
          'time-dropdown-option',
        ],
        classAliases: scrollArea.classAliases,
        labOnlyClasses: scrollArea.labOnlyClasses,
        ignoreAttrs: {
          input: ['style', 'data-react-aria-pressable'],
          'scroll-area-corner': ['data-state'],
        },
        extraAttrs: ['aria-invalid', 'data-readonly', 'data-size'],
      }),
    ).toBe('');
  });
});
