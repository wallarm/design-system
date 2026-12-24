import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import * as DSAgentLookBuilder from '../../../components/AgentLookBuilder';
import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import * as DS from '../../../index';
import { AgentAvatar } from '../AgentAvatar';
import { AgentGlyph } from '../AgentGlyph';
import { Button } from '../Button';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectOption,
  SelectOptionIndicator,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import {
  AGENT_COLORS,
  AGENT_EYES,
  AGENT_PROPS,
  AGENT_SHAPES,
  type AgentLook,
  defaultLook,
  enableAgentLookLibrary,
  type LookIssueCode,
  lookIssues,
} from './index';

const DESCRIPTION = [
  'The lab AgentLookBuilder above, the DS `AgentLookBuilder` story below.',
  'The twin re-exports the DS kit (data and functions, no component), so the kit is the same code.',
  'The stories build the picker from the lab Select, Button, AgentAvatar and AgentGlyph (on the lab `createListCollection`).',
].join(' ');

const ISSUE_TEXT: Record<LookIssueCode, string> = {
  'coral-not-wally': 'Coral belongs to Wally.',
  'dots-look-alike': 'Too close to an existing character.',
  'reads-as-wally': 'A dome with antennae reads as a second Wally.',
  'glyph-twin':
    'Another agent has the same shape and colour: as glyphs they are hard to tell apart.',
  'sky-teal-same-shape': 'Sky and teal on the same shape are hard to tell apart.',
};

const shapes = createListCollection({
  items: AGENT_SHAPES.map(s => ({ value: s.id, label: s.name })),
});
// Coral is Wally's (D22): the picker never offers it.
const colors = createListCollection({
  items: AGENT_COLORS.filter(c => !c.brand).map(c => ({ value: c.id, label: c.name })),
});
const eyes = createListCollection({
  items: AGENT_EYES.map(e => ({ value: e.id, label: e.name })),
});
const props = createListCollection({
  items: AGENT_PROPS.map(p => ({ value: p.id, label: p.glyph ? p.name : `${p.name} (3D only)` })),
});
const PROP_POOL = AGENT_PROPS.filter(p => p.id !== 'none').map(p => p.id);
const FIRST_LOOK: AgentLook = {
  v: 1,
  shape: 'mochi',
  color: 'lavender',
  eyes: 'oval',
  prop: 'sprout',
};

const meta = {
  title: 'Behaviors/Components/AgentLookBuilder',
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

const DS_FIRST_LOOK: DS.AgentLook = {
  v: 1,
  shape: 'mochi',
  color: 'lavender',
  eyes: 'oval',
  prop: 'sprout',
};

const DS_PROP_POOL = DSAgentLookBuilder.AGENT_PROPS.filter(p => p.id !== 'none').map(p => p.id);

const dsShapes = DS.createListCollection({
  items: DSAgentLookBuilder.AGENT_SHAPES.map(s => ({ value: s.id, label: s.name })),
});

const dsColors = DS.createListCollection({
  items: DSAgentLookBuilder.AGENT_COLORS.filter(c => !c.brand).map(c => ({
    value: c.id,
    label: c.name,
  })),
});

const dsEyes = DS.createListCollection({
  items: DSAgentLookBuilder.AGENT_EYES.map(e => ({ value: e.id, label: e.name })),
});

const dsProps = DS.createListCollection({
  items: DSAgentLookBuilder.AGENT_PROPS.map(p => ({
    value: p.id,
    label: p.glyph ? p.name : `${p.name} (3D only)`,
  })),
});

const DS_ISSUE_TEXT: Record<DSAgentLookBuilder.LookIssueCode, string> = {
  'coral-not-wally': 'Coral belongs to Wally.',
  'dots-look-alike': 'Too close to an existing character.',
  'reads-as-wally': 'A dome with antennae reads as a second Wally.',
  'glyph-twin':
    'Another agent has the same shape and colour: as glyphs they are hard to tell apart.',
  'sky-teal-same-shape': 'Sky and teal on the same shape are hard to tell apart.',
};

/**
 * Any look from the kit, as the 72 px live character of the team card and the 24 and 20 px glyphs, with the
 * `lookIssues` warnings. Random draws a look with no issue from the whole prop library. Lab above, DS below.
 */
export const AnyLook: StoryFn = () => {
  // In an app: once at start-up, before any stored custom look renders (here, before this story's first render).
  enableAgentLookLibrary();
  const [look, setLook] = useState<AgentLook>(FIRST_LOOK);
  const [draws, setDraws] = useState(0);
  const issues = lookIssues(look, { isWally: false, others: [] });

  // A single Select gives the picked value (or null); the lists have no empty option.
  // Each list's option of that value, so the look takes the kit's typed id.
  const handleShape = (value: unknown) => {
    const shape = AGENT_SHAPES.find(option => option.id === value)?.id;
    if (shape) setLook({ ...look, shape });
  };
  const handleColor = (value: unknown) => {
    const color = AGENT_COLORS.find(option => option.id === value)?.id;
    if (color) setLook({ ...look, color });
  };
  const handleEyes = (value: unknown) => {
    const eyes = AGENT_EYES.find(option => option.id === value)?.id;
    if (eyes) setLook({ ...look, eyes });
  };
  const handleProp = (value: unknown) => {
    const prop = AGENT_PROPS.find(option => option.id === value)?.id;
    if (prop) setLook({ ...look, prop });
  };
  const handleRandom = () => {
    setLook(defaultLook(`random-${draws}`, [], PROP_POOL));
    setDraws(draws + 1);
  };
  // DS: AnyLook (from components/AgentLookBuilder/AgentLookBuilder.stories.tsx)
  DSAgentLookBuilder.enableAgentLookLibrary();
  const [dsLook, setDsLook] = useState<DS.AgentLook>(DS_FIRST_LOOK);
  const [dsDraws, setDsDraws] = useState(0);
  const dsIssues = DSAgentLookBuilder.lookIssues(dsLook, { isWally: false, others: [] });
  const handleDsShape = ({ value }: { value: string[] }) => {
    const next = DSAgentLookBuilder.AGENT_SHAPES.find(option => option.id === value[0])?.id;
    if (next) setDsLook({ ...dsLook, shape: next });
  };
  const handleDsColor = ({ value }: { value: string[] }) => {
    const next = DSAgentLookBuilder.AGENT_COLORS.find(option => option.id === value[0])?.id;
    if (next) setDsLook({ ...dsLook, color: next });
  };
  const handleDsEyes = ({ value }: { value: string[] }) => {
    const next = DSAgentLookBuilder.AGENT_EYES.find(option => option.id === value[0])?.id;
    if (next) setDsLook({ ...dsLook, eyes: next });
  };
  const handleDsProp = ({ value }: { value: string[] }) => {
    const next = DSAgentLookBuilder.AGENT_PROPS.find(option => option.id === value[0])?.id;
    if (next) setDsLook({ ...dsLook, prop: next });
  };
  const handleDsRandom = () => {
    setDsLook(DS.defaultLook(`random-${dsDraws}`, [], DS_PROP_POOL));
    setDsDraws(dsDraws + 1);
  };

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={24} align='start' data-testid='any-look'>
          <HStack gap={24} align='end'>
            <AgentAvatar look={look} size={72} seed='builder' live data-testid='any-look--avatar' />
            <AgentGlyph look={look} size={24} data-testid='any-look--glyph-24' />
            <AgentGlyph look={look} size={20} data-testid='any-look--glyph-20' />
          </HStack>
          <HStack gap={12} align='start'>
            <Select
              collection={shapes}
              value={look.shape}
              onValueChange={handleShape}
              data-testid='any-look--shape'
            >
              <SelectButton aria-label='Shape' />
              <SelectPositioner>
                <SelectContent>
                  {shapes.items.map(item => (
                    <SelectOption key={item.value} item={item}>
                      <SelectOptionText>{item.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
            <Select
              collection={colors}
              value={look.color}
              onValueChange={handleColor}
              data-testid='any-look--color'
            >
              <SelectButton aria-label='Colour' />
              <SelectPositioner>
                <SelectContent>
                  {colors.items.map(item => (
                    <SelectOption key={item.value} item={item}>
                      <SelectOptionText>{item.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
            <Select
              collection={eyes}
              value={look.eyes}
              onValueChange={handleEyes}
              data-testid='any-look--eyes'
            >
              <SelectButton aria-label='Eyes' />
              <SelectPositioner>
                <SelectContent>
                  {eyes.items.map(item => (
                    <SelectOption key={item.value} item={item}>
                      <SelectOptionText>{item.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
            <Select
              collection={props}
              value={look.prop}
              onValueChange={handleProp}
              data-testid='any-look--prop'
            >
              <SelectButton aria-label='Prop' />
              <SelectPositioner>
                <SelectContent>
                  {props.items.map(item => (
                    <SelectOption key={item.value} item={item}>
                      <SelectOptionText>{item.label}</SelectOptionText>
                      <SelectOptionIndicator />
                    </SelectOption>
                  ))}
                </SelectContent>
              </SelectPositioner>
            </Select>
            <Button
              variant='outline'
              color='neutral'
              onClick={handleRandom}
              data-testid='any-look--random'
            >
              Random
            </Button>
          </HStack>
          <VStack gap={4} align='start' data-testid='any-look--issues'>
            {issues.map(issue => (
              <Text key={issue.code} size='sm' color='danger'>
                {ISSUE_TEXT[issue.code]}
              </Text>
            ))}
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={24} align='start' data-testid='any-look'>
          <DS.HStack gap={24} align='end'>
            <DS.AgentAvatar
              look={dsLook}
              size={72}
              seed='builder'
              live
              data-testid='any-look--avatar'
            />
            <DS.AgentGlyph look={dsLook} size={24} data-testid='any-look--glyph-24' />
            <DS.AgentGlyph look={dsLook} size={20} data-testid='any-look--glyph-20' />
          </DS.HStack>
          <DS.HStack gap={12} align='start'>
            <DS.Select
              collection={dsShapes}
              value={[dsLook.shape]}
              onValueChange={handleDsShape}
              data-testid='any-look--shape'
            >
              <DS.SelectButton aria-label='Shape' />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsShapes.items.map(item => (
                    <DS.SelectOption key={item.value} item={item}>
                      <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
            <DS.Select
              collection={dsColors}
              value={[dsLook.color]}
              onValueChange={handleDsColor}
              data-testid='any-look--color'
            >
              <DS.SelectButton aria-label='Colour' />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsColors.items.map(item => (
                    <DS.SelectOption key={item.value} item={item}>
                      <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
            <DS.Select
              collection={dsEyes}
              value={[dsLook.eyes]}
              onValueChange={handleDsEyes}
              data-testid='any-look--eyes'
            >
              <DS.SelectButton aria-label='Eyes' />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsEyes.items.map(item => (
                    <DS.SelectOption key={item.value} item={item}>
                      <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
            <DS.Select
              collection={dsProps}
              value={[dsLook.prop]}
              onValueChange={handleDsProp}
              data-testid='any-look--prop'
            >
              <DS.SelectButton aria-label='Prop' />
              <DS.SelectPositioner>
                <DS.SelectContent>
                  {dsProps.items.map(item => (
                    <DS.SelectOption key={item.value} item={item}>
                      <DS.SelectOptionText>{item.label}</DS.SelectOptionText>
                      <DS.SelectOptionIndicator />
                    </DS.SelectOption>
                  ))}
                </DS.SelectContent>
              </DS.SelectPositioner>
            </DS.Select>
            <DS.Button
              variant='outline'
              color='neutral'
              onClick={handleDsRandom}
              data-testid='any-look--random'
            >
              Random
            </DS.Button>
          </DS.HStack>
          <DS.VStack gap={4} align='start' data-testid='any-look--issues'>
            {dsIssues.map(issue => (
              <DS.Text key={issue.code} size='sm' color='danger'>
                {DS_ISSUE_TEXT[issue.code]}
              </DS.Text>
            ))}
          </DS.VStack>
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};

/**
 * Every shape in the first color of each palette group (coral, Wally's, aside), static, with no prop; the last
 * column wears the magnifier, a library prop that shows only on the 3D character. Lab above, DS below.
 */
export const Library: StoryFn = () => {
  // In an app: once at start-up, before any stored custom look renders.
  enableAgentLookLibrary();
  const groups = [...new Set(AGENT_COLORS.filter(c => !c.brand).map(c => c.group))];
  const firstColors = groups.map(g => AGENT_COLORS.find(c => c.group === g)?.id ?? 'cobalt');
  // DS: Library (from components/AgentLookBuilder/AgentLookBuilder.stories.tsx)
  DSAgentLookBuilder.enableAgentLookLibrary();
  const dsGroups = [
    ...new Set(DSAgentLookBuilder.AGENT_COLORS.filter(c => !c.brand).map(c => c.group)),
  ];
  const dsFirstColors = dsGroups.map(
    g => DSAgentLookBuilder.AGENT_COLORS.find(c => c.group === g)?.id ?? 'cobalt',
  );

  return (
    <DS.VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={12} align='start' data-testid='library'>
          {AGENT_SHAPES.map(s => (
            <HStack key={s.id} gap={12} align='center'>
              <div className='w-80'>
                <Text size='sm'>{s.name}</Text>
              </div>
              {firstColors.map(color => (
                <AgentAvatar
                  key={color}
                  look={{ v: 1, shape: s.id, color, eyes: 'oval', prop: 'none' }}
                  size={48}
                  seed={`${s.id}-${color}`}
                  data-testid={`library--${s.id}-${color}`}
                />
              ))}
              <AgentAvatar
                look={{ v: 1, shape: s.id, color: 'sky', eyes: 'oval', prop: 'magnifier' }}
                size={48}
                seed={`${s.id}-magnifier`}
                data-testid={`library--${s.id}-magnifier`}
              />
            </HStack>
          ))}
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={12} align='start' data-testid='library'>
          {DSAgentLookBuilder.AGENT_SHAPES.map(s => (
            <DS.HStack key={s.id} gap={12} align='center'>
              <div className='w-80'>
                <DS.Text size='sm'>{s.name}</DS.Text>
              </div>
              {dsFirstColors.map(color => (
                <DS.AgentAvatar
                  key={color}
                  look={{ v: 1, shape: s.id, color, eyes: 'oval', prop: 'none' }}
                  size={48}
                  seed={`${s.id}-${color}`}
                  data-testid={`library--${s.id}-${color}`}
                />
              ))}
              <DS.AgentAvatar
                look={{ v: 1, shape: s.id, color: 'sky', eyes: 'oval', prop: 'magnifier' }}
                size={48}
                seed={`${s.id}-magnifier`}
                data-testid={`library--${s.id}-magnifier`}
              />
            </DS.HStack>
          ))}
        </DS.VStack>
      </div>
    </DS.VStack>
  );
};
