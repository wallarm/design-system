import { createRef, type FC, Fragment, useEffect, useRef, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/AgentAvatar/AgentAvatar.stories';
import { FrameMeter } from '../../../components/AgentAvatar/stories/FrameMeter';
import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { CAST } from '../../../lib/agent-characters/data.gen';
import { defaultLook } from '../../../lib/agent-characters/look';
import { Button } from '../Button';
import {
  AgentAvatar,
  AgentAvatarGroup,
  type AgentAvatarHandle,
  type AgentAvatarProps,
  type AgentAvatarState,
  setAgentMotion,
  useAgentMotion,
} from './index';

const DESCRIPTION = [
  'The lab AgentAvatar above, the DS `AgentAvatar` story below.',
  'The twin re-exports the DS component (an svg character on the agent-characters engine, with no Ark and no keys), so markup, look and motion are the same code; the demo buttons are the lab `Button`.',
  'Both halves share one engine on the page: one agent invites at a time across them, and turning motion off in either stops both.',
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
  title: 'Behaviors/Components/AgentAvatar',
  component: AgentAvatar,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: DsStories.default.argTypes,
} satisfies Meta<typeof AgentAvatar>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC<object>>;

const label = 'text-xs text-text-secondary mb-8';

/** Radar on duty in the agent drawer header, 72 px with the contact shadow; the controls drive both halves. */
export const Basic: StoryFn<AgentAvatarProps> = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <AgentAvatar data-testid='agent-avatar' {...args} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Basic {...args} />
    </div>
  </VStack>
);

Basic.args = { agent: 'radar', seed: 'radar', size: 72, state: 'idle', shadow: true };

/** The cast of ten on duty at the team-card size, lab above and DS below. */
export const Cast: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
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
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Cast />
    </div>
  </VStack>
);

/** Beside a name and role, the box centred (left) and the drawing (right), lab above and DS below. */
export const BesideText: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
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
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.BesideText />
    </div>
  </VStack>
);

/** Every state frame of the cast, lab above and DS below. */
export const States: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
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
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.States />
    </div>
  </VStack>
);

/** Partial coverage keeps the top of the head in gray felt, lab above and DS below. */
export const PartialCoverage: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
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
          <AgentAvatar
            key={uid}
            data-testid={`agent-avatar-custom-${uid.slice(0, 8)}`}
            look={defaultLook(uid)}
            seed={uid}
            size={72}
          />
        ))}
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.CustomAgent />
    </div>
  </VStack>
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

/** A full Agent team page, 16 static cards, lab above and DS below. */
export const Team: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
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
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Team />
    </div>
  </VStack>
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

/** Every persistent state of the cast, live, in one group, lab above and DS below. */
export const LiveStates: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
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
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.LiveStates />
    </div>
  </VStack>
);

/** Hello and Done are one-shots that play in full, then the state shows again; lab above and DS below. */
export const Beats: StoryFn = () => {
  const [handles] = useState(() => CAST.map(() => createRef<AgentAvatarHandle>()));
  const [ended, setEnded] = useState('');
  const sayHello = () => handles.forEach(h => h.current?.play('hello'));
  const finishRun = () => handles.forEach(h => h.current?.play('done'));
  const onBeatEnd = (beat: string) => setEnded(beat);
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Beats />
      </div>
    </VStack>
  );
};

/** Not set up, inviting, glancing at Set up; lab above and DS below share the one inviter. */
export const Inviting: StoryFn = () => {
  const cue = useRef<HTMLButtonElement>(null);
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Inviting />
      </div>
    </VStack>
  );
};

/** Activate: from Not set up the agent lands and powers on, lab above and DS below. */
export const Activation: StoryFn = () => {
  const [state, setState] = useState<AgentAvatarState>('box');
  const toggle = () => setState(state === 'box' ? 'idle' : 'box');
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Activation />
      </div>
    </VStack>
  );
};

/** Cover all applications: the crown fills and the agent plays Done; lab above and DS below. */
export const Coverage: StoryFn = () => {
  const [handles] = useState(() => CAST.map(() => createRef<AgentAvatarHandle>()));
  const cue = useRef<HTMLButtonElement>(null);
  const [coverage, setCoverage] = useState<'full' | 'partial'>('partial');
  const coverAll = () => handles.forEach(h => h.current?.coverAll());
  const onBeatEnd = () => setCoverage('full');
  const reset = () => setCoverage('partial');
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
            <Button
              ref={cue}
              data-testid='agent-avatar-coverage-all'
              size='small'
              onClick={coverAll}
            >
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
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Coverage />
      </div>
    </VStack>
  );
};

/** Fifteen live agents at 120 px with the engine's frame meter, lab above and DS below (one engine, so twice the agents). */
export const ManyOnScreen: StoryFn = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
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
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.ManyOnScreen />
    </div>
  </VStack>
);

/** With motion off every live agent shows its static frame; the setting is global, so it stops both halves. */
export const ReducedMotion: StoryFn = () => {
  const motion = useAgentMotion();
  const [off, setOff] = useState(false);
  useEffect(() => {
    setAgentMotion(!off);
    return () => setAgentMotion(true);
  }, [off]);
  const toggle = () => setOff(!off);
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
          <span className='sb-annotation'>
            {motion ? 'Motion on' : 'Motion off (static frames)'}
          </span>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.ReducedMotion />
      </div>
    </VStack>
  );
};
