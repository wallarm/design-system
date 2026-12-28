import { describe, expect, it, rstest } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import {
  checkComponent,
  checkServer,
  click,
  drag,
  fixture,
  formatReport,
  hover,
  keys,
  mount,
} from '@wallarm-org/behaviors/testing';

import { defined } from '../../testing/dom';
import {
  MediaScrubber,
  MediaScrubberChapter,
  MediaScrubberPreview,
  type MediaScrubberProps,
  MediaScrubberRange,
  type MediaScrubberReason,
  MediaScrubberThumb,
  MediaScrubberTrack,
  mediaScrubber,
} from './index';

const root = (element: { container: Element }) =>
  defined(element.container.firstElementChild, 'root');
const tick = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));
const markup =
  '<root aria-label="Seek"><track><range></range></track><chapter start="0" label="Intro"></chapter><chapter start="120" label="Setup"></chapter><thumb></thumb><preview></preview></root>';

function Scrubber(props: Partial<MediaScrubberProps>) {
  return (
    <MediaScrubber aria-label='Seek' duration={600} data-testid='media-scrubber' {...props}>
      <MediaScrubberTrack>
        <MediaScrubberRange />
      </MediaScrubberTrack>
      <MediaScrubberChapter start={0} label='Intro' />
      <MediaScrubberChapter start={120} label='Setup' />
      <MediaScrubberChapter start={300} label='Demo' />
      <MediaScrubberThumb />
      <MediaScrubberPreview />
    </MediaScrubber>
  );
}

// The track spans x 0..600, so one pixel is one second.
function stubTrack() {
  const track = screen.getByTestId('media-scrubber--track');
  track.getBoundingClientRect = () => new DOMRect(0, 0, 600, 4);
  return track;
}

it('MediaScrubber passes checkComponent', async () => {
  const part =
    (Name: 'Track' | 'Range' | 'Thumb' | 'Chapter' | 'Preview') => (extra: object, props: object) =>
      root(
        render(
          <MediaScrubber aria-label='Seek' duration={600} {...extra}>
            {Name === 'Track' ? <MediaScrubberTrack {...props} /> : <MediaScrubberTrack />}
            {Name === 'Range' && <MediaScrubberRange {...props} />}
            {Name === 'Chapter' && <MediaScrubberChapter start={60} label='Two' {...props} />}
            {Name === 'Thumb' ? <MediaScrubberThumb {...props} /> : <MediaScrubberThumb />}
            {Name === 'Preview' && <MediaScrubberPreview {...props} />}
          </MediaScrubber>,
        ),
      );
  const report = await checkComponent(
    extra =>
      root(
        render(
          <MediaScrubber aria-label='Seek' duration={600} defaultValue={65} {...extra}>
            <MediaScrubberTrack>
              <MediaScrubberRange />
            </MediaScrubberTrack>
            <MediaScrubberChapter start={120} label='Setup' />
            <MediaScrubberThumb />
            <MediaScrubberPreview />
          </MediaScrubber>,
        ),
      ),
    {
      name: 'MediaScrubber',
      pattern: 'slider',
      act,
      parts: {
        MediaScrubberTrack: part('Track'),
        MediaScrubberRange: part('Range'),
        MediaScrubberThumb: part('Thumb'),
        MediaScrubberChapter: part('Chapter'),
        MediaScrubberPreview: part('Preview'),
      },
      // LTR only, like the DS slider: no keys, so `direction` is skipped.
      primitive: fixture(mediaScrubber, { duration: 600, defaultValue: 10 }, markup),
    },
  );
  expect(formatReport(report)).not.toMatch(/^(FAIL|SKIP parts)/m);
  expect(report.ok).toBe(true);
});

describe('keyboard', () => {
  it('arrows step, Page keys take a large step, Home and End go to the ends', async () => {
    const view = mount(mediaScrubber, { duration: 600, defaultValue: 100 }, markup);
    try {
      await view.keys('Tab');
      expect(document.activeElement).toBe(view.part('root'));
      await view.keys('ArrowRight');
      expect(view.state.value).toBe(105);
      await view.keys('ArrowUp');
      expect(view.state.value).toBe(110);
      await view.keys('ArrowLeft', 'ArrowDown');
      expect(view.state.value).toBe(100);
      await view.keys('PageUp');
      expect(view.state.value).toBe(130);
      await view.keys('PageDown', 'PageDown');
      expect(view.state.value).toBe(70);
      await view.keys('End');
      expect(view.state.value).toBe(600);
      await view.keys('ArrowRight');
      expect(view.state.value).toBe(600);
      await view.keys('Home');
      expect(view.state.value).toBe(0);
      await view.keys('ArrowLeft');
      expect(view.state.value).toBe(0);
      expect(view.changes.at(-1)).toMatchObject({
        reason: 'step-key',
        source: 'keyboard',
      });
    } finally {
      view.unmount();
    }
  });

  it('] and [ jump between chapter starts', async () => {
    const view = mount(mediaScrubber, { duration: 600, defaultValue: 30 }, markup);
    try {
      await view.keys('Tab', ']');
      expect(view.state.value).toBe(120);
      expect(view.changes.at(-1)).toMatchObject({ reason: 'chapter-key' });
      await view.keys(']');
      expect(view.state.value).toBe(120);
      await view.keys('ArrowRight', '[');
      expect(view.state.value).toBe(120);
      await view.keys('[');
      expect(view.state.value).toBe(0);
      expect(view.part('root')?.getAttribute('aria-keyshortcuts')).toBe('[ ]');
    } finally {
      view.unmount();
    }
  });

  it('names the time and chapter in aria-valuetext', async () => {
    render(<Scrubber defaultValue={125} />);
    await tick();
    const slider = screen.getByRole('slider', { name: 'Seek' });
    expect(slider.getAttribute('aria-valuetext')).toBe('2:05 of 10:00, Setup');
    expect(slider.getAttribute('aria-valuenow')).toBe('125');
    expect(slider.getAttribute('aria-valuemax')).toBe('600');
    expect(slider.tabIndex).toBe(0);
    expect(slider.hasAttribute('aria-disabled')).toBe(false);
  });

  it('disabled takes no tab stop and ignores keys', async () => {
    const onValueChange = rstest.fn();
    render(<Scrubber defaultValue={10} disabled onValueChange={onValueChange} />);
    await tick();
    const slider = screen.getByRole('slider', { name: 'Seek' });
    expect(slider.hasAttribute('tabindex')).toBe(false);
    expect(slider.getAttribute('aria-disabled')).toBe('true');
    slider.focus();
    await act(() => keys(document, ['ArrowRight', ']']));
    const result = await createAgent().act({
      steps: [{ ref: 'Seek', action: 'setValue', args: [90] }],
    });
    expect(result.ok).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('pointer', () => {
  it('a press seeks, a drag follows, and the preview shows the hovered time', async () => {
    const changes: [number, MediaScrubberReason][] = [];
    const handleValueChange = (value: number, details: ChangeDetails<MediaScrubberReason>) => {
      changes.push([value, details.reason]);
    };
    render(<Scrubber defaultValue={0} onValueChange={handleValueChange} />);
    await tick();
    const track = stubTrack();
    const preview = screen.getByTestId('media-scrubber--preview');
    expect(preview.hidden).toBe(true);

    // The kit's pointer acts at the middle of the box: x 300, five minutes.
    await act(() => hover(track));
    expect(preview.hidden).toBe(false);
    expect(preview.textContent).toBe('5:00 · Demo');

    await act(() => click(track));
    expect(changes.at(-1)).toEqual([300, 'track-press']);
    expect(document.activeElement).toBe(screen.getByRole('slider', { name: 'Seek' }));
    expect(screen.getByTestId('media-scrubber--chapter-300').getAttribute('data-state')).toBe(
      'played',
    );

    await act(() => hover(document.body));
    expect(preview.hidden).toBe(true);

    await act(() => drag(track, { by: { x: 120, y: 0 } }));
    expect(changes.at(-1)).toEqual([420, 'drag']);
    expect(screen.getByTestId('media-scrubber').hasAttribute('data-dragging')).toBe(false);
  });

  it('a controlled value stays until the parent changes it', async () => {
    const onValueChange = rstest.fn();
    render(<Scrubber value={40} onValueChange={onValueChange} />);
    await tick();
    const slider = screen.getByRole('slider', { name: 'Seek' });
    slider.focus();
    await act(() => keys(document, ['ArrowRight']));
    expect(onValueChange).toHaveBeenCalledWith(45, expect.objectContaining({ reason: 'step-key' }));
    expect(slider.getAttribute('aria-valuenow')).toBe('40');
  });
});

it('renders on the server', () => {
  checkServer(mediaScrubber, { duration: 600 }, markup);
});

it('an agent can find it, seek and jump chapters', async () => {
  const agent = createAgent();
  const sources: string[] = [];
  const handleValueChange = (_value: number, details: ChangeDetails<MediaScrubberReason>) => {
    sources.push(details.source);
  };
  render(<Scrubber defaultValue={0} onValueChange={handleValueChange} />);
  await tick();
  const entries = agent
    .snapshot()
    .filter(entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed');
  for (const entry of entries) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
  expect(entries.map(entry => entry.label)).toContain('Seek');

  const result = await agent.act({
    steps: [
      { ref: 'Seek', action: 'setValue', args: [90] },
      { ref: 'Seek', action: 'nextChapter', args: [] },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(screen.getByRole('slider', { name: 'Seek' }).getAttribute('aria-valuenow')).toBe('120');
  expect(sources).toEqual(['agent', 'agent']);
});
