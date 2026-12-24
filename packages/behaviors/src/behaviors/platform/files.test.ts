// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { describe, expect, it, rs } from '@rstest/core';

import {
  acceptsFile,
  dragStatus,
  formatFileSize,
  parseAccept,
  relativePath,
  validateFiles,
} from './files';

const file = (name: string, type = '', size = 10) => new File(['x'.repeat(size)], name, { type });
const names = (files: File[]) => files.map(f => f.name);

describe('accept', () => {
  it('parses a comma-separated string or a list, trimmed and lowercased', () => {
    expect(parseAccept(' image/*, .PDF ,,')).toEqual(['image/*', '.pdf']);
    expect(parseAccept(['Image/PNG', ' ', '.so,.dylib'])).toEqual(['image/png', '.so', '.dylib']);
    expect(parseAccept(undefined)).toEqual([]);
  });

  it('matches MIME types, wildcards and extensions', () => {
    const accept = 'image/*,application/pdf,.csv';
    expect(acceptsFile(file('a.png', 'image/png'), accept)).toBe(true);
    expect(acceptsFile(file('a.pdf', 'application/pdf'), accept)).toBe(true);
    expect(acceptsFile(file('a.txt', 'text/plain'), accept)).toBe(false);
    expect(acceptsFile(file('a.txt', 'text/plain'), [])).toBe(true);
    expect(acceptsFile(file('a.txt', 'text/plain'), undefined)).toBe(true);
  });

  it('extensions match the name, case-insensitive, whatever MIME type the platform reports', () => {
    // Windows reports CSV files as Excel files.
    expect(acceptsFile(file('data.CSV', 'application/vnd.ms-excel'), '.csv')).toBe(true);
    expect(acceptsFile(file('LIB.SO'), '.so')).toBe(true);
    expect(acceptsFile(file('a.txt'), '.so')).toBe(false);
  });

  it('guesses the MIME type from the extension when the platform reports none (Zag, not UI SDK)', () => {
    expect(acceptsFile(file('a.wasm'), 'application/wasm')).toBe(true);
    expect(acceptsFile(file('a.png'), 'image/*')).toBe(true);
    // UI SDK rejects a typeless HEIC against image/*; Zag guesses image/heic.
    expect(acceptsFile(file('photo.heic'), 'image/*')).toBe(true);
    expect(acceptsFile(file('a.txt'), 'image/*')).toBe(false);
    expect(acceptsFile(file('noextension'), 'image/*')).toBe(false);
  });

  it('accepts application/x-moz-file whatever the list (Zag)', () => {
    expect(acceptsFile(file('a.bin', 'application/x-moz-file'), '.so')).toBe(true);
  });

  it('follows Zag where UI SDK differs: no */* wildcard, MIME parameters not stripped', () => {
    expect(acceptsFile(file('a.txt', 'text/plain'), '*/*')).toBe(false);
    expect(acceptsFile(file('a.csv', 'Text/CSV; charset=utf-8'), 'text/csv')).toBe(false);
    expect(acceptsFile(file('a.csv', 'Text/CSV'), 'text/csv')).toBe(true);
  });
});

describe('validateFiles', () => {
  it('rejects with every reason, in order', () => {
    const { accepted, rejected } = validateFiles(
      [
        file('a.png', 'image/png', 5),
        file('b.txt', 'text/plain', 500),
        file('c.png', 'image/png', 1),
      ],
      [],
      { accept: 'image/*', maxSize: 100, minSize: 2, maxFiles: 5 },
    );
    expect(names(accepted)).toEqual(['a.png']);
    expect(rejected.map(r => [r.file.name, r.reasons])).toEqual([
      ['b.txt', ['file-type', 'file-too-large']],
      ['c.png', ['file-too-small']],
    ]);
  });

  it('too-many-files past maxFiles: the whole batch, counting the held files (Zag, not UI SDK)', () => {
    const held = [file('h.png')];
    const batch = ['a', 'b', 'c'].map(name => file(`${name}.png`));
    const { accepted, rejected } = validateFiles(batch, held, { maxFiles: 3 });
    expect(accepted).toEqual([]);
    expect(rejected.map(r => [r.file.name, r.reasons])).toEqual([
      ['a.png', ['too-many-files']],
      ['b.png', ['too-many-files']],
      ['c.png', ['too-many-files']],
    ]);
    expect(names(validateFiles(batch.slice(0, 2), held, { maxFiles: 3 }).accepted)).toEqual([
      'a.png',
      'b.png',
    ]);
  });

  it('files rejected for other reasons do not use up maxFiles', () => {
    const { accepted, rejected } = validateFiles(
      [file('a.txt', 'text/plain'), file('b.png', 'image/png'), file('c.png', 'image/png')],
      [],
      { accept: 'image/*', maxFiles: 2 },
    );
    expect(names(accepted)).toEqual(['b.png', 'c.png']);
    expect(rejected.map(r => r.reasons)).toEqual([['file-type']]);
  });

  it('single mode (maxFiles 1, the default): one file, which may replace the held one', () => {
    expect(names(validateFiles([file('b')], [file('a')], {}).accepted)).toEqual(['b']);
    const two = validateFiles([file('a'), file('b')], [], {});
    expect(two.accepted).toEqual([]);
    expect(two.rejected.map(r => r.reasons)).toEqual([['too-many-files'], ['too-many-files']]);
  });

  it('maxFiles of 0 rejects every file', () => {
    expect(validateFiles([file('a')], [], { maxFiles: 0 }).rejected[0]?.reasons).toEqual([
      'too-many-files',
    ]);
  });

  it('duplicates are file-exists: the same name, size and type as a held or an earlier file', () => {
    const held = [file('a.txt', 'text/plain', 3)];
    const { accepted, rejected } = validateFiles(
      [
        file('a.txt', 'text/plain', 3),
        file('a.txt', 'text/plain', 4),
        file('b.txt', 'text/plain'),
        file('b.txt', 'text/plain'),
      ],
      held,
      { maxFiles: 5 },
    );
    expect(accepted.map(f => [f.name, f.size])).toEqual([
      ['a.txt', 4],
      ['b.txt', 10],
    ]);
    expect(rejected.map(r => [r.file.name, r.reasons])).toEqual([
      ['a.txt', ['file-exists']],
      ['b.txt', ['file-exists']],
    ]);
    // Single mode too: re-picking the held file keeps it, rejected (Zag).
    expect(validateFiles([file('a.txt', 'text/plain', 3)], held, {}).rejected[0]?.reasons).toEqual([
      'file-exists',
    ]);
  });

  it('runs validate on every file and adds its reasons after the kernel ones (Zag, not UI SDK)', () => {
    const validate = rs.fn((f: File) => (f.name.startsWith('bad') ? ['Bad header'] : null));
    const { accepted, rejected } = validateFiles(
      [file('bad.so', '', 100), file('ok.so'), file('bad.txt')],
      [],
      { accept: '.so', maxSize: 50, validate, maxFiles: 5 },
    );
    expect(validate).toHaveBeenCalledTimes(3);
    expect(names(accepted)).toEqual(['ok.so']);
    expect(rejected.map(r => r.reasons)).toEqual([
      ['file-too-large', 'Bad header'],
      ['file-type', 'Bad header'],
    ]);
  });

  it('a validate that knows the accepted files refuses a duplicate', () => {
    // A duplicate by name alone: the kernel's own check also compares the size and type.
    const { accepted, rejected } = validateFiles(
      [file('a.txt', '', 1), file('a.txt', '', 2), file('b.txt')],
      [],
      {
        maxFiles: 5,
        validate: (candidate, { accepted: before }) =>
          before.some(other => other.name === candidate.name) ? ['duplicate'] : null,
      },
    );
    expect(names(accepted)).toEqual(['a.txt', 'b.txt']);
    expect(rejected.map(({ reasons }) => reasons)).toEqual([['duplicate']]);
  });
});

describe('drag status', () => {
  it('rejects a type accept rules out, or too many items', () => {
    expect(dragStatus(['image/png'], { accept: 'image/*' })).toBe('accept');
    expect(dragStatus(['image/png', 'application/pdf'], { accept: 'image/*', maxFiles: 3 })).toBe(
      'reject',
    );
    // Ours: one file unless `maxFiles` says more, as `validateFiles`.
    expect(dragStatus(['image/png', 'image/png'], {})).toBe('reject');
    expect(dragStatus(['image/png'], { maxFiles: 0 })).toBe('reject');
    expect(dragStatus(['', ''], { accept: '.pdf', maxFiles: 3 })).toBe('accept');
  });

  it('extensions match the types they usually arrive with, and anything else is undecided', () => {
    expect(dragStatus(['application/pdf'], { accept: 'image/*' })).toBe('reject');
    expect(dragStatus([''], { accept: 'image/*' })).toBe('accept');
    expect(dragStatus(['application/pdf'], { accept: 'image/*,.pdf' })).toBe('accept');
    expect(dragStatus(['text/plain'], { accept: 'image/*,.pdf' })).toBe('reject');
    expect(dragStatus(['application/vnd.ms-excel'], { accept: '.csv' })).toBe('accept');
    expect(dragStatus(['application/x-sketch'], { accept: '.sketch' })).toBe('accept');
    // Firefox names no type while files are dragged.
    expect(dragStatus(['application/x-moz-file'], { accept: 'image/*' })).toBe('accept');
  });
});

it("relativePath is a directory picker's path, else the name", () => {
  const picked = file('a.jpg');
  expect(relativePath(picked)).toBe('a.jpg');
  Object.defineProperty(picked, 'webkitRelativePath', { value: 'photos/2026/a.jpg' });
  expect(relativePath(picked)).toBe('photos/2026/a.jpg');
});

it('formats file sizes in the locale', () => {
  expect(formatFileSize(512, 'en-US')).toBe('512 bytes');
  expect(formatFileSize(1, 'en-US')).toBe('1 byte');
  expect(formatFileSize(1536, 'en-US')).toBe('1.5 kB');
  expect(formatFileSize(25_000_000, 'en-US')).toBe('25 MB');
  expect(formatFileSize(1536, 'de-DE')).toBe('1,5 kB');
});

it('a size that rounds up to 1000 of a unit reads as the next unit', () => {
  expect(formatFileSize(999_999, 'en-US')).toBe('1 MB');
  expect(formatFileSize(999_600_000, 'en-US')).toBe('1 GB');
  expect(formatFileSize(999_400, 'en-US')).toBe('999 kB');
});
