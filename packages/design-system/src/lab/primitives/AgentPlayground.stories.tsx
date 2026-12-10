import { useEffect, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { TriggerDefinition, TriggerMenuSelectDetails } from '@wallarm-org/behaviors';
import {
  agentCommands,
  commandStep,
  createAgent,
  createHistory,
} from '@wallarm-org/behaviors/agent';
import {
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuInput,
  TriggerMenuList,
  TriggerMenuRoot,
} from '@wallarm-org/behaviors/react';
import { Button } from '../../components/Button';
import {
  cn,
  codeBlockRecipe,
  inputRecipe,
  menuItemRecipe,
  menuPanelClasses,
  separatorRecipe,
  textareaHeightRecipe,
  textareaPaddingRecipe,
} from '../../recipes';
import { Checkbox, CheckboxIndicator, CheckboxLabel } from '../components/Checkbox';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/Dialog';
import { Field, FieldLabel } from '../components/Field';
import { Input } from '../components/Input';
import {
  createListCollection,
  Select,
  SelectButton,
  SelectContent,
  SelectOption,
  SelectOptionText,
  SelectPositioner,
} from '../components/Select';
import { Slider, SliderControl, SliderThumb } from '../components/Slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/Tabs';

const meta = {
  title: 'Behaviors/Primitives/Agent playground',
  component: Checkbox,
  parameters: { layout: 'padded' },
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

const textareaClass = cn(
  inputRecipe({ error: false }),
  textareaPaddingRecipe({ size: 'default' }),
  textareaHeightRecipe({ size: 'default' }),
  'block h-auto w-full',
);
const chatClass = cn(textareaClass, 'leading-24');
const stepsClass = cn(textareaClass, 'h-96 font-mono text-xs');
const commandsClass = cn(menuPanelClasses, 'w-320 max-h-240');
// The list renders the commands itself and hides those that don't match with `hidden`,
// which `flex` would override.
const commandClass = cn(menuItemRecipe({ variant: 'default' }), '[&[hidden]]:hidden');
const commandProps = () => ({ className: commandClass });
const outputClass = cn(
  codeBlockRecipe({ size: 'sm' }),
  'block max-h-320 overflow-auto whitespace-pre p-12 empty:hidden',
);
const sectionClass = 'flex w-full max-w-600 flex-col items-start gap-24';
const headingClass = 'text-xs font-medium uppercase text-text-secondary';
const separatorClass = separatorRecipe({ orientation: 'horizontal' });

/**
 * Press Act: Accept the terms gets checked and Volume moves to 40, and the output shows each step.
 * Press Undo to put back only what the agent changed. Type /sel in the chat box, choose
 * Role — setValue, then Analyst: the Select shows Analyst. Snapshot lists what the agent sees.
 */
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
  // Loaded items aren't filtered by the menu, so the query narrows them here.
  const listCommands = (query: string) => {
    const typed = query.toLowerCase();
    return agentCommands(agent).filter(command =>
      [command.label, ...command.keywords].some(text => text.toLowerCase().includes(typed)),
    );
  };
  const commandTriggers: TriggerDefinition[] = [{ char: '/', items: listCommands }];
  const handleCommand = async (value: string, details: TriggerMenuSelectDetails) => {
    const command = agentCommands(agent).find(item => item.value === value);
    if (command) {
      setOutput(show(await agent.act({ steps: [commandStep(command, details.arguments)] })));
    }
  };
  const handleUndo = async () => {
    const failed = await history.undoSource('agent', { by: 'person' });
    setOutput(show({ undone: true, failed }));
  };

  return (
    <div data-testid='agent-playground' className={sectionClass}>
      <p className={headingClass}>The page</p>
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
      <div className={separatorClass} />
      <p className={headingClass}>The agent</p>
      <TriggerMenuRoot data-testid='agent-chat' triggers={commandTriggers} onSelect={handleCommand}>
        <TriggerMenuInput
          aria-label='Chat'
          placeholder='Type / for commands'
          className={chatClass}
        />
        <TriggerMenuContent className={commandsClass}>
          <TriggerMenuEmpty className='text-text-secondary not-empty:px-8 not-empty:py-6'>
            No commands
          </TriggerMenuEmpty>
          <TriggerMenuList itemProps={commandProps} />
        </TriggerMenuContent>
      </TriggerMenuRoot>
      <textarea
        data-testid='agent-steps'
        aria-label='Agent steps'
        className={stepsClass}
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
      <pre data-testid='agent-output' className={cn(outputClass, 'w-full')}>
        {output}
      </pre>
    </div>
  );
};
