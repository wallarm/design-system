// Ported from components/FileUpload/useFilePreviewUrl.test.ts: the lab exports the DS hook.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { renderHook } from '@testing-library/react';

import { useFilePreviewUrl } from '.';
import { makeFile } from './FileUpload.test.helpers';

describe('useFilePreviewUrl', () => {
  let n = 0;
  const create = rs.fn(() => `blob:preview-${++n}`);
  const revoke = rs.fn();

  beforeEach(() => {
    n = 0;
    create.mockClear();
    revoke.mockClear();
    // jsdom has no object URLs.
    URL.createObjectURL = create;
    URL.revokeObjectURL = revoke;
  });

  afterEach(() => {
    rs.restoreAllMocks();
  });

  it('returns undefined without a file', () => {
    const { result } = renderHook(() => useFilePreviewUrl(undefined));
    expect(result.current).toBeUndefined();
    expect(create).not.toHaveBeenCalled();
  });

  it('creates a URL, revokes it on change and on unmount', () => {
    const a = makeFile('a.png', 3, 'image/png');
    const b = makeFile('b.png', 3, 'image/png');
    const initialProps: { file: File | undefined } = { file: a };
    const { result, rerender, unmount } = renderHook(({ file }) => useFilePreviewUrl(file), {
      initialProps,
    });
    expect(result.current).toBe('blob:preview-1');

    rerender({ file: b });
    expect(revoke).toHaveBeenCalledWith('blob:preview-1');
    expect(result.current).toBe('blob:preview-2');

    rerender({ file: undefined });
    expect(revoke).toHaveBeenCalledWith('blob:preview-2');
    expect(result.current).toBeUndefined();

    rerender({ file: a });
    unmount();
    expect(revoke).toHaveBeenCalledWith('blob:preview-3');
  });
});
