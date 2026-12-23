// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { type ComponentProps, StrictMode } from 'react';
import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { imageStatus } from '../../../primitives/avatar/avatarPrimitive';
import { byTestId } from '../../../tests/dom';
import { Fallback, Image, Root } from './Avatar';

type FixtureProps = ComponentProps<typeof Root> & { src?: string; withImage?: boolean };

function Fixture({ src, withImage = true, ...props }: FixtureProps) {
  return (
    <Root {...props}>
      {withImage && <Image data-testid='img' src={src} alt='' />}
      <Fallback data-testid='fb'>AB</Fallback>
    </Root>
  );
}

const img = () => byTestId('img', HTMLImageElement);
const fb = () => screen.getByTestId('fb');
// Lets the MutationObserver and the unbind microtask run, and React commit what they set.
const flush = () => act(() => Promise.resolve());
const statuses = (spy: ReturnType<typeof rs.fn>) => spy.mock.calls.map(call => call[0]);
const details = (spy: ReturnType<typeof rs.fn>) => spy.mock.calls[0]?.[1];

// jsdom never loads an image: stub its getters (restored after each test).
let restore: (() => void)[] = [];
type ImageTarget = HTMLImageElement | typeof HTMLImageElement.prototype;
function stub(
  target: ImageTarget,
  values: Partial<Record<'complete' | 'naturalWidth' | 'naturalHeight', unknown>>,
) {
  for (const [key, value] of Object.entries(values)) {
    const own = Object.getOwnPropertyDescriptor(target, key);
    Object.defineProperty(target, key, { configurable: true, get: () => value });
    restore.push(() => {
      if (own) Object.defineProperty(target, key, own);
      else Reflect.deleteProperty(target, key);
    });
  }
}
/** A decoded image: complete, with a natural size. */
const stubDecoded = (target: ImageTarget) =>
  stub(target, { complete: true, naturalWidth: 64, naturalHeight: 64 });
afterEach(() => {
  for (const undo of restore.reverse()) undo();
  restore = [];
});

describe('avatar primitive (UI SDK cases)', () => {
  it("reads an image's status without waiting for an event (with Zag's height check)", () => {
    const image = (complete: boolean, w: number, h: number) => ({
      complete,
      naturalWidth: w,
      naturalHeight: h,
    });
    expect(imageStatus(image(true, 64, 64), true)).toBe('loaded');
    expect(imageStatus(image(true, 0, 0), true)).toBe('error');
    expect(imageStatus(image(true, 64, 0), true)).toBe('error');
    expect(imageStatus(image(false, 0, 0), true)).toBe('loading');
    expect(imageStatus(image(true, 0, 0), false)).toBe('error');
  });

  it('shows the fallback and a hidden image until the image loads', () => {
    render(<Fixture src='a.png' />);
    expect(img()).toHaveAttribute('hidden');
    expect(img()).toHaveAttribute('data-state', 'hidden');
    expect(img()).not.toHaveAttribute('aria-hidden');
    expect(img()).not.toHaveAttribute('style');
    expect(fb()).not.toHaveAttribute('hidden');
    expect(fb()).toHaveAttribute('data-state', 'visible');
    expect(img()).toHaveAttribute('data-slot', 'avatar-image');
    expect(fb()).toHaveAttribute('data-slot', 'avatar-fallback');
  });

  it('keeps the fallback mounted after a load (no delay, no presence)', () => {
    render(<Fixture src='a.png' />);
    fireEvent.load(img());
    expect(img()).not.toHaveAttribute('hidden');
    expect(img()).toHaveAttribute('data-state', 'visible');
    expect(fb()).toHaveAttribute('hidden');
    expect(fb()).toHaveAttribute('data-state', 'hidden');
  });

  it('renders the root as a span holding both parts; dataSlot replaces its data-slot', () => {
    const onStatusChange = rs.fn();
    const { rerender } = render(
      <Fixture data-testid='a' role='img' aria-label='Ada' src='a.png' />,
    );
    const root = screen.getByTestId('a');
    expect(root.tagName).toBe('SPAN');
    expect(root).toHaveAttribute('data-slot', 'avatar');
    expect(root).toHaveAttribute('role', 'img');
    expect(root).toContainElement(img());
    expect(root).toContainElement(fb());
    rerender(
      <Fixture data-testid='a' dataSlot='mine' src='a.png' onStatusChange={onStatusChange} />,
    );
    expect(screen.getByTestId('a')).toHaveAttribute('data-slot', 'mine');
    expect(img()).toHaveAttribute('data-testid', 'img');
    fireEvent.load(img());
    expect(statuses(onStatusChange)).toEqual(['loaded']);
    expect(fb()).toHaveAttribute('hidden');
  });
});

describe('avatar primitive (Zag status rules)', () => {
  it('1. no src: error at mount, with one callback', () => {
    const onStatusChange = rs.fn();
    render(<Fixture onStatusChange={onStatusChange} />);
    expect(statuses(onStatusChange)).toEqual(['error']);
    expect(details(onStatusChange)).toMatchObject({ reason: 'image-error' });
    expect(img()).toHaveAttribute('hidden');
    expect(fb()).not.toHaveAttribute('hidden');
  });

  it('2. src removed after a load, with no event: error and a callback', async () => {
    const onStatusChange = rs.fn();
    const { rerender } = render(<Fixture src='a.png' onStatusChange={onStatusChange} />);
    fireEvent.load(img());
    expect(statuses(onStatusChange)).toEqual(['loaded']);
    rerender(<Fixture onStatusChange={onStatusChange} />);
    await flush();
    expect(statuses(onStatusChange)).toEqual(['loaded', 'error']);
    expect(fb()).not.toHaveAttribute('hidden');
    expect(img()).toHaveAttribute('hidden');
  });

  it('2b. src swapped to an already decoded image: loaded at once, no fallback frame', async () => {
    const onStatusChange = rs.fn();
    const { rerender } = render(<Fixture src='a.png' onStatusChange={onStatusChange} />);
    fireEvent.error(img());
    expect(fb()).not.toHaveAttribute('hidden');
    stubDecoded(img());
    rerender(<Fixture src='b.png' onStatusChange={onStatusChange} />);
    await flush();
    expect(fb()).toHaveAttribute('hidden');
    expect(img()).not.toHaveAttribute('hidden');
    expect(statuses(onStatusChange)).toEqual(['error', 'loaded']);
  });

  it('3. src change: back to loading with the fallback, no callback until the new image settles', async () => {
    const onStatusChange = rs.fn();
    const { rerender } = render(<Fixture src='a.png' onStatusChange={onStatusChange} />);
    fireEvent.load(img());
    rerender(<Fixture src='b.png' onStatusChange={onStatusChange} />);
    await flush();
    expect(fb()).not.toHaveAttribute('hidden');
    expect(img()).toHaveAttribute('data-state', 'hidden');
    expect(statuses(onStatusChange)).toEqual(['loaded']);
    fireEvent.load(img());
    expect(statuses(onStatusChange)).toEqual(['loaded', 'loaded']);
    expect(fb()).toHaveAttribute('hidden');
  });

  it('srcset counts as a source; sizes does not restart loading', async () => {
    // jsdom calls an image with no `src` complete; a browser waits for the srcset candidate.
    stub(HTMLImageElement.prototype, { complete: false });
    const onStatusChange = rs.fn();
    const { rerender } = render(
      <Root onStatusChange={onStatusChange}>
        <Image data-testid='img' srcSet='a.png 1x' sizes='10px' alt='' />
      </Root>,
    );
    expect(onStatusChange).not.toHaveBeenCalled();
    fireEvent.load(img());
    rerender(
      <Root onStatusChange={onStatusChange}>
        <Image data-testid='img' srcSet='a.png 1x' sizes='20px' alt='' />
      </Root>,
    );
    await flush();
    expect(img()).toHaveAttribute('data-state', 'visible');
  });

  it('4. a repeated error: one callback', () => {
    const onStatusChange = rs.fn();
    render(<Fixture src='a.png' onStatusChange={onStatusChange} />);
    fireEvent.error(img());
    fireEvent.error(img());
    expect(statuses(onStatusChange)).toEqual(['error']);
    expect(details(onStatusChange)).toMatchObject({ reason: 'image-error' });
    expect(details(onStatusChange).event).toBeInstanceOf(Event);
  });

  it('5. image unmounted: fallback visible, no callback', async () => {
    const onStatusChange = rs.fn();
    const { rerender } = render(<Fixture src='a.png' onStatusChange={onStatusChange} />);
    fireEvent.load(img());
    expect(fb()).toHaveAttribute('hidden');
    rerender(<Fixture src='a.png' withImage={false} onStatusChange={onStatusChange} />);
    await flush();
    expect(fb()).not.toHaveAttribute('hidden');
    expect(fb()).toHaveAttribute('data-state', 'visible');
    expect(statuses(onStatusChange)).toEqual(['loaded']);
  });

  it('6. an image decoded at bind: loaded by the end of render, one callback', () => {
    stubDecoded(HTMLImageElement.prototype);
    const onStatusChange = rs.fn();
    render(<Fixture src='a.png' onStatusChange={onStatusChange} />);
    expect(img()).not.toHaveAttribute('hidden');
    expect(fb()).toHaveAttribute('hidden');
    expect(statuses(onStatusChange)).toEqual(['loaded']);
    expect(details(onStatusChange)).toMatchObject({ reason: 'image-load' });
  });

  it('6b. an image that decodes in the microtask after bind: loaded before a paint, one callback', async () => {
    // A browser completes an available (data: or cached) image in a microtask after `src` is set
    // ("update the image data"), so the bind-time check sees it incomplete; Zag checks a microtask
    // later. Probe check 4 caught the one-frame fallback this left.
    let decoded = false;
    for (const [key, value] of [
      ['complete', true],
      ['naturalWidth', 64],
      ['naturalHeight', 64],
    ] as const) {
      const own = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, key);
      Object.defineProperty(HTMLImageElement.prototype, key, {
        configurable: true,
        get: () => (decoded ? value : key === 'complete' ? false : 0),
      });
      restore.push(() => {
        if (own) Object.defineProperty(HTMLImageElement.prototype, key, own);
      });
    }
    const onStatusChange = rs.fn();
    render(<Fixture src='a.png' onStatusChange={onStatusChange} />);
    expect(fb()).not.toHaveAttribute('hidden');
    decoded = true;
    await flush();
    expect(fb()).toHaveAttribute('hidden');
    expect(img()).not.toHaveAttribute('hidden');
    expect(statuses(onStatusChange)).toEqual(['loaded']);
    // Its load event afterwards is a repeat: no second callback.
    fireEvent.load(img());
    expect(statuses(onStatusChange)).toEqual(['loaded']);
  });
});

describe('avatar primitive under StrictMode (Review Focus 2)', () => {
  it('1. no src: one error callback', async () => {
    const onStatusChange = rs.fn();
    render(
      <StrictMode>
        <Fixture onStatusChange={onStatusChange} />
      </StrictMode>,
    );
    await flush();
    expect(statuses(onStatusChange)).toEqual(['error']);
    expect(fb()).not.toHaveAttribute('hidden');
  });

  it('6. decoded at bind: one loaded callback, and it stays loaded', async () => {
    stubDecoded(HTMLImageElement.prototype);
    const onStatusChange = rs.fn();
    render(
      <StrictMode>
        <Fixture src='a.png' onStatusChange={onStatusChange} />
      </StrictMode>,
    );
    expect(img()).not.toHaveAttribute('hidden');
    expect(fb()).toHaveAttribute('hidden');
    await flush();
    expect(statuses(onStatusChange)).toEqual(['loaded']);
    expect(fb()).toHaveAttribute('hidden');
  });
});
