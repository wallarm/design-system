// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The agent actions c0159a7b lists that the DS twins' primitives lacked: a file input's
// `setValue`, `addFiles` and `clear`, a command's `setValue`, a cropper's `setCrop` and a
// toast region's `pause`. From `packages/core/test/{agent-file-input,image-cropper}.test.ts` and
// `agent.test.ts`. Ours: React parts stand in for `bind`, and the image's load for `loaded`.
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createToastStore, type ToastStore } from '../primitives/toast/toaster';
import * as Command from '../react/parts/command/Command';
import * as FileInput from '../react/parts/fileInput/FileInput';
import {
  ImageCropperFrame,
  ImageCropperImage,
  ImageCropperRoot,
  ImageCropperViewport,
} from '../react/parts/imageCropper/ImageCropper';
import { ToastRegion, ToastRoot, ToastTitle } from '../react/parts/toast/ToastRegion';
import { createAgent } from './index';
import { offPage } from './registry';

afterEach(() => {
  cleanup();
  offPage.clear();
});

const settle = () => act(async () => undefined);
const entryOf = (agent: ReturnType<typeof createAgent>) => {
  const [entry = { ref: '', actions: [] as string[] }] = agent
    .snapshot()
    .filter(component => !component.offPage);
  return entry;
};

describe('file input', () => {
  const a = new File(['a'], 'a.pdf');
  const b = new File(['b'], 'b.pdf');
  const attachments = (onValueChange: (files: File[]) => void) =>
    render(
      <FileInput.Root
        defaultValue={[a, b]}
        maxFiles={2}
        aria-label='Attachments'
        onValueChange={onValueChange}
      >
        <FileInput.Trigger>Browse Files</FileInput.Trigger>
        <FileInput.HiddenInput />
      </FileInput.Root>,
    );

  it("a step's text isn't a file, so setValue and addFiles refuse it", async () => {
    const onValueChange = rs.fn();
    attachments(onValueChange);
    await settle();
    const agent = createAgent();
    const entry = entryOf(agent);
    expect(entry.actions).toEqual(['setValue', 'addFiles', 'clear', 'remove']);
    for (const action of ['setValue', 'addFiles']) {
      const result = await agent.act({
        steps: [{ ref: entry.ref, action, args: ['report.pdf'] }],
      });
      expect(result).toMatchObject({ ok: false });
      expect(result.error?.message).toContain('takes files');
    }
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // Ours: UI SDK's `clear` (`setValue([])`).
  it('an agent clears the files', async () => {
    const onValueChange = rs.fn();
    attachments(onValueChange);
    await settle();
    const agent = createAgent();
    const entry = entryOf(agent);
    const cleared = await agent.act({ steps: [{ ref: entry.ref, action: 'clear', args: [] }] });
    expect(cleared.ok, cleared.error?.message).toBe(true);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toEqual([]);
  });
});

describe('command', () => {
  // Ours: `setValue` is the highlight, as UI SDK's `command-api.ts`.
  it('an agent highlights an item by its value', async () => {
    const onValueChange = rs.fn();
    render(
      <Command.Root onValueChange={onValueChange}>
        <Command.Input aria-label='Search commands' />
        <Command.List>
          <Command.Item value='calendar'>Calendar</Command.Item>
          <Command.Item value='profile'>Profile</Command.Item>
        </Command.List>
      </Command.Root>,
    );
    await settle();
    const agent = createAgent();
    const entry = entryOf(agent);
    expect(entry.actions).toContain('setValue');
    const outcome = await agent.act({
      steps: [{ ref: entry.ref, action: 'setValue', args: ['profile'] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBe('profile');
  });
});

describe('image cropper', () => {
  // The frame's measure, which jsdom has no layout for.
  afterEach(() => {
    rs.restoreAllMocks();
  });
  const cropper = async (
    onCropChange = rs.fn(),
    zoom?: { zoom: number; onZoomChange: (zoom: number, details: { cancel(): void }) => void },
  ) => {
    rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ width: 100, height: 100 }),
    );
    render(
      <ImageCropperRoot
        aria-label='Avatar'
        data-testid='cropper'
        onCropChange={onCropChange}
        {...zoom}
      >
        <ImageCropperFrame>
          <ImageCropperViewport>
            <ImageCropperImage src='/photo.png' alt='' />
          </ImageCropperViewport>
        </ImageCropperFrame>
      </ImageCropperRoot>,
    );
    const image = screen.getByTestId('cropper--image');
    Object.defineProperties(image, {
      complete: { configurable: true, value: true },
      naturalWidth: { configurable: true, value: 800 },
      naturalHeight: { configurable: true, value: 600 },
    });
    fireEvent.load(image);
    await settle();
    return onCropChange;
  };

  // Ours: frame mode, so the width sets the zoom and the aspect the height (1 here: 600 at zoom 1).
  it('setCrop keeps the crop inside the image, at the ratio and the zoom limits', async () => {
    const onCropChange = await cropper();
    const agent = createAgent();
    const step = (crop: object) =>
      agent.act({ steps: [{ ref: 'Avatar', action: 'setCrop', args: [crop] }] });
    const moved = await step({ x: 700, y: -50, width: 300, height: 20 });
    expect(moved.ok, moved.error?.message).toBe(true);
    expect(onCropChange.mock.calls.at(-1)?.[0]).toEqual({ x: 500, y: 0, width: 300, height: 300 });
    await step({ x: 0, y: 0, width: 50, height: 50 });
    // The zoom stops at 5: 600 / 5.
    expect(onCropChange.mock.calls.at(-1)?.[0]).toEqual({ x: 0, y: 0, width: 120, height: 120 });
    await step({ x: 100, y: 100, width: 120, height: 120 });
    expect(onCropChange.mock.calls.at(-1)?.[0]).toEqual({
      x: 100,
      y: 100,
      width: 120,
      height: 120,
    });
  });

  // UI SDK c0159a7b: "setCrop of the crop it has changes nothing", here at a zoom (1.9) whose
  // width doesn't divide back to it exactly.
  it('setCrop of the crop it has changes nothing', async () => {
    const onCropChange = await cropper();
    const agent = createAgent();
    await agent.act({ steps: [{ ref: 'Avatar', action: 'setZoom', args: [1.9] }] });
    const crop = onCropChange.mock.calls.at(-1)?.[0];
    onCropChange.mockClear();
    const same = await agent.act({ steps: [{ ref: 'Avatar', action: 'setCrop', args: [crop] }] });
    expect(same.ok, same.error?.message).toBe(true);
    expect(onCropChange).not.toHaveBeenCalled();
  });

  // Ours: a controlled zoom the owner keeps (it never commits the new one) or cancels is a
  // refusal, so the step fails rather than reporting a zoom that never landed.
  it.each([
    ['keeps the zoom', () => undefined],
    ['cancels', (_: number, details: { cancel(): void }) => details.cancel()],
  ])('setZoom and setCrop fail when the owner of a controlled zoom %s', async (_, owner) => {
    const onCropChange = await cropper(rs.fn(), { zoom: 1, onZoomChange: owner });
    onCropChange.mockClear();
    const agent = createAgent();
    const zoomed = await agent.act({ steps: [{ ref: 'Avatar', action: 'setZoom', args: [2] }] });
    expect(zoomed).toMatchObject({ ok: false });
    const cropped = await agent.act({
      steps: [
        { ref: 'Avatar', action: 'setCrop', args: [{ x: 0, y: 0, width: 300, height: 300 }] },
      ],
    });
    expect(cropped).toMatchObject({ ok: false });
    expect(onCropChange).not.toHaveBeenCalled();
  });

  it.each([
    { x: 10, y: 10 },
    {},
    '10,10,100,100',
    5,
    { x: 10, y: 10, width: Number.NaN, height: 100 },
  ])('setCrop fails for %j and keeps the crop', async value => {
    const onCropChange = await cropper();
    onCropChange.mockClear();
    const result = await createAgent().act({
      steps: [{ ref: 'Avatar', action: 'setCrop', args: [value] }],
    });
    expect(result).toMatchObject({ ok: false });
    expect(onCropChange).not.toHaveBeenCalled();
  });
});

describe('toast region', () => {
  // Ours: our toasts have no action slot here, so the region lists `pause` and the toast `press`.
  it('an agent pauses the timers while it reads', async () => {
    const store = createToastStore<{ title: string }>();
    render(
      <ToastRegion store={store as ToastStore}>
        <ToastRoot value='saved'>
          <ToastTitle>Saved</ToastTitle>
        </ToastRoot>
      </ToastRegion>,
    );
    act(() => {
      store.create({ id: 'saved', duration: 5000, content: { title: 'Saved' } });
    });
    await settle();
    const agent = createAgent();
    const region = agent.snapshot().find(found => found.actions?.includes('pause'));
    expect(region).toBeDefined();
    const outcome = await agent.act({
      steps: [{ ref: region?.ref ?? '', action: 'pause', args: [] }],
    });
    expect(outcome.ok, outcome.error?.message).toBe(true);
    expect(screen.getByRole('region').querySelector('[data-paused]')).not.toBeNull();
  });
});
