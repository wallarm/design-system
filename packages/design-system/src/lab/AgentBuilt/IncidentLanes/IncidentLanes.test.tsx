import { afterAll, afterEach, beforeAll, describe, expect, it } from '@rstest/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rowsToMatrix } from '@wallarm-org/behaviors';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { checkComponent, formatReport } from '@wallarm-org/behaviors/testing';

import { renderStory } from '../../testing/labStory';
import * as stories from './IncidentLanes.stories';
import {
  IncidentLanes,
  IncidentLanesAxis,
  IncidentLanesBars,
  IncidentLanesPlot,
  IncidentLanesTooltip,
} from './index';

// jsdom lays nothing out: every plot measures 480 × 200 as soon as it's observed.
const original = globalThis.ResizeObserver;
beforeAll(() => {
  globalThis.ResizeObserver = class implements ResizeObserver {
    constructor(private callback: ResizeObserverCallback) {}
    observe(target: Element) {
      const size = [{ inlineSize: 480, blockSize: 200 }];
      const contentRect = {
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: 480,
        bottom: 200,
        width: 480,
        height: 200,
        toJSON: () => ({}),
      };
      this.callback(
        [
          {
            target,
            contentRect,
            borderBoxSize: size,
            contentBoxSize: size,
            devicePixelContentBoxSize: size,
          },
        ],
        this,
      );
    }
    unobserve() {
      // Nothing to stop: it reported once.
    }
    disconnect() {
      // Nothing to stop: it reported once.
    }
  };
});
afterAll(() => {
  globalThis.ResizeObserver = original;
});
afterEach(cleanup);

const plot = () => screen.getByTestId('incidents--plot');
const readout = () => {
  const id = plot().getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.textContent : null;
};
const settle = () => act(async () => undefined);

describe('IncidentLanes', () => {
  it('walks a lane in time and crosses to the nearest incident of the next lane', async () => {
    renderStory(stories.Incidents);
    await settle();
    expect(plot()).toHaveAttribute('role', 'grid');
    expect(plot()).toHaveAttribute('aria-rowcount', '4');
    act(() => plot().focus());
    await userEvent.keyboard('{Home}');
    expect(readout()).toBe('Payments API 08:10: 45 min');
    await userEvent.keyboard('{ArrowRight}');
    expect(readout()).toBe('Payments API 14:02: 18 min');
    expect(screen.getByTestId('incidents--tooltip-row')).toHaveTextContent(
      'Payments API · 14:0218 min',
    );
    // Auth's incidents start at 09:40 and 13:15: 13:15 is nearest 14:02.
    await userEvent.keyboard('{ArrowDown}');
    expect(readout()).toBe('Auth 13:15: 1 h 45 min');
    await userEvent.keyboard('{End}');
    expect(readout()).toBe('Auth 13:15: 1 h 45 min');
    await userEvent.keyboard('{Home}');
    expect(readout()).toBe('Auth 09:40: 25 min');
  });

  it('labels the services and the hours', async () => {
    renderStory(stories.Incidents);
    await settle();
    const labels = (side: string) =>
      [...screen.getByTestId(`incidents--axis-${side}`).querySelectorAll('text')].map(
        t => t.textContent,
      );
    expect(labels('left')).toEqual(['Payments API', 'Auth', 'Search', 'Gateway']);
    expect(labels('bottom').every(label => /^\d\d:00$/.test(label ?? ''))).toBe(true);
    expect(screen.getByTestId('incidents--rects-Auth').querySelectorAll('rect')).toHaveLength(2);
  });

  it('an agent reads it and shows an incident, in the readout words', async () => {
    renderStory(stories.Incidents);
    await settle();
    const agent = createAgent();
    const [entry] = agent.snapshot().filter(c => c.component === 'chart');
    expect(entry).toMatchObject({ label: 'Incidents by service', shape: 'cells' });
    const shown = await act(() =>
      agent.act({
        steps: [{ ref: entry?.ref ?? '', action: 'showPoint', args: ['Payments API', '14:02'] }],
      }),
    );
    expect(shown.ok, shown.error?.message).toBe(true);
    expect(readout()).toBe('Payments API 14:02: 18 min');
    expect(screen.getByTestId('incidents--tooltip-row')).toHaveTextContent('18 min');
  });

  it('passes checkComponent', async () => {
    const at = (hour: number) => new Date(Date.UTC(2026, 2, 8, hour));
    const data = rowsToMatrix(
      [
        { service: 'Auth', start: at(9), end: at(10) },
        { service: 'Search', start: at(11), end: at(12) },
      ],
      { x: 'start', y: 'service', value: i => i.end.getTime() - i.start.getTime(), utc: true },
    );
    const report = await checkComponent(
      extra => {
        const root = render(
          <IncidentLanes data={data} label='Incidents' {...extra}>
            <IncidentLanesPlot>
              <IncidentLanesAxis side='left' />
              <IncidentLanesBars />
            </IncidentLanesPlot>
            <IncidentLanesTooltip />
          </IncidentLanes>,
        ).container.firstElementChild;
        if (!root) throw new Error('Nothing rendered');
        return root;
      },
      // The root holds the plot (a tab stop), so its analytics id stays on it, as the Chart's does;
      // a lane's color is the DS chart palette (`chartSeriesColor`), a palette color by design.
      {
        name: 'IncidentLanes',
        act,
        exempt: ['add the key to each repeated part', '(wrapper)', 'not a palette color'],
      },
    );
    expect(formatReport(report)).not.toMatch(/^FAIL/m);
  });
});
