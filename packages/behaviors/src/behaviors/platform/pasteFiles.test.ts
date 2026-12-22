// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// A paste into a text field is the text's when it carries text and HTML beside
// a picture, like spreadsheet cells, and the file's when it's a copied image.
import { afterEach, expect, test } from '@rstest/core';
import { pastesText } from './files';

afterEach(() => {
  document.body.replaceChildren();
});

function paste(text: string, html: string) {
  const target = document.body.appendChild(document.createElement('textarea'));
  const types: Record<string, string> = {
    'text/plain': text,
    'text/html': html,
  };
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'target', { value: target });
  Object.defineProperty(event, 'clipboardData', {
    value: { files: [], getData: (type: string) => types[type] ?? '' },
  });
  return pastesText(event as ClipboardEvent);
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
