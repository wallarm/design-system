import type { ReactNode } from 'react';

import { describe, expect, it } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  type ComponentSpec,
  checkComponent,
  checkPattern,
  click,
  fixture,
  formatReport,
  keys,
  type PartCheckProps,
  settle,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import {
  Lightbox,
  LightboxCaption,
  LightboxClose,
  LightboxControls,
  LightboxCounter,
  LightboxImage,
  type LightboxItem,
  LightboxNext,
  LightboxPrevious,
  type LightboxProps,
  LightboxThumbnail,
  LightboxViewer,
  lightbox,
} from './index';

const ITEMS: LightboxItem[] = [
  { id: 'a', src: 'a.png', alt: 'Alpha', caption: 'First' },
  { id: 'b', src: 'b.png', alt: 'Beta' },
  { id: 'c', src: 'c.png', alt: 'Gamma', caption: 'Third' },
];

type Calls = [string | null, string, string][];

const Gallery = (props: Partial<LightboxProps> & { viewer?: ReactNode }) => {
  const { viewer, ...rest } = props;
  return (
    <Lightbox aria-label='Gallery' data-testid='lightbox' {...rest}>
      {ITEMS.map(item => (
        <LightboxThumbnail
          key={item.id}
          value={item.id}
          src={item.src}
          alt={item.alt}
          caption={item.caption}
        />
      ))}
      {viewer ?? (
        <LightboxViewer>
          <LightboxClose />
          <LightboxImage />
          <LightboxCaption />
          <LightboxControls>
            <LightboxPrevious />
            <LightboxCounter />
            <LightboxNext />
          </LightboxControls>
        </LightboxViewer>
      )}
    </Lightbox>
  );
};

const record =
  (calls: Calls): LightboxProps['onValueChange'] =>
  (value, details) => {
    calls.push([value, details.reason, details.source]);
  };

const tick = () => act(() => settle());
const byId = (id: string) => screen.getByTestId(id);

describe('Lightbox', () => {
  it('takes its images from the thumbnails, in their order, as they change', async () => {
    const Two = ({ items }: { items: LightboxItem[] }) => (
      <Lightbox aria-label='Gallery' defaultValue='b' data-testid='lightbox'>
        {items.map(item => (
          <LightboxThumbnail key={item.id} value={item.id} src={item.src} alt={item.alt} />
        ))}
        <LightboxViewer>
          <LightboxImage />
          <LightboxCounter />
        </LightboxViewer>
      </Lightbox>
    );
    const view = render(<Two items={ITEMS.slice(0, 2)} />);
    await tick();
    expect(byId('lightbox--counter').textContent).toBe('2 of 2');
    view.rerender(<Two items={[defined(ITEMS[2]), ...ITEMS.slice(0, 2)]} />);
    await tick();
    expect(byId('lightbox--counter').textContent).toBe('3 of 3');
    view.rerender(<Two items={[{ id: 'b', src: 'b2.png', alt: 'Beta 2' }]} />);
    await tick();
    expect(byId('lightbox--counter').textContent).toBe('1 of 1');
    expect(byId('lightbox--image').getAttribute('src')).toBe('b2.png');
  });

  it('opens on a thumbnail with its image, caption and counter', async () => {
    const calls: Calls = [];
    render(<Gallery onValueChange={record(calls)} />);
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(byId('lightbox--thumbnail-b').getAttribute('aria-haspopup')).toBe('dialog');
    await act(() => click(byId('lightbox--thumbnail-b')));
    await tick();
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(byId('lightbox--image').getAttribute('src')).toBe('b.png');
    expect(byId('lightbox--image').getAttribute('alt')).toBe('Beta');
    // No caption: the alt text names the viewer.
    expect(screen.getByRole('dialog', { name: 'Beta' })).toBe(dialog);
    expect(byId('lightbox--counter').textContent).toBe('2 of 3');
    expect(byId('lightbox--counter').getAttribute('aria-live')).toBe('polite');
    expect(byId('lightbox--thumbnail-b').getAttribute('data-state')).toBe('open');
    expect(calls).toEqual([['b', 'item-press', 'mouse']]);
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('moves with Previous and Next, wrapping at both ends', async () => {
    const calls: Calls = [];
    render(<Gallery defaultValue='a' onValueChange={record(calls)} />);
    await tick();
    expect(byId('lightbox--caption').textContent).toBe('First');
    await act(() => click(byId('lightbox--previous')));
    expect(byId('lightbox--caption').textContent).toBe('Third');
    expect(byId('lightbox--counter').textContent).toBe('3 of 3');
    await act(() => click(byId('lightbox--next')));
    await act(() => click(byId('lightbox--next')));
    expect(byId('lightbox--image').getAttribute('src')).toBe('b.png');
    expect(screen.getByRole('button', { name: 'Previous image' })).toBe(byId('lightbox--previous'));
    expect(screen.getByRole('button', { name: 'Next image' })).toBe(byId('lightbox--next'));
    expect(calls.map(call => call[1])).toEqual(['previous-press', 'next-press', 'next-press']);
  });

  it('moves with the arrow keys, swapped right to left', async () => {
    const calls: Calls = [];
    render(<Gallery defaultValue='a' onValueChange={record(calls)} />);
    await tick();
    await act(() => keys(document, ['ArrowRight']));
    expect(byId('lightbox--counter').textContent).toBe('2 of 3');
    await act(() => keys(document, ['ArrowLeft']));
    await act(() => keys(document, ['ArrowLeft']));
    expect(byId('lightbox--counter').textContent).toBe('3 of 3');
    expect(calls.at(-1)).toEqual(['c', 'keyboard', 'keyboard']);
    document.documentElement.dir = 'rtl';
    try {
      await act(() => keys(document, ['ArrowLeft']));
      expect(byId('lightbox--counter').textContent).toBe('1 of 3');
    } finally {
      document.documentElement.dir = '';
    }
  });

  it('closes on Escape and gives focus back to the thumbnail of the image shown', async () => {
    const calls: Calls = [];
    render(<Gallery onValueChange={record(calls)} />);
    await tick();
    byId('lightbox--thumbnail-a').focus();
    await act(() => click(byId('lightbox--thumbnail-a')));
    await tick();
    await act(() => keys(document, ['ArrowRight']));
    await act(() => keys(document, ['Escape']));
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(byId('lightbox--thumbnail-b'));
    expect(calls.at(-1)).toEqual([null, 'escape-key', 'keyboard']);
  });

  it('closes on the Close button and returns focus', async () => {
    const calls: Calls = [];
    render(<Gallery onValueChange={record(calls)} />);
    await tick();
    await act(() => click(byId('lightbox--thumbnail-c')));
    await tick();
    expect(screen.getByRole('button', { name: 'Close' })).toBe(byId('lightbox--close'));
    await act(() => click(byId('lightbox--close')));
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(byId('lightbox--thumbnail-c'));
    expect(calls.at(-1)).toEqual([null, 'close-press', 'mouse']);
  });

  it('follows a controlled value and lets the parent refuse a change', async () => {
    const calls: Calls = [];
    const view = render(<Gallery value='b' onValueChange={record(calls)} />);
    await tick();
    await act(() => click(byId('lightbox--next')));
    expect(calls).toEqual([['c', 'next-press', 'mouse']]);
    expect(byId('lightbox--counter').textContent).toBe('2 of 3');
    view.rerender(<Gallery value='c' onValueChange={record(calls)} />);
    expect(byId('lightbox--counter').textContent).toBe('3 of 3');
    view.rerender(<Gallery value={null} onValueChange={record(calls)} />);
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('cancel() keeps the viewer closed', async () => {
    render(<Gallery onValueChange={(_value, details) => details.cancel()} />);
    await tick();
    await act(() => click(byId('lightbox--thumbnail-a')));
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('the open viewer is an APG modal dialog', async () => {
    render(<Gallery defaultValue='a' />);
    await tick();
    await act(() => checkPattern(screen.getByRole('dialog'), 'dialog'));
  });

  it('passes checkComponent, closed and open', async () => {
    const fresh = (ui: ReactNode) => defined(render(ui).container.firstElementChild, 'root');
    type RootProps = Parameters<NonNullable<ComponentSpec['parts']>[string]>[0];
    const viewer = (part: Partial<PartCheckProps>, inner: ReactNode) => (
      <LightboxViewer {...part}>{inner}</LightboxViewer>
    );
    const one =
      (Part: (props: PartCheckProps) => ReactNode) => (extra: RootProps, part: PartCheckProps) =>
        fresh(<Gallery defaultValue='a' {...extra} viewer={viewer({}, <Part {...part} />)} />);
    const primitive = fixture(
      lightbox,
      { defaultValue: 'a' },
      // The viewer comes first, so Tab lands in it.
      '<root aria-label="Gallery"><viewer><previous aria-label="Previous image"></previous><next aria-label="Next image"></next><image></image><counter></counter></viewer><thumbnail value="a" src="a.png" alt="Alpha">Alpha</thumbnail><thumbnail value="b" src="b.png" alt="Beta">Beta</thumbnail></root>',
      ['ArrowRight', 'ArrowLeft'],
    );
    for (const defaultValue of [null, 'a']) {
      cleanup();
      const report = await checkComponent(
        extra => fresh(<Gallery defaultValue={defaultValue} {...extra} />),
        {
          name: 'Lightbox',
          act,
          // The open viewer is modal: what it leaves open makes later renders inert.
          cleanup,
          primitive,
          parts: {
            LightboxThumbnail: (extra, part) =>
              fresh(
                <Lightbox aria-label='Gallery' {...extra}>
                  <LightboxThumbnail value='a' src='a.png' alt='Alpha' {...part} />
                </Lightbox>,
              ),
            LightboxViewer: (extra, part) =>
              fresh(
                <Gallery defaultValue='a' {...extra} viewer={viewer(part, <LightboxClose />)} />,
              ),
            LightboxImage: one(props => <LightboxImage {...props} />),
            LightboxCaption: one(props => <LightboxCaption {...props} />),
            LightboxCounter: one(props => <LightboxCounter {...props} />),
            LightboxControls: one(props => (
              <LightboxControls {...props}>
                <LightboxNext />
              </LightboxControls>
            )),
            LightboxPrevious: one(props => <LightboxPrevious {...props} />),
            LightboxNext: one(props => <LightboxNext {...props} />),
            LightboxClose: one(props => <LightboxClose {...props} />),
          },
        },
      );
      const text = formatReport(report);
      expect(text).not.toMatch(/^(FAIL|SKIP parts)/m);
      expect(text).toMatch(/^PASS direction/m);
      expect(report.ok).toBe(true);
    }
  });

  it('an agent can find it, open an image, step and step', async () => {
    const agent = createAgent();
    render(<Gallery />);
    await tick();
    const entries = agent
      .snapshot()
      .filter(
        entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed',
      );
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map(entry => entry.label)).toContain('Gallery');
    const opened = await act(() =>
      agent.act({
        steps: [
          { ref: 'Gallery', action: 'setValue', args: ['b'] },
          { ref: 'Gallery', action: 'next', args: [] },
        ],
      }),
    );
    expect(opened.ok, opened.error?.message).toBe(true);
    await tick();
    expect(byId('lightbox--image').getAttribute('src')).toBe('c.png');
  });
});
