import { useEffect, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createAgent, createHistory } from '@wallarm-org/behaviors/agent';
import { Button } from '../../components/Button';
import { VStack } from '../../components/Stack';
import { Checkbox, CheckboxIndicator, CheckboxLabel } from '../Checkbox';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../Dialog';
import { Field, FieldLabel } from '../Field';
import { Input } from '../Input';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectOption,
  SelectOptionText,
  SelectPositioner,
} from '../Select';
import { Slider, SliderControl, SliderThumb } from '../Slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../Tabs';

const meta = {
  title: 'Behaviors Lab/Primitives/Agent playground',
  component: Checkbox,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The agent bridge (`@wallarm-org/behaviors/agent`) over the lab twins. **Snapshot** lists what an agent sees, **Act** runs the JSON steps through each component’s api with the source `agent`, and **Undo** reverts only the agent’s changes (`history.undoSource("agent")`). DS Ark components are invisible to the agent until the swap.',
      },
    },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;

const EXAMPLE_STEPS =
  '{"steps":[{"ref":"Accept the terms","action":"setChecked","args":[true]},{"ref":"Volume","action":"setValue","args":[40]}]}';

const roles = createListCollection({
  items: [
    { label: 'Admin', value: 'admin' },
    { label: 'Analyst', value: 'analyst' },
    { label: 'Viewer', value: 'viewer' },
  ],
});

const show = (value: unknown) => JSON.stringify(value, null, 2);

export const Playground: StoryFn<typeof meta> = () => {
  // Created before the twins render, so the agent hears them as they are made.
  const [agent] = useState(() => createAgent());
  const [history] = useState(() => createHistory(agent));
  const [steps, setSteps] = useState(EXAMPLE_STEPS);
  const [output, setOutput] = useState('');

  useEffect(() => () => history.destroy(), [history]);

  const handleStepsChange = (event: { target: { value: string } }) => setSteps(event.target.value);
  const handleSnapshot = () => setOutput(show(agent.snapshot()));
  const handleAct = async () => {
    try {
      setOutput(show(await agent.act(JSON.parse(steps))));
    } catch (error) {
      setOutput(String(error));
    }
  };
  const handleUndo = async () => {
    const failed = await history.undoSource('agent');
    setOutput(show({ undone: true, failed }));
  };

  return (
    <VStack gap={24} align='start'>
      <Checkbox data-testid='terms'>
        <CheckboxIndicator />
        <CheckboxLabel>Accept the terms</CheckboxLabel>
      </Checkbox>
      <div className='w-300'>
        <Field>
          <FieldLabel>Display name</FieldLabel>
          <Input data-testid='display-name' />
        </Field>
      </div>
      <div className='w-300'>
        <Select collection={roles} data-testid='role'>
          <SelectButton aria-label='Role' />
          <SelectPositioner>
            <SelectContent>
              {roles.items.map(role => (
                <SelectOption key={role.value} item={role}>
                  <SelectOptionText>{role.label}</SelectOptionText>
                </SelectOption>
              ))}
            </SelectContent>
          </SelectPositioner>
        </Select>
      </div>
      <Tabs defaultValue='general' data-testid='sections'>
        <TabsList aria-label='Sections'>
          <TabsTrigger value='general'>General</TabsTrigger>
          <TabsTrigger value='advanced'>Advanced</TabsTrigger>
        </TabsList>
        <TabsContent value='general'>General settings</TabsContent>
        <TabsContent value='advanced'>Advanced settings</TabsContent>
      </Tabs>
      <div className='w-300'>
        <Slider defaultValue={[20]} data-testid='volume'>
          <SliderControl>
            <SliderThumb aria-label='Volume' />
          </SliderControl>
        </Slider>
      </div>
      <Dialog data-testid='details'>
        <DialogTrigger asChild>
          <Button variant='outline' color='neutral'>
            Open details
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Details</DialogTitle>
          </DialogHeader>
          <DialogBody>Nothing else here.</DialogBody>
        </DialogContent>
      </Dialog>

      <textarea
        data-testid='agent-steps'
        aria-label='Agent steps'
        className='h-96 w-full max-w-600 rounded-8 border border-border-primary p-8 font-mono text-xs'
        value={steps}
        onChange={handleStepsChange}
      />
      <div className='flex gap-8'>
        <Button
          data-testid='agent-snapshot'
          variant='outline'
          color='neutral'
          onClick={handleSnapshot}
        >
          Snapshot
        </Button>
        <Button data-testid='agent-act' onClick={handleAct}>
          Act
        </Button>
        <Button data-testid='agent-undo' variant='outline' color='neutral' onClick={handleUndo}>
          Undo
        </Button>
      </div>
      <pre data-testid='agent-output' className='w-full max-w-600 overflow-auto text-xs'>
        {output}
      </pre>
    </VStack>
  );
};
