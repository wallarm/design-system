import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/AgentGlyph/AgentGlyph.stories';
import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { CAST } from '../../../lib/agent-characters/data.gen';
import { AgentGlyph, type AgentGlyphProps, type AgentGlyphState, defaultLook } from './index';

const DESCRIPTION = [
  'The lab AgentGlyph above, the DS `AgentGlyph` story below.',
  'The twin re-exports the DS component (a static, always `aria-hidden` svg, no Ark and no behavior), so markup, classes and look are the same code.',
].join(' ');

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
const STATE_LABELS: Record<AgentGlyphState, string> = {
  idle: 'On duty',
  hello: 'Hello',
  working: 'Working',
  needs: 'Needs you',
  done: 'Done',
  failed: 'Failed',
  off: 'Deactivated',
  box: 'Not set up',
  invite: 'Inviting',
};

const meta = {
  title: 'Behaviors/Components/AgentGlyph',
  component: AgentGlyph,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: { agent: 'radar', size: 20, state: 'idle' },
  argTypes: DsStories.default.argTypes,
} satisfies Meta<typeof AgentGlyph>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC<object>>;

const label = 'text-xs text-text-secondary mb-8';

/** Radar on duty at 20 px, the size beside body text; the controls drive both halves. */
export const Basic: StoryFn<AgentGlyphProps> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AgentGlyph data-testid='agent-glyph' {...args} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic {...args} />
    </div>
  </VStack>
);

/** The cast in every state frame, at 20 px, lab above and DS below. */
export const Cast: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12}>
        <HStack gap={16}>
          <span className='sb-annotation w-120'>state</span>
          {CAST.map(p => (
            <span key={p.id} className='sb-annotation w-64'>
              {p.name.toLowerCase()}
            </span>
          ))}
        </HStack>
        {STATES.map(state => (
          <HStack key={state} gap={16} align='center'>
            <span className='w-120'>
              <Text size='sm'>{STATE_LABELS[state]}</Text>
            </span>
            {CAST.map(p => (
              <span key={p.id} className='w-64'>
                <AgentGlyph
                  data-testid={`agent-glyph-${p.id}-${state}`}
                  agent={p.id}
                  size={20}
                  state={state}
                  align='box'
                />
              </span>
            ))}
          </HStack>
        ))}
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Cast />
    </div>
  </VStack>
);

/** The four glyph sizes for the cast, lab above and DS below. */
export const Sizes: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24} align='end'>
        {([16, 20, 24, 32] as const).map(size => (
          <VStack key={size} gap={8} align='center'>
            <span className='sb-annotation'>{size}</span>
            {CAST.map(p => (
              <AgentGlyph
                key={p.id}
                data-testid={`agent-glyph-${size}-${p.id}`}
                agent={p.id}
                size={size}
                align='box'
              />
            ))}
          </VStack>
        ))}
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Sizes />
    </div>
  </VStack>
);

/** Beside a name, `optical` and `box`, lab above and DS below. */
export const InlineWithText: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={48} align='start'>
        {(['optical', 'box'] as const).map(align => (
          <VStack key={align} gap={8}>
            <span className='sb-annotation'>{align}</span>
            {CAST.map(p => (
              <HStack key={p.id} gap={8} align='center'>
                <AgentGlyph
                  data-testid={`agent-glyph-inline-${align}-${p.id}`}
                  agent={p.id}
                  size={20}
                  align={align}
                />
                <Text size='sm'>{p.name}</Text>
                <AgentGlyph
                  data-testid={`agent-glyph-inline-xs-${align}-${p.id}`}
                  agent={p.id}
                  size={16}
                  align={align}
                />
                <Text size='xs' color='secondary'>
                  {p.role}
                </Text>
              </HStack>
            ))}
          </VStack>
        ))}
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.InlineWithText />
    </div>
  </VStack>
);

/** The gray crown of Partial coverage, lab above and DS below. */
export const PartialCoverage: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24} wrap='wrap'>
        {CAST.map(p => (
          <VStack key={p.id} gap={8} align='center'>
            <AgentGlyph
              data-testid={`agent-glyph-partial-${p.id}`}
              agent={p.id}
              size={32}
              hasApplications
              coverage='partial'
              align='box'
            />
            <Text size='sm'>{p.name}</Text>
          </VStack>
        ))}
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.PartialCoverage />
    </div>
  </VStack>
);

const CUSTOM_AGENTS = [
  '3f2a9c1e-7b4d-4e8a-9c21-5d6e7f8a9b0c',
  '8c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
  'b7e6d5c4-b3a2-4918-8776-655443322110',
];

/** Deterministic looks for agents without a preset, lab above and DS below. */
export const CustomAgent: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={24}>
        {CUSTOM_AGENTS.map(uid => (
          <VStack key={uid} gap={8} align='center'>
            <AgentGlyph
              data-testid={`agent-glyph-custom-${uid.slice(0, 8)}`}
              look={defaultLook(uid)}
              size={32}
              align='box'
            />
            <Text size='xs' color='secondary'>
              {uid.slice(0, 8)}
            </Text>
          </VStack>
        ))}
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.CustomAgent />
    </div>
  </VStack>
);
