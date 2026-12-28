import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import * as DS from '../../../index';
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
  argTypes: {
    agent: {
      control: 'select',
      options: CAST.map(p => p.id),
      description: 'Preset character of a Wallarm agent.',
    },
    size: {
      control: 'select',
      options: [16, 20, 24, 32],
      description: '16 beside text-xs, 20 beside text-sm or larger and in table rows.',
    },
    state: {
      control: 'select',
      options: STATES,
      description: 'State frame. Hello and Done show their arcs; a glyph never animates.',
    },
    align: {
      control: 'inline-radio',
      options: ['optical', 'box'],
      description: '`optical` lifts the body onto the text line; `box` keeps the box.',
    },
    hasApplications: { control: 'boolean', description: 'The agent’s template has applications.' },
    coverage: {
      control: 'inline-radio',
      options: ['full', 'partial'],
      description: '`partial` draws the grey crown of Partial coverage, on duty only.',
    },
  },
} satisfies Meta<typeof AgentGlyph>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

/** Radar on duty at 20 px, the size beside body text; the controls drive both halves. */
export const Basic: StoryFn<AgentGlyphProps> = args => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AgentGlyph data-testid='agent-glyph' {...args} />
    </div>
    {/* DS: Basic (from components/AgentGlyph/AgentGlyph.stories.tsx) with args */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.AgentGlyph data-testid='agent-glyph' {...args} />
    </div>
  </DS.VStack>
);

const DS_STATES: DS.AgentGlyphState[] = [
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

const DS_STATE_LABELS: Record<DS.AgentGlyphState, string> = {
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

/** The cast in every state frame, at 20 px, lab above and DS below. */
export const Cast: StoryFn = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Cast (from components/AgentGlyph/AgentGlyph.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack gap={12}>
        <DS.HStack gap={16}>
          <span className='sb-annotation w-120'>state</span>
          {CAST.map(p => (
            <span key={p.id} className='sb-annotation w-64'>
              {p.name.toLowerCase()}
            </span>
          ))}
        </DS.HStack>
        {DS_STATES.map(state => (
          <DS.HStack key={state} gap={16} align='center'>
            <span className='w-120'>
              <DS.Text size='sm'>{DS_STATE_LABELS[state]}</DS.Text>
            </span>
            {CAST.map(p => (
              <span key={p.id} className='w-64'>
                <DS.AgentGlyph
                  data-testid={`agent-glyph-${p.id}-${state}`}
                  agent={p.id}
                  size={20}
                  state={state}
                  align='box'
                />
              </span>
            ))}
          </DS.HStack>
        ))}
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** The four glyph sizes for the cast, lab above and DS below. */
export const Sizes: StoryFn = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Sizes (from components/AgentGlyph/AgentGlyph.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={24} align='end'>
        {([16, 20, 24, 32] as const).map(size => (
          <DS.VStack key={size} gap={8} align='center'>
            <span className='sb-annotation'>{size}</span>
            {CAST.map(p => (
              <DS.AgentGlyph
                key={p.id}
                data-testid={`agent-glyph-${size}-${p.id}`}
                agent={p.id}
                size={size}
                align='box'
              />
            ))}
          </DS.VStack>
        ))}
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** Beside a name, `optical` and `box`, lab above and DS below. */
export const InlineWithText: StoryFn = () => (
  <DS.VStack gap={32}>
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
    {/* DS: InlineWithText (from components/AgentGlyph/AgentGlyph.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={48} align='start'>
        {(['optical', 'box'] as const).map(align => (
          <DS.VStack key={align} gap={8}>
            <span className='sb-annotation'>{align}</span>
            {CAST.map(p => (
              <DS.HStack key={p.id} gap={8} align='center'>
                <DS.AgentGlyph
                  data-testid={`agent-glyph-inline-${align}-${p.id}`}
                  agent={p.id}
                  size={20}
                  align={align}
                />
                <DS.Text size='sm'>{p.name}</DS.Text>
                <DS.AgentGlyph
                  data-testid={`agent-glyph-inline-xs-${align}-${p.id}`}
                  agent={p.id}
                  size={16}
                  align={align}
                />
                <DS.Text size='xs' color='secondary'>
                  {p.role}
                </DS.Text>
              </DS.HStack>
            ))}
          </DS.VStack>
        ))}
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** The gray crown of Partial coverage, lab above and DS below. */
export const PartialCoverage: StoryFn = () => (
  <DS.VStack gap={32}>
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
    {/* DS: PartialCoverage (from components/AgentGlyph/AgentGlyph.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={24} wrap='wrap'>
        {CAST.map(p => (
          <DS.VStack key={p.id} gap={8} align='center'>
            <DS.AgentGlyph
              data-testid={`agent-glyph-partial-${p.id}`}
              agent={p.id}
              size={32}
              hasApplications
              coverage='partial'
              align='box'
            />
            <DS.Text size='sm'>{p.name}</DS.Text>
          </DS.VStack>
        ))}
      </DS.HStack>
    </div>
  </DS.VStack>
);

const CUSTOM_AGENTS = [
  '3f2a9c1e-7b4d-4e8a-9c21-5d6e7f8a9b0c',
  '8c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
  'b7e6d5c4-b3a2-4918-8776-655443322110',
];

/** Deterministic looks for agents without a preset, lab above and DS below. */
export const CustomAgent: StoryFn = () => (
  <DS.VStack gap={32}>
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
    {/* DS: CustomAgent (from components/AgentGlyph/AgentGlyph.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack gap={24}>
        {CUSTOM_AGENTS.map(uid => (
          <DS.VStack key={uid} gap={8} align='center'>
            <DS.AgentGlyph
              data-testid={`agent-glyph-custom-${uid.slice(0, 8)}`}
              look={DS.defaultLook(uid)}
              size={32}
              align='box'
            />
            <DS.Text size='xs' color='secondary'>
              {uid.slice(0, 8)}
            </DS.Text>
          </DS.VStack>
        ))}
      </DS.HStack>
    </div>
  </DS.VStack>
);
