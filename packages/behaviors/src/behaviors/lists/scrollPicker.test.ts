// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// UI SDK's `packages/core/test/scroll-picker.test.ts`.
import { afterEach, describe, expect, rs, test } from '@rstest/core';

import { defined, query, queryAll } from '../../tests/dom';
import { bindScrollPicker, nearestEnabled, pickerPosition } from './scrollPicker';

afterEach(() => {
  document.body.innerHTML = '';
  rs.useRealTimers();
});

describe('pickerPosition', () => {
  const centers = [20, 60, 100, 140];

  test('is the index of the option whose center it is', () => {
    expect(pickerPosition(centers, 20)).toBe(0);
    expect(pickerPosition(centers, 100)).toBe(2);
    expect(pickerPosition(centers, 140)).toBe(3);
  });

  test('is fractional between two centers', () => {
    expect(pickerPosition(centers, 80)).toBe(1.5);
    expect(pickerPosition(centers, 70)).toBe(1.25);
  });

  test('carries on at the spacing of the last two past either end', () => {
    expect(pickerPosition(centers, 0)).toBe(-0.5);
    expect(pickerPosition(centers, 160)).toBe(3.5);
  });

  test('follows options of different sizes', () => {
    expect(pickerPosition([10, 40, 120], 80)).toBe(1.5);
  });

  test('is 0 with fewer than two options', () => {
    expect(pickerPosition([], 50)).toBe(0);
    expect(pickerPosition([25], 50)).toBe(0);
  });
});

describe('nearestEnabled', () => {
  const none = () => false;

  test('rounds to the nearest option', () => {
    expect(nearestEnabled(1.4, 5, none)).toBe(1);
    expect(nearestEnabled(1.6, 5, none)).toBe(2);
  });

  test('stays within the options', () => {
    expect(nearestEnabled(-0.8, 5, none)).toBe(0);
    expect(nearestEnabled(7, 5, none)).toBe(4);
  });

  test('skips a disabled option for the closer neighbor', () => {
    const disabled = (index: number) => index === 2;
    expect(nearestEnabled(2.2, 5, disabled)).toBe(3);
    expect(nearestEnabled(1.8, 5, disabled)).toBe(1);
  });

  test('skips several disabled options', () => {
    const disabled = (index: number) => index >= 2;
    expect(nearestEnabled(4, 5, disabled)).toBe(1);
  });

  test('is -1 when every option is disabled', () => {
    expect(nearestEnabled(1, 3, () => true)).toBe(-1);
  });
});

describe('bindScrollPicker', () => {
  function render() {
    document.body.innerHTML = `
      <div role="listbox" aria-label="Hour">
        <div role="option" aria-selected="false">1</div>
        <div role="option" aria-selected="true">2</div>
        <div role="option" aria-selected="false">3</div>
      </div>`;
    return query(document, '[role="listbox"]', HTMLElement);
  }

  test("writes each option's offset from the center, and removes it on cleanup", () => {
    const list = render();
    const unbind = bindScrollPicker(list);
    const options = queryAll(list, '[role="option"]', HTMLElement);
    expect(options.every(option => option.style.getPropertyValue('--picker-offset'))).toBe(true);
    unbind();
    expect(options.some(option => option.style.getPropertyValue('--picker-offset'))).toBe(false);
  });

  // Lays the list out as a browser would: 180px tall with 72px of padding,
  // 36px options, and every box scaled by the transform around it.
  function layOut(list: HTMLElement, scale = 1, height = 180) {
    const options = queryAll(list, '[role="option"]', HTMLElement);
    const rect = (top: number, height: number) => new DOMRect(0, top * scale, 0, height * scale);
    Object.defineProperties(list, {
      offsetHeight: { value: 180 },
      clientHeight: { value: 180 },
      scrollHeight: { value: 144 + options.length * 36 },
    });
    list.getBoundingClientRect = () => rect(0, height);
    list.scrollTo = (options?: ScrollToOptions | number) => {
      if (typeof options !== 'object') throw new Error('scrollTo(x, y) is not mocked');
      list.scrollTop = options.top ?? 0;
    };
    options.forEach((option, index) => {
      option.getBoundingClientRect = () => rect(72 + index * 36 - list.scrollTop, 36);
    });
  }

  test('centers the selected option under a transform that scales the list', () => {
    const list = render();
    layOut(list, 0.5);
    const unbind = bindScrollPicker(list);
    expect(list.scrollTop).toBe(36);
    unbind();
  });

  test("a list with a fractional height isn't taken for a scaled one", () => {
    const list = render();
    layOut(list, 1, 180.4);
    const unbind = bindScrollPicker(list);
    expect(list.scrollTop).toBe(36);
    unbind();
  });

  test('bound while hidden, a scroll as the list shows centers the selected option and selects nothing', () => {
    const list = render();
    const selected: number[] = [];
    const unbind = bindScrollPicker(list, {
      onSelect: index => selected.push(index),
    });
    layOut(list);
    list.dispatchEvent(new Event('scroll'));
    expect(list.scrollTop).toBe(36);
    expect(selected).toEqual([]);
    unbind();
  });

  test('a value set from outside moves focus from the old option to the new one', async () => {
    const list = render();
    const options = queryAll(list, '[role="option"]', HTMLElement);
    options.forEach(option => option.setAttribute('tabindex', '-1'));
    layOut(list);
    const unbind = bindScrollPicker(list);
    defined(options[1], 'option 1').focus();
    defined(options[1], 'option 1').setAttribute('aria-selected', 'false');
    defined(options[0], 'option 0').setAttribute('aria-selected', 'true');
    await Promise.resolve();
    expect(document.activeElement).toBe(options[0]);
    unbind();
  });

  test('a value set from outside lands at the center when the browser drops the smooth scroll there', async () => {
    rs.useFakeTimers();
    const list = render();
    const options = queryAll(list, '[role="option"]', HTMLElement);
    layOut(list);
    list.scrollTo = (options?: ScrollToOptions | number) => {
      if (typeof options !== 'object') throw new Error('scrollTo(x, y) is not mocked');
      if (options.behavior !== 'smooth') {
        list.scrollTop = options.top ?? 0;
      }
    };
    const unbind = bindScrollPicker(list);
    defined(options[1], 'option 1').setAttribute('aria-selected', 'false');
    defined(options[2], 'option 2').setAttribute('aria-selected', 'true');
    await Promise.resolve();
    rs.advanceTimersByTime(120);
    expect(list.scrollTop).toBe(72);
    unbind();
  });

  test("a middle-button press during the picker's own scroll leaves the list where the hand has it", async () => {
    rs.useFakeTimers();
    const list = render();
    const options = queryAll(list, '[role="option"]', HTMLElement);
    layOut(list);
    list.scrollTo = (options?: ScrollToOptions | number) => {
      if (typeof options !== 'object') throw new Error('scrollTo(x, y) is not mocked');
      if (options.behavior !== 'smooth') {
        list.scrollTop = options.top ?? 0;
      }
    };
    const unbind = bindScrollPicker(list);
    defined(options[1], 'option 1').setAttribute('aria-selected', 'false');
    defined(options[2], 'option 2').setAttribute('aria-selected', 'true');
    await Promise.resolve();
    list.dispatchEvent(new MouseEvent('pointerdown', { button: 1 }));
    rs.advanceTimersByTime(120);
    expect(list.scrollTop).toBe(36);
    unbind();
  });

  test('a wheel across a vertical picker, or a Shift+wheel off macOS, leaves its own scroll to land', async () => {
    rs.useFakeTimers();
    const list = render();
    const options = queryAll(list, '[role="option"]', HTMLElement);
    layOut(list);
    list.scrollTo = (options?: ScrollToOptions | number) => {
      if (typeof options !== 'object') throw new Error('scrollTo(x, y) is not mocked');
      if (options.behavior !== 'smooth') {
        list.scrollTop = options.top ?? 0;
      }
    };
    const unbind = bindScrollPicker(list);
    defined(options[1], 'option 1').setAttribute('aria-selected', 'false');
    defined(options[2], 'option 2').setAttribute('aria-selected', 'true');
    await Promise.resolve();
    list.dispatchEvent(new WheelEvent('wheel', { deltaX: 40 }));
    list.dispatchEvent(new WheelEvent('wheel', { deltaY: 40, shiftKey: true }));
    rs.advanceTimersByTime(120);
    expect(list.scrollTop).toBe(72);
    unbind();
  });

  test('a scrollend while a wheel still turns it, as in Safari, settles once the wheel stops', () => {
    rs.useFakeTimers();
    const list = render();
    Object.defineProperty(list, 'onscrollend', { value: null });
    layOut(list);
    const selected: number[] = [];
    const unbind = bindScrollPicker(list, {
      onSelect: index => selected.push(index),
    });
    list.dispatchEvent(new WheelEvent('wheel', { deltaY: 40 }));
    list.scrollTop = 60;
    list.dispatchEvent(new Event('scroll'));
    list.dispatchEvent(new Event('scrollend'));
    expect(list.scrollTop).toBe(60);
    rs.advanceTimersByTime(120);
    expect(list.scrollTop).toBe(72);
    expect(selected.at(-1)).toBe(2);
    unbind();
  });

  test('a Page Down reports the option it moves to', () => {
    const list = render();
    const selected: number[] = [];
    const unbind = bindScrollPicker(list, {
      onSelect: index => selected.push(index),
    });
    list.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'PageDown',
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(selected).toEqual([2]);
    unbind();
  });
});
