import { type FC, useRef, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Attribute, AttributeLabel, AttributeValue } from '../../components/Attribute';
import { Button } from '../../components/Button';
import * as DsStories from '../../components/InlineEdit/InlineEdit.stories';
import { VStack } from '../../components/Stack';
import { Text } from '../../components/Text';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogFooterControls,
  DialogHeader,
  DialogTitle,
} from '../Dialog';
import {
  InlineEdit,
  InlineEditControl,
  InlineEditError,
  InlineEditInput,
  InlineEditNumber,
  InlineEditPreview,
  InlineEditTextarea,
} from './index';

const DESCRIPTION = [
  'The lab InlineEdit (the behaviors `createInlineEdit` through `useInlineEdit`, and the lab Input, Textarea, NumberInput and Tooltip) above, today’s `InlineEdit` below, in the same state.',
  'Look and behavior are meant to be the same: click or press Enter on the value, Enter or leaving commits, Escape reverts, and a Promise from `onValueCommit` shows loading, then saved or the error.',
  'What differs: after Enter or Escape focus goes back to the value; the "Edit" tooltip sits under the value, not under the pointer. The select, date and time editors are not in the lab yet.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/InlineEdit',
  component: InlineEdit,
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof InlineEdit>;

export default meta;

type Story = StoryFn<typeof meta>;

const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;
const label = 'text-xs text-text-secondary mb-8';

/** Click "Checkout API", type, press Enter: it commits, and focus is back on the value. */
export const TextEditor: Story = () => {
  const [text, setText] = useState('Checkout API');
  const handleCommit = (value: unknown) => setText(value as string);
  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>Name</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={text} onValueCommit={handleCommit} data-testid='text'>
              <InlineEditPreview data-analytics-id='inline-edit-name'>{text}</InlineEditPreview>
              <InlineEditControl>
                <InlineEditInput data-analytics-id='inline-edit-name-input' aria-label='Name' />
              </InlineEditControl>
              <InlineEditError />
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.TextEditor />
      </div>
    </VStack>
  );
};

/** Click the port: a number input with steppers; Enter commits. */
export const NumberEditor: Story = () => {
  const [port, setPort] = useState('8443');
  const handleCommit = (value: unknown) => setPort(value as string);
  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>Port</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={port} onValueCommit={handleCommit} data-testid='number'>
              <InlineEditPreview>{port}</InlineEditPreview>
              <InlineEditControl>
                <InlineEditNumber aria-label='Port' />
              </InlineEditControl>
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.NumberEditor />
      </div>
    </VStack>
  );
};

const NOTE =
  'Displays a labeled value for a single object attribute. Used in detail panels, drawers and forms to present structured information.';

/** Click the note: Enter adds a line, Cmd/Ctrl+Enter commits. */
export const TextareaEditor: Story = () => {
  const [note, setNote] = useState(NOTE);
  const handleCommit = (value: unknown) => setNote(value as string);
  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>About</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={note} onValueCommit={handleCommit} data-testid='textarea'>
              <InlineEditPreview lineClamp={3}>{note}</InlineEditPreview>
              <InlineEditControl>
                <InlineEditTextarea minRows={2} maxRows={6} />
              </InlineEditControl>
              <InlineEditError />
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.TextareaEditor />
      </div>
    </VStack>
  );
};

const save = (value: unknown) =>
  new Promise<void>((resolve, reject) => {
    setTimeout(() => {
      if ((value as string).trim().length === 0) reject(new Error('Name is required.'));
      else resolve();
    }, 1200);
  });

/** Commit a name: a spinner, then a check. Commit an empty name: the error, still editing. */
export const Async: Story = () => {
  const [value, setValue] = useState('Checkout API');
  const handleCommit = (next: unknown) => save(next).then(() => setValue(next as string));
  return (
    <VStack gap={32} align='start'>
      <div data-testid='lab' className='w-[320px]'>
        <p className={label}>Lab</p>
        <Attribute>
          <AttributeLabel>Name</AttributeLabel>
          <AttributeValue>
            <InlineEdit value={value} onValueCommit={handleCommit} data-testid='attr'>
              <InlineEditPreview>{value}</InlineEditPreview>
              <InlineEditControl>
                <InlineEditInput />
              </InlineEditControl>
              <InlineEditError />
            </InlineEdit>
          </AttributeValue>
        </Attribute>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Async />
      </div>
    </VStack>
  );
};

/** Neither value starts editing: read-only shows no affordance, disabled says it can't. */
export const NonEditable: Story = () => (
  <VStack gap={32} align='start'>
    <div data-testid='lab' className='flex w-[320px] flex-col gap-8'>
      <p className={label}>Lab</p>
      <Attribute>
        <AttributeLabel>Read only</AttributeLabel>
        <AttributeValue>
          <InlineEdit defaultValue='Locked value' readOnly data-testid='readonly'>
            <InlineEditPreview>Locked value</InlineEditPreview>
            <InlineEditControl>
              <InlineEditInput />
            </InlineEditControl>
          </InlineEdit>
        </AttributeValue>
      </Attribute>
      <Attribute>
        <AttributeLabel>Disabled</AttributeLabel>
        <AttributeValue>
          <InlineEdit defaultValue='Disabled value' disabled data-testid='disabled'>
            <InlineEditPreview>Disabled value</InlineEditPreview>
            <InlineEditControl>
              <InlineEditInput />
            </InlineEditControl>
          </InlineEdit>
        </AttributeValue>
      </Attribute>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.NonEditable />
    </div>
  </VStack>
);

/**
 * Change the email and press Enter: a dialog asks first. Cancel keeps editing with your text,
 * Change commits. An unchanged email commits without asking.
 */
export const ConfirmCommit: Story = () => {
  const [email, setEmail] = useState('dev@wallarm.com');
  const [pending, setPending] = useState<string | null>(null);
  const resolverRef = useRef<((ok: boolean) => void) | null>(null);
  const confirmChange = (message: string) =>
    new Promise<boolean>(resolve => {
      resolverRef.current = resolve;
      setPending(message);
    });
  const settle = (ok: boolean) => {
    resolverRef.current?.(ok);
    resolverRef.current = null;
    setPending(null);
  };
  const handleBefore = (next: unknown, prev: unknown) =>
    next === prev || confirmChange(`Change email to ${next as string}?`);
  const handleCommit = (value: unknown) => setEmail(value as string);
  const handleOpenChange = (open: boolean) => {
    if (!open) settle(false);
  };
  const handleDecline = () => settle(false);
  const handleAccept = () => settle(true);
  return (
    <div data-testid='lab' className='flex w-[320px] flex-col gap-8'>
      <Attribute>
        <AttributeLabel>Email</AttributeLabel>
        <AttributeValue>
          <InlineEdit
            value={email}
            onBeforeValueCommit={handleBefore}
            onValueCommit={handleCommit}
            data-testid='confirm-email'
          >
            <InlineEditPreview>{email}</InlineEditPreview>
            <InlineEditControl>
              <InlineEditInput type='email' aria-label='Email' />
            </InlineEditControl>
          </InlineEdit>
        </AttributeValue>
      </Attribute>
      <Dialog open={pending !== null} onOpenChange={handleOpenChange} data-testid='confirm-dialog'>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm change</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Text>{pending}</Text>
          </DialogBody>
          <DialogFooter>
            <DialogFooterControls>
              <Button
                variant='ghost'
                color='neutral'
                size='large'
                onClick={handleDecline}
                data-testid='confirm-decline'
              >
                Cancel
              </Button>
              <Button
                variant='primary'
                color='brand'
                size='large'
                onClick={handleAccept}
                data-testid='confirm-accept'
              >
                Change
              </Button>
            </DialogFooterControls>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
