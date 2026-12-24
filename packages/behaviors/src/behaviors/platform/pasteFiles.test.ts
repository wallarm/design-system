// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A paste into a text field is the text's when it carries text and HTML beside
// a picture, like spreadsheet cells, and the file's when it's a copied image.
import { afterEach, expect, test } from '@rstest/core';

import { defined } from '../../tests/dom';
import { pastesText } from './files';

afterEach(() => {
  document.body.replaceChildren();
});

// jsdom has no clipboard events: a paste's data with what `pastesText` reads, `getData`, real
// and the rest empty.
class FakeItems implements DataTransferItemList {
  readonly length = 0;
  [index: number]: DataTransferItem;
  add() {
    return null;
  }
  clear = () => undefined;
  remove = () => undefined;
  [Symbol.iterator]() {
    const none: DataTransferItem[] = [];
    return none[Symbol.iterator]();
  }
}

class FakeData implements DataTransfer {
  dropEffect: DataTransfer['dropEffect'] = 'none';
  effectAllowed: DataTransfer['effectAllowed'] = 'all';
  readonly files = defined(
    Object.assign(document.createElement('input'), { type: 'file' }).files,
    'an empty file list',
  );
  readonly items = new FakeItems();
  constructor(private readonly data: Record<string, string>) {}
  get types() {
    return Object.keys(this.data);
  }
  clearData = () => undefined;
  getData(type: string) {
    return this.data[type] ?? '';
  }
  setData = () => undefined;
  setDragImage = () => undefined;
}

class FakePaste extends Event implements ClipboardEvent {
  constructor(readonly clipboardData: DataTransfer) {
    super('paste', { bubbles: true, cancelable: true });
  }
}

function paste(text: string, html: string) {
  const target = document.body.appendChild(document.createElement('textarea'));
  const event = new FakePaste(new FakeData({ 'text/plain': text, 'text/html': html }));
  // Dispatched, so its `target` is the field.
  target.dispatchEvent(event);
  return pastesText(event);
}

test('cells copied from a spreadsheet paste as text', () => {
  expect(
    paste('Apples\t3', "<meta charset='utf-8'><table><tr><td>Apples</td><td>3</td></tr></table>"),
  ).toBe(true);
});

test('an image Firefox copied, with its URL as text, pastes as the image', () => {
  expect(
    paste(
      'https://example.com/photo.png',
      '<meta http-equiv="content-type" content="text/html; charset=utf-8"><img src="https://example.com/photo.png" alt="">',
    ),
  ).toBe(false);
});

test("an image copied inside a browser's comments and wrappers pastes as the image", () => {
  expect(
    paste(
      'https://example.com/photo.png',
      '<html><body>\n<!--StartFragment--><img src="https://example.com/photo.png"><!--EndFragment-->\n</body></html>',
    ),
  ).toBe(false);
});

test('a link copied with its picture pastes as text', () => {
  expect(
    paste(
      'https://example.com/photo.png',
      '<a href="https://example.com/photo.png"><img src="https://example.com/photo.png"></a>',
    ),
  ).toBe(true);
});

test('an image with no text, or text with no HTML, pastes as the file', () => {
  expect(paste('', '<img src="a.png">')).toBe(false);
  expect(paste('shot.png', '')).toBe(false);
});
