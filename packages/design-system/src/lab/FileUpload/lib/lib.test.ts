// Ported from components/FileUpload/lib/lib.test.ts: the accept and checkFile cases (R74), with
// checkFile on the lab copy. formatFileSize and formatRejection are the DS's, imported, not copied.
import { describe, expect, it } from '@rstest/core';
import { toAcceptList, toAcceptString } from '../../../components/FileUpload/lib/accept';
import { checkFile } from './checkFile';

describe('accept helpers', () => {
  it('splits comma strings and trims', () => {
    expect(toAcceptList('.so, .dylib')).toEqual(['.so', '.dylib']);
  });
  it('flattens arrays of comma strings and drops empties', () => {
    expect(toAcceptList(['.lua', 'image/png,image/jpeg', ''])).toEqual([
      '.lua',
      'image/png',
      'image/jpeg',
    ]);
  });
  it('returns [] / undefined for no accept', () => {
    expect(toAcceptList(undefined)).toEqual([]);
    expect(toAcceptString(undefined)).toBeUndefined();
    expect(toAcceptString([])).toBeUndefined();
  });
  it('joins into an Ark/native accept string', () => {
    expect(toAcceptString(['.so', '.dylib'])).toBe('.so,.dylib');
  });
});

describe('checkFile', () => {
  const file = (name: string, size = 20, type = '') => new File(['x'.repeat(size)], name, { type });

  it('accepts by extension, case-insensitive', () => {
    expect(checkFile(file('LIB.SO'), { acceptList: ['.so'] })).toEqual([]);
  });
  it('accepts exact and wildcard MIME types', () => {
    expect(checkFile(file('a.png', 20, 'image/png'), { acceptList: ['image/png'] })).toEqual([]);
    expect(checkFile(file('a.webp', 20, 'image/webp'), { acceptList: ['image/*'] })).toEqual([]);
  });
  it('guesses the MIME type from the extension when the OS reports none (like Ark)', () => {
    expect(checkFile(file('a.wasm'), { acceptList: ['application/wasm'] })).toEqual([]);
    expect(checkFile(file('a.png'), { acceptList: ['image/*'] })).toEqual([]);
    expect(checkFile(file('a.txt'), { acceptList: ['image/*'] })).toEqual(['FILE_INVALID_TYPE']);
  });
  it('accepts application/x-moz-file like Ark', () => {
    expect(checkFile(file('a.bin', 20, 'application/x-moz-file'), { acceptList: ['.so'] })).toEqual(
      [],
    );
  });
  it('rejects the wrong type', () => {
    expect(checkFile(file('a.txt'), { acceptList: ['.so'] })).toEqual(['FILE_INVALID_TYPE']);
  });
  it('accepts everything when acceptList is empty', () => {
    expect(checkFile(file('a.anything'), { acceptList: [] })).toEqual([]);
  });
  it('reports size limits and custom errors together', () => {
    expect(
      checkFile(file('a.so', 100), {
        acceptList: ['.so'],
        maxFileSize: 50,
        validate: () => ['Bad header'],
      }),
    ).toEqual(['FILE_TOO_LARGE', 'Bad header']);
    expect(checkFile(file('a.so', 1), { acceptList: [], minFileSize: 5 })).toEqual([
      'FILE_TOO_SMALL',
    ]);
  });
});
