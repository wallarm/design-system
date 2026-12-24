import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { byTestId, defined, ofType } from '../../tests/dom';
import { bindSegment, focusLast, type SegmentHandlers } from './segmentBinding';

afterEach(() => {
  document.body.replaceChildren();
});

/** Three segments `mm / dd / yyyy` with literals, each a contenteditable spin button. */
function fixture(placeholders: boolean[] = [false, false, false]) {
  const root = document.createElement('div');
  root.innerHTML =
    '<span data-testid="month" role="spinbutton" tabindex="0" contenteditable="true">11</span>' +
    '<span data-testid="lit1" aria-hidden="true">/</span>' +
    '<span data-testid="day" role="spinbutton" tabindex="0" contenteditable="true">02</span>' +
    '<span data-testid="lit2" aria-hidden="true">/</span>' +
    '<span data-testid="year" role="spinbutton" tabindex="0" contenteditable="true">2026</span>';
  document.body.append(root);
  const get = (id: string) => byTestId(id, HTMLElement, root);
  const segments: [HTMLElement, HTMLElement, HTMLElement] = [get('month'), get('day'), get('year')];
  placeholders.forEach((on, i) => {
    if (on) segments[i]?.setAttribute('data-placeholder', '');
  });
  return { root, get, segments };
}

function handlersFor(order: () => HTMLElement[]) {
  return {
    digit: rs.fn(),
    letter: rs.fn(),
    remove: rs.fn(),
    paste: rs.fn(),
    order,
  } satisfies SegmentHandlers;
}

const input = (
  el: HTMLElement,
  init: Omit<InputEventInit, 'dataTransfer'> & { dataTransfer?: Pick<DataTransfer, 'getData'> },
) => {
  const { dataTransfer, ...rest } = init;
  const event = new InputEvent('beforeinput', { bubbles: true, cancelable: true, ...rest });
  if (dataTransfer) Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
  el.dispatchEvent(event);
  return event;
};

describe('bindSegment', () => {
  it('prevents every beforeinput and routes it', () => {
    const { segments } = fixture();
    const day = segments[1];
    const handlers = handlersFor(() => segments);
    const release = bindSegment(day, () => 'day', handlers);

    expect(input(day, { inputType: 'insertText', data: '5' }).defaultPrevented).toBe(true);
    expect(handlers.digit).toHaveBeenCalledWith('day', '5', expect.any(Event));
    expect(input(day, { inputType: 'insertText', data: 'p' }).defaultPrevented).toBe(true);
    expect(handlers.letter).toHaveBeenCalledWith('day', 'p', expect.any(Event));
    for (const inputType of ['deleteContentBackward', 'deleteContentForward', 'deleteByCut']) {
      expect(input(day, { inputType }).defaultPrevented).toBe(true);
    }
    expect(handlers.remove).toHaveBeenCalledTimes(3);
    const dataTransfer = { getData: () => ' 2026-03-15 ' };
    expect(input(day, { inputType: 'insertFromPaste', dataTransfer }).defaultPrevented).toBe(true);
    expect(handlers.paste).toHaveBeenCalledWith('2026-03-15', expect.any(Event));
    expect(input(day, { inputType: 'insertLineBreak' }).defaultPrevented).toBe(true);
    expect(day.textContent).toBe('02');
    release();
    input(day, { inputType: 'insertText', data: '7' });
    expect(handlers.digit).toHaveBeenCalledTimes(1);
  });

  it('Backspace and Delete remove from the key alone, unless something prevented them', () => {
    const { segments } = fixture();
    const day = segments[1];
    const handlers = handlersFor(() => segments);
    bindSegment(day, () => 'day', handlers);
    const key = (key: string, prevent = false) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      if (prevent) event.preventDefault();
      day.dispatchEvent(event);
      return event;
    };
    expect(key('Backspace').defaultPrevented).toBe(true);
    expect(key('Delete').defaultPrevented).toBe(true);
    key('Backspace', true);
    expect(handlers.remove).toHaveBeenCalledTimes(2);
  });

  it('puts the text back after a composition', () => {
    const { segments } = fixture();
    const day = segments[1];
    const handlers = handlersFor(() => segments);
    bindSegment(day, () => 'day', handlers);
    day.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    // insertCompositionText is not cancelable.
    day.dispatchEvent(
      new InputEvent('beforeinput', {
        inputType: 'insertCompositionText',
        data: '5',
        bubbles: true,
        cancelable: false,
      }),
    );
    ofType(day.firstChild, Text, 'the text').data = '025';
    day.dispatchEvent(
      new InputEvent('input', { inputType: 'insertCompositionText', data: '5', bubbles: true }),
    );
    expect(day.textContent).toBe('02');
    expect(handlers.digit).not.toHaveBeenCalled();
  });

  it('collapses a selection made inside a segment', () => {
    const { segments } = fixture();
    const day = segments[1];
    bindSegment(
      day,
      () => 'day',
      handlersFor(() => segments),
    );
    const selection = defined(window.getSelection(), 'the selection');
    selection.selectAllChildren(day);
    expect(selection.isCollapsed).toBe(false);
    document.dispatchEvent(new Event('selectionchange'));
    expect(selection.isCollapsed).toBe(true);
  });

  it('collapses the selection on focus', () => {
    const { segments } = fixture();
    const day = segments[1];
    bindSegment(
      day,
      () => 'day',
      handlersFor(() => segments),
    );
    window.getSelection()?.selectAllChildren(day);
    day.focus();
    expect(window.getSelection()?.isCollapsed).toBe(true);
  });

  it('moves focus to the previous segment when the focused one unmounts, else the next', () => {
    const { segments } = fixture();
    const [month, day, year] = segments;
    const releaseDay = bindSegment(
      day,
      () => 'day',
      handlersFor(() => segments),
    );
    day.focus();
    releaseDay();
    expect(document.activeElement).toBe(month);

    const releaseMonth = bindSegment(
      month,
      () => 'month',
      handlersFor(() => segments),
    );
    month.focus();
    releaseMonth();
    expect(document.activeElement).toBe(day);

    const releaseYear = bindSegment(
      year,
      () => 'year',
      handlersFor(() => segments),
    );
    month.focus();
    releaseYear();
    expect(document.activeElement).toBe(month);
  });
});

describe('focusLast', () => {
  it('focuses the segment before a pressed literal', () => {
    const { root, get } = fixture();
    focusLast(root, get('lit2'));
    expect(document.activeElement).toBe(get('day'));
  });

  it('focuses the last segment on a press past the right edge', () => {
    const { root, get } = fixture();
    focusLast(root, root);
    expect(document.activeElement).toBe(get('year'));
  });

  it('goes back over empty segments, so an empty field starts at its first', () => {
    const { root, get } = fixture([true, true, true]);
    focusLast(root, root);
    expect(document.activeElement).toBe(get('month'));
    const partly = fixture([false, true, true]);
    focusLast(partly.root, partly.root);
    expect(document.activeElement).toBe(partly.get('day'));
  });
});
