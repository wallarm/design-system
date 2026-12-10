import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createListCollection } from './collection';
import { Select } from './Select';
import { SelectButton } from './SelectButton';
import { SelectLevels } from './SelectLevels';
import { SelectPositioner } from './SelectPositioner';

const REGIONS = [
  { value: 'europe', label: 'Europe', children: [{ value: 'amsterdam', label: 'Amsterdam' }] },
  { value: 'asia', label: 'Asia', children: [{ value: 'tokyo', label: 'Tokyo' }] },
];
const collection = createListCollection({ items: REGIONS });

const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const panels = () => screen.getAllByTestId('region--level');

// jsdom has no layout: the row and the top panel sit at 200, the opener wherever a test puts it,
// every panel is 40 px high and the window 300 px.
let openerTop = 0;
const box = (top: number) =>
  ({
    x: 0,
    y: top,
    top,
    left: 0,
    right: 0,
    bottom: top,
    width: 0,
    height: 0,
    toJSON: () => ({}),
  }) as DOMRect;

beforeEach(() => {
  openerTop = 0;
  rs.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.getAttribute('aria-expanded') === 'true') return box(openerTop);
    if (this.getAttribute('data-slot') === 'select-levels') return box(200);
    if (this.getAttribute('data-testid') === 'region--level') return box(200);
    return box(0);
  });
  rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40);
  rs.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(300);
});
afterEach(() => {
  rs.restoreAllMocks();
});

const open = async () => {
  render(
    <Select collection={collection} data-testid='region'>
      <SelectButton aria-label='Region' />
      <SelectPositioner>
        <SelectLevels />
      </SelectPositioner>
    </Select>,
  );
  act(() => screen.getByRole('combobox', { name: 'Region' }).focus());
  await userEvent.keyboard('{ArrowDown}');
  await frame();
};

describe('SelectLevels panel alignment', () => {
  it('lines the next panel up with its opener, as FilterCascade', async () => {
    openerTop = 230;
    await open();
    // 230 - 200 - PANEL_INSET 9; room is 300 - 8 - 200 - 40 = 52.
    expect(panels()[1]).toHaveStyle({ marginTop: '21px' });
  });

  it('keeps the next panel inside the window when its opener sits low', async () => {
    openerTop = 400;
    await open();
    // 191 would put the panel's bottom at 431; the window ends at 292.
    expect(panels()[1]).toHaveStyle({ marginTop: '52px' });
  });

  it('follows its opener as the previous panel scrolls', async () => {
    openerTop = 230;
    await open();
    expect(panels()[1]).toHaveStyle({ marginTop: '21px' });
    openerTop = 210;
    act(() => {
      panels()[0]?.dispatchEvent(new Event('scroll'));
    });
    expect(panels()[1]).toHaveStyle({ marginTop: '1px' });
    openerTop = 150;
    act(() => {
      panels()[0]?.dispatchEvent(new Event('scroll'));
    });
    expect(panels()[1]).toHaveStyle({ marginTop: '0px' });
  });
});
