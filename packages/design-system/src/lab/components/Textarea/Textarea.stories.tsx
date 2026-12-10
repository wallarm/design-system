import type { ComponentProps, FC } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import { InputGroup } from '../../../components/InputGroup/InputGroup';
import { InputGroupAddon } from '../../../components/InputGroup/InputGroupAddon';
import { HStack, VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { Textarea as DsTextarea } from '../../../components/Textarea/Textarea';
import * as DsTextareaStories from '../../../components/Textarea/Textarea.stories';
import { ArrowUp, Settings2 } from '../../../icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemContent,
  DropdownMenuItemText,
  DropdownMenuLabel,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { Switch, SwitchIndicator } from '../Switch';
import { Textarea, type TextareaProps } from './index';

const DESCRIPTION = [
  'The lab Textarea (a native `<textarea>` on the lab Field, with DS `useAutoResize`) above, the DS `Textarea` story below, in the same state. Story args go to both halves, `invalid` as DS `error`; `WithFooter` uses the lab DropdownMenu and Switch.',
  'Same markup, classes, resize glyph and auto-resize heights as DS; `aria-invalid` and `aria-disabled` are always `"true"` / `"false"` (R61). DS’s rows rule is copied: without `maxRows` a consumer `rows` is dropped and the box keeps its fixed height (a DS quirk kept for look). No text-field primitive (R62).',
  'In a lab Field it reads the Field as the lab Input does: control id, mounted description and error references, `invalid` / `disabled` / `readOnly` / `required`, own defined props winning key by key (R56), and its own `id` named by the `FieldLabel` (R57).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Textarea',
  component: Textarea,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
  args: {
    onChange: fn(),
    placeholder: 'Placeholder',
  },
  argTypes: {
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Textarea>;

export default meta;

type Story = StoryFn<TextareaProps>;

type DsArgs = ComponentProps<typeof DsTextarea>;
// The lab args for the DS half: `invalid` → `error`.
const toDs = ({ invalid, ...rest }: TextareaProps): DsArgs => ({
  ...rest,
  ...(invalid === undefined ? {} : { error: invalid }),
});
// The DS StoryObj stories' args in the lab API: `error` → `invalid`.
const toLab = ({ error, ...rest }: DsArgs = {}): TextareaProps => ({
  ...(rest as TextareaProps),
  ...(error == null ? {} : { invalid: error }),
});

// The DS StoryFn stories, rendered as components next to the lab version, with the same args.
const DsStories = DsTextareaStories as unknown as Record<
  'Sizes' | 'AutoResize' | 'WithFooter',
  FC<DsArgs>
>;
// The DS StoryObj stories' args.
const {
  Basic: DsBasic,
  Disabled: DsDisabled,
  WithValue: DsWithValue,
  WithError: DsWithError,
} = DsTextareaStories;

const label = 'text-xs text-text-secondary mb-8';

// The DS WithFooter story's data, verbatim.
const toolItems = Array.from({ length: 6 }, (_, i) => ({
  id: String(i + 1),
  tool: '{tool-name}',
  desc: 'Description',
  enabled: true,
}));

export const Basic: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Textarea {...args} data-testid='textarea' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsTextarea {...toDs(args)} {...DsBasic.args} />
    </div>
  </VStack>
);

export const Sizes: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={16} align='start'>
        <Textarea {...args} size='default' />
        <Textarea {...args} size='medium' />
        <Textarea {...args} size='small' />
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.Sizes {...toDs(args)} />
    </div>
  </VStack>
);

/** The pseudo-states addon draws `:focus-visible` on both halves. */
export const Focused: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Textarea {...args} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsTextarea {...toDs(args)} />
    </div>
  </VStack>
);
Focused.parameters = DsTextareaStories.Focused.parameters;

export const Disabled: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Textarea {...args} {...toLab(DsDisabled.args)} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsTextarea {...toDs(args)} {...DsDisabled.args} />
    </div>
  </VStack>
);

export const WithValue: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Textarea {...args} {...toLab(DsWithValue.args)} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsTextarea {...toDs(args)} {...DsWithValue.args} />
    </div>
  </VStack>
);

export const WithError: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Textarea {...args} {...toLab(DsWithError.args)} />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsTextarea {...toDs(args)} {...DsWithError.args} />
    </div>
  </VStack>
);

export const AutoResize: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className='w-280'>
      <p className={label}>Lab</p>
      <Textarea {...args} minRows={1} maxRows={5} placeholder='Auto-resize: 1 to 5 rows' />
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.AutoResize {...toDs(args)} />
    </div>
  </VStack>
);

export const WithFooter: Story = args => (
  <VStack gap={32}>
    <div data-testid='lab' className='w-480'>
      <p className={label}>Lab</p>
      <InputGroup>
        <Textarea {...args} minRows={1} maxRows={3} placeholder='Ask Wally...' />

        <InputGroupAddon align='block-end'>
          <HStack fullWidth align='center' justify='between'>
            <DropdownMenu closeOnSelect={false}>
              <DropdownMenuTrigger asChild>
                <Button variant='secondary' size='small' color='neutral' aria-label='Tools'>
                  <Settings2 />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent className='w-304 h-290 overscroll-none'>
                <DropdownMenuLabel className='sticky top-0 z-50 bg-bg-surface-2'>
                  Always allowed in this conversation
                </DropdownMenuLabel>

                {toolItems.map(item => (
                  <DropdownMenuItem key={item.id} className='w-full'>
                    <DropdownMenuItemContent>
                      <DropdownMenuItemText>{item.tool}</DropdownMenuItemText>
                      <Text size='xs' color='secondary'>
                        {item.desc}
                      </Text>
                    </DropdownMenuItemContent>

                    <DropdownMenuShortcut>
                      <Switch checked={item.enabled}>
                        <SwitchIndicator />
                      </Switch>
                    </DropdownMenuShortcut>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant='primary' color='brand' size='small'>
              <ArrowUp />
            </Button>
          </HStack>
        </InputGroupAddon>
      </InputGroup>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DsStories.WithFooter {...toDs(args)} />
    </div>
  </VStack>
);
