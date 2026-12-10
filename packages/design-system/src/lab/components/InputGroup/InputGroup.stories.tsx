import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/InputGroup/InputGroup.stories';
import { HStack, VStack } from '../../../components/Stack';
import { ArrowUp, Info, Search, Settings2 } from '../../../icons';
import { Button } from '../Button';
import { Input } from '../Input';
import { Textarea } from '../Textarea';
import { InputGroup, InputGroupAddon, InputGroupText } from './index';

const DESCRIPTION = [
  'The lab InputGroup (behaviors `inputGroup` primitive, `InputGroup` part) above, the DS `InputGroup` story below.',
  'Same classes and look. A press on the group’s own text, icons or padding focuses the field (the primitive’s `focusFromSurroundings`, a superset of DS’s addon handler), and the group marks the field’s `data-filled`, `data-disabled` and `data-readonly`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/InputGroup',
  component: InputGroup,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof InputGroup>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** An icon on each side and text addons, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12}>
        <InputGroup data-testid='input-group'>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <Input placeholder='Enter' data-testid='input-group-input' />
          <InputGroupAddon align='inline-end'>
            <Info />
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupAddon variant='outline'>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <Input placeholder='Enter' defaultValue='wallarm/user-settings' />
          <InputGroupAddon variant='outline' align='inline-end'>
            <InputGroupText>.com</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** A disabled field dims the whole group. */
export const Disabled: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12}>
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <Input placeholder='Enter' disabled />
          <InputGroupAddon align='inline-end'>
            <Info />
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <Input placeholder='Enter' defaultValue='wallarm/user-settings' disabled />
          <InputGroupAddon align='inline-end'>
            <InputGroupText>.com</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Disabled />
    </div>
  </VStack>
);

/** The group draws the error border. */
export const WithError: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={12}>
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <Input placeholder='Enter' invalid />
          <InputGroupAddon align='inline-end'>
            <Info />
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <Input placeholder='Enter' defaultValue='wallarm/user-settings' invalid />
          <InputGroupAddon align='inline-end'>
            <InputGroupText>.com</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.WithError />
    </div>
  </VStack>
);

/** A textarea in the group, the composer shape. */
export const WithTextarea: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab' style={{ width: 480 }}>
      <p className={label}>Lab</p>
      <VStack gap={12}>
        <InputGroup>
          <Textarea minRows={1} maxRows={5} placeholder='Type a message...' />
        </InputGroup>
        <InputGroup>
          <Textarea minRows={1} maxRows={5} placeholder='Type a message...' />
          <InputGroupAddon align='block-end'>
            <HStack fullWidth align='center' justify='end'>
              <Button variant='primary' color='brand' size='small'>
                <ArrowUp />
              </Button>
            </HStack>
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <Textarea minRows={1} maxRows={5} placeholder='Type a message...' />
          <InputGroupAddon align='block-end'>
            <HStack fullWidth align='center' justify='between'>
              <Button variant='secondary' size='small' color='neutral'>
                <Settings2 />
              </Button>
              <Button variant='primary' color='brand' size='small'>
                <ArrowUp />
              </Button>
            </HStack>
          </InputGroupAddon>
        </InputGroup>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.WithTextarea />
    </div>
  </VStack>
);
