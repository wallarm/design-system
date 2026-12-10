import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  Alert,
  AlertContent,
  AlertControls,
  AlertDescription,
  AlertIcon,
  AlertTitle,
} from '../../../components/Alert';
import { Button } from '../../../components/Button';
import * as ArkStories from '../../../components/Popover/Popover.stories';
import { VStack } from '../../../components/Stack';
import { Text } from '../../../components/Text';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { Popover, PopoverContent, PopoverTrigger } from './index';

const DESCRIPTION = [
  'The lab Popover (behaviors `popover` primitive) above, today’s Ark `Popover` story below, in the same state.',
  'Look and behavior are meant to be the same: a click toggles it, focus moves to the first tabbable element (or the content), Tab past the end goes on after the trigger and closes it, Escape and an outside press close it (focus goes back to the trigger unless the press lands on another focusable element or is a right press, as in Ark), and the open and close animations play in full.',
  'What differs is API only: `onOpenChange(open, details)` can veto with `details.cancel()`, `defaultOpen` is new, `positioning` is a DS type, and `ids` is gone: a tooltip on the same button nests its trigger around the popover’s (`TooltipTrigger asChild` > `PopoverTrigger asChild`), so the button shows the popover’s `data-state`, as in Ark.',
  'A lab popover does not nest with Ark overlays: a press in an Ark overlay closes it, and the other way round.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Popover',
  component: Popover,
  subcomponents: { PopoverContent, PopoverTrigger },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Popover>;

export default meta;

type Story = StoryFn<typeof meta>;

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

const WIDE_TEXT =
  "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages, and more recently with desktop publishing software like Aldus PageMaker including versions of Lorem Ipsum. Why do we use it? It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.";
const TALL_TEXT = [
  'Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry\'s standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages, and more recently with desktop publishing software like Aldus PageMaker including versions of Lorem Ipsum. Why do we use it? It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout. The point of using Lorem Ipsum is that it has a more-or-less normal distribution of letters, as opposed to using \'Content here, content here\', making it look like readable English. Many desktop publishing packages and web page editors now use Lorem Ipsum as their default model text, and a search for \'lorem ipsum\' will uncover many web sites still in their infancy. Various versions have evolved over the years, sometimes by accident, sometimes on purpose (injected humour and the like). Where does it come from? Contrary to popular belief, Lorem Ipsum is not simply random text. It has roots in a piece of classical Latin literature from 45 BC, making it over 2000 years old. Richard McClintock, a Latin professor at Hampden-Sydney College in Virginia, looked up one of the more obscure Latin words, consectetur, from a Lorem Ipsum passage, and going through the cites of the word in classical literature, discovered the undoubtable source. Lorem Ipsum comes from sections 1.10.32 and 1.10.33 of "de Finibus Bonorum et Malorum" (The Extremes of Good and Evil) by Cicero, written in 45 BC. This book is a treatise on the theory of ethics, very popular during the Renaissance. The first line of Lorem Ipsum, "Lorem ipsum dolor sit amet..", comes from a line in section 1.10.32. The standard chunk of Lorem Ipsum used since the 1500s is reproduced below for those interested. Sections 1.10.32 and 1.10.33 from "de Finibus Bonorum et Malorum" by Cicero are also reproduced in their exact original form, accompanied by English versions from the 1914 translation by H. Rackham.',
  'Where does it come from? Contrary to popular belief, Lorem Ipsum is not simply random text. It has roots in a piece of classical Latin literature from 45 BC, making it over 2000 years old. Richard McClintock, a Latin professor at Hampden-Sydney College in Virginia, looked up one of the more obscure Latin words, consectetur, from a Lorem Ipsum passage, and going through the cites of the word in classical literature, discovered the undoubtable source. Lorem Ipsum comes from sections 1.10.32 and 1.10.33 of "de Finibus Bonorum et Malorum" (The Extremes of Good and Evil) by Cicero, written in 45 BC. This book is a treatise on the theory of ethics, very popular during the Renaissance. The first line of Lorem Ipsum, "Lorem ipsum dolor sit amet..", comes from a line in section 1.10.32. The standard chunk of Lorem Ipsum used since the 1500s is reproduced below for those interested. Sections 1.10.32 and 1.10.33 from "de Finibus Bonorum et Malorum" by Cicero are also reproduced in their exact original form, accompanied by English versions from the 1914 translation by H. Rackham.',
];

export const Basic: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Popover data-testid='popover'>
        <PopoverTrigger asChild>
          <Button variant='outline' color='neutral'>
            Click me
          </Button>
        </PopoverTrigger>
        <PopoverContent>
          <VStack gap={12}>
            <Text size='sm'>This action will remove all and every bit!</Text>

            <Alert color='warning'>
              <AlertIcon />
              <AlertContent>
                <AlertTitle>Message goes here</AlertTitle>
                <AlertDescription>
                  {'Description goes here \nDescription goes here \nDescription goes here'}
                </AlertDescription>
                <AlertControls>
                  <Button variant='secondary' color='neutral' size='small'>
                    Button
                  </Button>
                  <Button variant='secondary' color='neutral' size='small'>
                    Button
                  </Button>
                </AlertControls>
              </AlertContent>
            </Alert>
          </VStack>
        </PopoverContent>
      </Popover>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.Basic />
    </div>
  </VStack>
);

/**
 * The tooltip's trigger wraps the popover's on one button, and the tooltip is off while the
 * popover is open, as in the Ark story.
 */
export const WithTooltip: Story = () => {
  const [open, setOpen] = useState(false);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Popover data-testid='with-tooltip-popover' open={open} onOpenChange={setOpen}>
          <Tooltip data-testid='with-tooltip-tooltip' disabled={open}>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button data-testid='popover-tooltip-trigger' variant='outline' color='neutral'>
                  Actions
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent>More actions</TooltipContent>
          </Tooltip>
          <PopoverContent>
            <Text size='sm'>Popover content</Text>
          </PopoverContent>
        </Popover>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.WithTooltip />
      </div>
    </VStack>
  );
};

export const MinMaxWidth: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={32}>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant='outline' color='neutral'>
              Min Width
            </Button>
          </PopoverTrigger>
          <PopoverContent>
            <Text size='xs' weight='medium'>
              Lorem Ipsum
            </Text>
          </PopoverContent>
        </Popover>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant='outline' color='neutral'>
              Max Width
            </Button>
          </PopoverTrigger>
          <PopoverContent>
            <Text size='xs' weight='medium'>
              {WIDE_TEXT}
            </Text>
          </PopoverContent>
        </Popover>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.MinMaxWidth />
    </div>
  </VStack>
);

export const MinMaxHeight: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={32}>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant='outline' color='neutral'>
              Min Height
            </Button>
          </PopoverTrigger>
          <PopoverContent>
            <Text size='xs' weight='medium'>
              Lorem Ipsum
            </Text>
          </PopoverContent>
        </Popover>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant='outline' color='neutral'>
              Max Height
            </Button>
          </PopoverTrigger>
          <PopoverContent>
            <VStack gap={12}>
              {TALL_TEXT.map(text => (
                <Text key={text.slice(0, 20)} size='xs' weight='medium'>
                  {text}
                </Text>
              ))}
            </VStack>
          </PopoverContent>
        </Popover>
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>Ark</p>
      <Ark.MinMaxHeight />
    </div>
  </VStack>
);
