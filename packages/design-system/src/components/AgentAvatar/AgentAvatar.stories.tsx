import { createRef, Fragment, useEffect, useRef, useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { CAST } from '../../lib/agent-characters/data.gen';
import { defaultLook } from '../../lib/agent-characters/look';
import { Button } from '../Button';
import { HStack, VStack } from '../Stack';
import { Text } from '../Text';
import { AgentAvatar, type AgentAvatarProps, type AgentAvatarState } from './AgentAvatar';
import { AgentAvatarGroup } from './AgentAvatarGroup';
import { FrameMeter } from './stories/FrameMeter';
import { type AgentAvatarHandle, setAgentMotion, useAgentMotion } from './useCharacter';

const DESCRIPTION = [
  'The 3D character of an AI agent, for places with room to show who is working: team cards, the agent drawer and the empty chat. It starts at 40 px; below that, in text, chips and table rows, reach for the flat `AgentGlyph`.',
  'Its eyes carry the state and its prop tells the job, so status color never goes on the body. Size, motion and the contact shadow follow the place it sits in, and next to the agent’s visible name it is decorative.',
].join(' ');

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
const STATE_LABELS: Record<AgentAvatarState, string> = {
  idle: 'On duty',
  working: 'Working',
  needs: 'Needs you',
  failed: 'Failed',
  off: 'Deactivated',
  box: 'Not set up',
  invite: 'Inviting',
  hello: 'Hello',
  done: 'Done',
};

const meta = {
  title: 'AI Characters/AgentAvatar',
  component: AgentAvatar,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    agent: {
      control: 'select',
      options: CAST.map(p => p.id),
      description: 'Preset character of a Wallarm agent.',
    },
    size: {
      control: 'select',
      options: [40, 48, 56, 72, 120, 128],
      description: 'Set by the place the character sits in.',
    },
    state: { control: 'select', options: STATES, description: 'State frame.' },
    shadow: {
      control: 'boolean',
      description: 'Contact shadow: drawer header, empty chat, 96 px and up.',
    },
    hasApplications: { control: 'boolean', description: 'The agent’s template has applications.' },
    coverage: {
      control: 'inline-radio',
      options: ['full', 'partial'],
      description: '`partial` keeps the top of the head in gray felt.',
    },
    label: {
      control: 'text',
      description: 'Set only when the character stands alone without its name.',
    },
    seed: { control: 'text', description: 'The agent’s uid.' },
    live: { control: 'boolean', description: 'Animated; set by the place the character sits in.' },
  },
} satisfies Meta<typeof AgentAvatar>;

export default meta;

/** Radar on duty in the agent drawer header: 72 px with the contact shadow. */
export const Basic: StoryFn<AgentAvatarProps> = args => (
  <AgentAvatar data-testid='agent-avatar' {...args} />
);

Basic.args = { agent: 'radar', seed: 'radar', size: 72, state: 'idle', shadow: true };

/** The cast of ten on duty at the team-card size. Each is told apart by its shape, color and prop; a planned agent says so after its role. */
export const Cast: StoryFn = () => (
  <HStack gap={24} align='start' wrap='wrap'>
    {CAST.map(p => (
      <VStack key={p.id} gap={4} align='center' className='w-120 text-center'>
        <AgentAvatar data-testid={`agent-avatar-${p.id}`} agent={p.id} seed={p.id} size={72} />
        <Text size='sm'>{p.name}</Text>
        <Text size='xs' color='secondary'>
          {p.planned ? `${p.role} · planned` : p.role}
        </Text>
      </VStack>
    ))}
  </HStack>
);

/** Beside a name and role (the hover card), `align='drawing'` centres what is drawn, not the box: a short character no longer hangs below the text. Left: the box centred; right: the drawing. */
export const BesideText: StoryFn = () => (
  <VStack gap={16}>
    {CAST.map(p => (
      <HStack key={p.id} gap={48}>
        {(['box', 'drawing'] as const).map(align => (
          <HStack key={align} gap={12} className='w-240'>
            <AgentAvatar
              data-testid={`agent-avatar-${p.id}-${align}`}
              agent={p.id}
              seed={p.id}
              size={56}
              align={align}
            />
            <VStack gap={2}>
              <Text size='sm' weight='medium'>
                {p.name}
              </Text>
              <Text size='xs' color='secondary'>
                {p.role}
              </Text>
            </VStack>
          </HStack>
        ))}
      </HStack>
    ))}
  </VStack>
);

/** Every state frame of the cast. The eyes and a few body cues carry the state; red and crosses never appear. */
export const States: StoryFn = () => (
  <div className='grid grid-cols-[repeat(10,auto)] items-center gap-x-16 gap-y-8'>
    <span />
    {STATES.map(state => (
      <Text key={state} size='xs' color='secondary' align='center'>
        {STATE_LABELS[state]}
      </Text>
    ))}
    {CAST.map(p => (
      <Fragment key={p.id}>
        <Text size='sm'>{p.name}</Text>
        {STATES.map(state => (
          <AgentAvatar
            key={state}
            data-testid={`agent-avatar-${p.id}-${state}`}
            agent={p.id}
            seed={p.id}
            size={72}
            state={state}
          />
        ))}
      </Fragment>
    ))}
  </div>
);

/** Partial coverage: the agent covers only some of its applications, so the top of its head stays in gray felt. */
export const PartialCoverage: StoryFn = () => (
  <HStack gap={24} wrap='wrap'>
    {CAST.map(p => (
      <AgentAvatar
        key={p.id}
        data-testid={`agent-avatar-partial-${p.id}`}
        agent={p.id}
        seed={p.id}
        size={72}
        hasApplications
        coverage='partial'
      />
    ))}
  </HStack>
);

const CUSTOM_AGENTS = [
  '3f2a9c1e-7b4d-4e8a-9c21-5d6e7f8a9b0c',
  '8c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
  'b7e6d5c4-b3a2-4918-8776-655443322110',
];

/** Agents without a preset get a deterministic look from their uid, the same one their glyph shows. */
export const CustomAgent: StoryFn = () => (
  <HStack gap={24}>
    {CUSTOM_AGENTS.map(uid => (
      <AgentAvatar
        key={uid}
        data-testid={`agent-avatar-custom-${uid.slice(0, 8)}`}
        look={defaultLook(uid)}
        seed={uid}
        size={72}
      />
    ))}
  </HStack>
);

// The presets plus custom agents, as stored looks: 16 in all.
const TEAM = [
  ...CAST.map(p => ({
    id: p.id,
    look: { v: 1 as const, shape: p.shape, color: p.color, eyes: p.eyes, prop: p.prop },
  })),
  ...Array.from({ length: 16 - CAST.length }, (_, i) => ({
    id: `custom-${i}`,
    look: defaultLook(`team-agent-${i}`),
  })),
];

/** A full Agent team page: 16 cards opened with cold caches, the case the first-draw budget is set for. */
export const Team: StoryFn = () => (
  <div className='grid grid-cols-4 gap-24'>
    {TEAM.map(m => (
      <AgentAvatar
        key={m.id}
        data-testid={`agent-avatar-team-${m.id}`}
        look={m.look}
        seed={m.id}
        size={72}
      />
    ))}
  </div>
);

const LIVE_STATES: AgentAvatarState[] = [
  'idle',
  'working',
  'needs',
  'failed',
  'off',
  'box',
  'invite',
];

/** Every persistent state of the cast, live, in one group. On duty plays its idle repertoire and glances at the
 *  neighbors; Needs you plays the same repertoire, looks at you between behaviors and is the only one that hops. */
export const LiveStates: StoryFn = () => (
  <AgentAvatarGroup>
    <div className='grid grid-cols-[repeat(8,auto)] items-center gap-x-16 gap-y-8'>
      <span />
      {LIVE_STATES.map(state => (
        <Text key={state} size='xs' color='secondary' align='center'>
          {STATE_LABELS[state]}
        </Text>
      ))}
      {CAST.map(p => (
        <Fragment key={p.id}>
          <VStack gap={0}>
            <Text size='sm'>{p.name}</Text>
            <Text size='xs' color='secondary'>
              {p.planned ? `${p.role} · planned` : p.role}
            </Text>
          </VStack>
          {LIVE_STATES.map(state => (
            <AgentAvatar
              key={state}
              data-testid={`agent-avatar-live-${p.id}-${state}`}
              agent={p.id}
              seed={`${p.id}-${state}`}
              size={72}
              state={state}
              live
            />
          ))}
        </Fragment>
      ))}
    </div>
  </AgentAvatarGroup>
);

/** Hello (from On duty) and Done are one-shots: they play in full, then the character shows its state again. */
export const Beats: StoryFn = () => {
  const [handles] = useState(() => CAST.map(() => createRef<AgentAvatarHandle>()));
  const [ended, setEnded] = useState('');
  const sayHello = () => handles.forEach(h => h.current?.play('hello'));
  const finishRun = () => handles.forEach(h => h.current?.play('done'));
  const onBeatEnd = (beat: string) => setEnded(beat);
  return (
    <VStack gap={16} align='center'>
      <AgentAvatarGroup>
        <HStack gap={24} wrap='wrap'>
          {CAST.map((p, i) => (
            <AgentAvatar
              key={p.id}
              data-testid={`agent-avatar-beats-${p.id}`}
              agent={p.id}
              seed={p.id}
              size={72}
              live
              handleRef={handles[i]}
              onBeatEnd={onBeatEnd}
            />
          ))}
        </HStack>
      </AgentAvatarGroup>
      <HStack gap={8}>
        <Button
          data-testid='agent-avatar-beats-hello'
          variant='outline'
          size='small'
          onClick={sayHello}
        >
          Hello
        </Button>
        <Button
          data-testid='agent-avatar-beats-done'
          variant='outline'
          size='small'
          onClick={finishRun}
        >
          Done
        </Button>
      </HStack>
      <span className='sb-annotation' data-testid='agent-avatar-beats-ended'>
        {ended ? `${ended} ended` : ' '}
      </span>
    </VStack>
  );
};

/** Not set up, inviting: one agent on the page invites at a time, glancing at Set up; hover or focus on it and the
 *  agent turns to it. */
export const Inviting: StoryFn = () => {
  const cue = useRef<HTMLButtonElement>(null);
  return (
    <VStack gap={24} align='center'>
      <HStack gap={24} wrap='wrap'>
        {CAST.map(p => (
          <AgentAvatar
            key={p.id}
            data-testid={`agent-avatar-invite-${p.id}`}
            agent={p.id}
            seed={p.id}
            size={72}
            state='invite'
            live
            cueRef={cue}
          />
        ))}
      </HStack>
      <Button ref={cue} data-testid='agent-avatar-invite-setup' size='small'>
        Set up
      </Button>
    </VStack>
  );
};

/** Activate: from Not set up the ghost lands, the color fills from the floor and the eyes power on (1.15 s). */
export const Activation: StoryFn = () => {
  const [state, setState] = useState<AgentAvatarState>('box');
  const toggle = () => setState(state === 'box' ? 'idle' : 'box');
  return (
    <VStack gap={16} align='center'>
      <HStack gap={24} wrap='wrap'>
        {CAST.map(p => (
          <AgentAvatar
            key={p.id}
            data-testid={`agent-avatar-activation-${p.id}`}
            agent={p.id}
            seed={p.id}
            size={72}
            live
            state={state}
          />
        ))}
      </HStack>
      <Button data-testid='agent-avatar-activation-toggle' size='small' onClick={toggle}>
        {state === 'box' ? 'Activate' : 'Reset'}
      </Button>
    </VStack>
  );
};

/** Cover all applications: the gray crown fills to the top in 480 ms and the agent plays Done. Hover or focus on the
 *  button raises the line first. */
export const Coverage: StoryFn = () => {
  const [handles] = useState(() => CAST.map(() => createRef<AgentAvatarHandle>()));
  const cue = useRef<HTMLButtonElement>(null);
  const [coverage, setCoverage] = useState<'full' | 'partial'>('partial');
  const coverAll = () => handles.forEach(h => h.current?.coverAll());
  const onBeatEnd = () => setCoverage('full');
  const reset = () => setCoverage('partial');
  return (
    <VStack gap={16} align='center'>
      <HStack gap={24} wrap='wrap'>
        {CAST.map((p, i) => (
          <AgentAvatar
            key={p.id}
            data-testid={`agent-avatar-coverage-${p.id}`}
            agent={p.id}
            seed={p.id}
            size={72}
            live
            hasApplications
            coverage={coverage}
            handleRef={handles[i]}
            cueRef={cue}
            onBeatEnd={onBeatEnd}
          />
        ))}
      </HStack>
      <HStack gap={8}>
        <Button ref={cue} data-testid='agent-avatar-coverage-all' size='small' onClick={coverAll}>
          Cover all applications
        </Button>
        <Button
          data-testid='agent-avatar-coverage-reset'
          variant='outline'
          size='small'
          onClick={reset}
        >
          Reset
        </Button>
      </HStack>
    </VStack>
  );
};

/** Fifteen live agents at 120 px, as on a full team page, with the engine's frame rate and JavaScript per frame. */
export const ManyOnScreen: StoryFn = () => (
  <VStack gap={16}>
    <FrameMeter />
    <AgentAvatarGroup>
      <div className='grid grid-cols-5 gap-16'>
        {TEAM.slice(0, 15).map(m => (
          <AgentAvatar
            key={m.id}
            data-testid={`agent-avatar-many-${m.id}`}
            look={m.look}
            seed={m.id}
            size={120}
            live
          />
        ))}
      </div>
    </AgentAvatarGroup>
  </VStack>
);

/** With motion off (the user's setting, or reduced motion in the system) every live agent shows its static frame. */
export const ReducedMotion: StoryFn = () => {
  const motion = useAgentMotion();
  const [off, setOff] = useState(false);
  useEffect(() => {
    setAgentMotion(!off);
    return () => setAgentMotion(true);
  }, [off]);
  const toggle = () => setOff(!off);
  return (
    <VStack gap={16} align='center'>
      <HStack gap={24} wrap='wrap'>
        {CAST.map((p, i) => (
          <AgentAvatar
            key={p.id}
            data-testid={`agent-avatar-motion-${p.id}`}
            agent={p.id}
            seed={p.id}
            size={72}
            state={LIVE_STATES[i % 4]}
            live
          />
        ))}
      </HStack>
      <Button
        data-testid='agent-avatar-motion-toggle'
        variant='outline'
        size='small'
        onClick={toggle}
      >
        {off ? 'Turn motion on' : 'Turn motion off'}
      </Button>
      <span className='sb-annotation'>{motion ? 'Motion on' : 'Motion off (static frames)'}</span>
    </VStack>
  );
};
