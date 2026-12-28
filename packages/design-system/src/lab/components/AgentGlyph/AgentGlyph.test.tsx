// The lab AgentGlyph (the DS one, re-exported). The DS unit and import-graph suites are copied as
// *.ds.test.ts(x), the a11y one is folded in below; this
// checks the twin against the DS: the same look and markup per agent, state, size, alignment and
// coverage (a static frame, the glyph never animates), the analytics contract on the svg, the lab
// stories by test id, and the same public API.

import type { ReactElement } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/AgentGlyph';
import { CAST } from '../../../lib/agent-characters/data.gen';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as Stories from './AgentGlyph.stories';
import * as LabIndex from './index';
import { AgentGlyph, type AgentGlyphProps, type AgentGlyphState } from './index';

const markup = (tree: ReactElement): string => {
  const { container, unmount } = render(tree);
  const html = container.innerHTML;
  unmount();
  return html;
};

const STATES: AgentGlyphState[] = [
  'idle',
  'hello',
  'working',
  'needs',
  'done',
  'failed',
  'off',
  'box',
  'invite',
];

const cases: AgentGlyphProps[] = [
  ...CAST.flatMap(p => STATES.map(state => ({ agent: p.id, size: 20 as const, state }))),
  ...([16, 20, 24, 32] as const).flatMap(size =>
    (['optical', 'box'] as const).map(align => ({ agent: 'radar' as const, size, align })),
  ),
  { agent: 'sift', size: 32, hasApplications: true, coverage: 'partial' },
  { agent: 'sift', size: 32, hasApplications: true, coverage: 'partial', state: 'needs' },
  { look: DsIndex.defaultLook('3f2a9c1e'), size: 24 },
];

describe('look parity with components/AgentGlyph', () => {
  it.each(cases)('%o', async props => {
    expect(await lookParity(<AgentGlyph {...props} />, <DsIndex.AgentGlyph {...props} />)).toBe('');
    expect(markup(<AgentGlyph {...props} />)).toBe(markup(<DsIndex.AgentGlyph {...props} />));
  });
});

describe('AgentGlyph', () => {
  it('forwards consumer attributes and the ref to the svg', () => {
    let node: SVGSVGElement | null = null;
    const ref = (el: SVGSVGElement | null) => {
      node = el;
    };
    render(
      <AgentGlyph
        ref={ref}
        agent='radar'
        size={20}
        id='g'
        data-testid='agent-glyph'
        data-analytics-id='agent'
        data-analytics-props='{"a":1}'
      />,
    );
    const glyph = screen.getByTestId('agent-glyph');
    expect(glyph.tagName.toLowerCase()).toBe('svg');
    expect(glyph).toHaveAttribute('id', 'g');
    expect(glyph).toHaveAttribute('data-analytics-id', 'agent');
    expect(glyph).toHaveAttribute('data-analytics-props', '{"a":1}');
    expect(node).toBe(glyph);
  });

  // components/AgentGlyph/AgentGlyph.a11y.test.tsx, with `role` set at runtime: the props type
  // omits it, which the lab tsconfig checks and the DS unit run does not.
  it('is always aria-hidden, with no role or label', () => {
    const props: AgentGlyphProps = { agent: 'wally', size: 20 };
    Reflect.set(props, 'role', 'img');
    const { container } = render(<AgentGlyph aria-label='Wally' {...props} />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.hasAttribute('role')).toBe(false);
    expect(svg?.hasAttribute('aria-label')).toBe(false);
  });

  it('renders the Basic story with the DS test id', () => {
    renderStory(Stories.Basic, Stories.default.args);
    expect(screen.getByTestId('agent-glyph')).toHaveAttribute('data-agent', 'radar');
  });

  it('draws the cast in every state frame', () => {
    renderStory(Stories.Cast);
    for (const p of CAST) {
      for (const state of STATES) {
        expect(screen.getByTestId(`agent-glyph-${p.id}-${state}`)).toHaveAttribute(
          'data-state',
          state,
        );
      }
    }
  });

  it('draws the crown on the partial coverage story', () => {
    renderStory(Stories.PartialCoverage);
    for (const p of CAST) {
      expect(
        screen.getByTestId(`agent-glyph-partial-${p.id}`).querySelector('clipPath'),
      ).not.toBeNull();
    }
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.AgentGlyph).toBe(DsIndex.AgentGlyph);
    expect(LabIndex.defaultLook).toBe(DsIndex.defaultLook);
    const same: Equals<AgentGlyphProps, DsIndex.AgentGlyphProps> = true;
    expect(same).toBe(true);
  });
});
