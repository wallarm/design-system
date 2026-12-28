// The lab AgentAvatar (the DS one, re-exported). The DS unit suites are copied as *.ds.test.tsx; this
// checks the twin against the DS: the same look and markup per agent, state, size, alignment and
// coverage, static or live with motion off (the only frames that hold still), the analytics
// contract on the svg, the lab stories by test id, and the same public API.

import type { ReactElement } from 'react';

import { afterAll, beforeAll, describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/AgentAvatar';
import { CAST } from '../../../lib/agent-characters/data.gen';
import { defaultLook } from '../../../lib/agent-characters/look';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as Stories from './AgentAvatar.stories';
import * as LabIndex from './index';
import { AgentAvatar, type AgentAvatarProps, type AgentAvatarState } from './index';

const markup = (tree: ReactElement): string => {
  const { container, unmount } = render(tree);
  // useId differs per root: compare the svg ids by shape
  const html = container.innerHTML.replace(/_r_\w+_/g, 'ID');
  unmount();
  return html;
};

const STATES: AgentAvatarState[] = [
  'idle',
  'working',
  'needs',
  'failed',
  'off',
  'box',
  'invite',
  'hello',
  'done',
];

const cases: AgentAvatarProps[] = [
  ...CAST.flatMap(p =>
    STATES.map(state => ({ agent: p.id, seed: p.id, size: 72 as const, state, shadow: true })),
  ),
  ...([40, 48, 56, 72, 120, 128] as const).flatMap(size =>
    (['box', 'drawing'] as const).map(align => ({
      agent: 'sift' as const,
      seed: 's',
      size,
      align,
    })),
  ),
  { agent: 'sift', seed: 's', size: 72, hasApplications: true, coverage: 'partial' },
  { agent: 'sift', seed: 's', size: 72, hasApplications: true, coverage: 'partial', state: 'off' },
  { look: defaultLook('3f2a9c1e'), seed: '3f2a9c1e', size: 72 },
  { agent: 'tune', seed: 'm', size: 48, label: 'Tune' },
  // live, with motion off: the static frame
  ...(['idle', 'needs', 'box', 'invite'] as const).map(state => ({
    agent: 'radar' as const,
    seed: 'r',
    size: 72 as const,
    state,
    live: true,
  })),
];

describe('look parity with components/AgentAvatar', () => {
  beforeAll(() => LabIndex.setAgentMotion(false));
  afterAll(() => LabIndex.setAgentMotion(true));

  it.each(cases)('%o', async props => {
    expect(await lookParity(<AgentAvatar {...props} />, <DsIndex.AgentAvatar {...props} />)).toBe(
      '',
    );
    expect(markup(<AgentAvatar {...props} />)).toBe(markup(<DsIndex.AgentAvatar {...props} />));
  });
});

describe('AgentAvatar', () => {
  it('forwards consumer attributes and the ref to the svg', () => {
    let node: SVGSVGElement | null = null;
    const ref = (el: SVGSVGElement | null) => {
      node = el;
    };
    render(
      <AgentAvatar
        ref={ref}
        agent='radar'
        seed='r'
        size={72}
        id='a'
        data-testid='agent-avatar'
        data-analytics-id='agent'
        data-analytics-props='{"a":1}'
      />,
    );
    const avatar = screen.getByTestId('agent-avatar');
    expect(avatar.tagName.toLowerCase()).toBe('svg');
    expect(avatar).toHaveAttribute('id', 'a');
    expect(avatar).toHaveAttribute('data-analytics-id', 'agent');
    expect(avatar).toHaveAttribute('data-analytics-props', '{"a":1}');
    expect(node).toBe(avatar);
  });

  it('renders the Basic story with the DS test id', () => {
    renderStory(Stories.Basic, Stories.Basic.args);
    expect(screen.getByTestId('agent-avatar')).toHaveAttribute('data-slot', 'agent-avatar');
  });

  it('draws the cast in every state frame', () => {
    renderStory(Stories.States);
    for (const p of CAST) {
      for (const state of STATES) {
        expect(screen.getByTestId(`agent-avatar-${p.id}-${state}`)).toHaveAttribute(
          'data-state',
          state,
        );
      }
    }
  });

  it('draws the crown on the partial coverage story', () => {
    renderStory(Stories.PartialCoverage);
    for (const p of CAST) {
      expect(screen.getByTestId(`agent-avatar-partial-${p.id}`)).toHaveAttribute('data-ghosting');
    }
  });

  it('renders the 16 cards of the Team story', () => {
    renderStory(Stories.Team);
    expect(screen.getAllByTestId(/^agent-avatar-team-/)).toHaveLength(16);
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.AgentAvatar).toBe(DsIndex.AgentAvatar);
    expect(LabIndex.AgentAvatarGroup).toBe(DsIndex.AgentAvatarGroup);
    expect(LabIndex.setAgentMotion).toBe(DsIndex.setAgentMotion);
    const same: Equals<AgentAvatarProps, DsIndex.AgentAvatarProps> = true;
    expect(same).toBe(true);
  });
});
