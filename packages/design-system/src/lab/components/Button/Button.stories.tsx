import type { FC } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Button/Button.stories';
import { HStack, VStack } from '../../../components/Stack';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { Button } from './index';

const DESCRIPTION = [
  'The lab Button (behaviors `button` primitive, `ButtonRoot`) above, the DS `Button` story below.',
  'Same classes and look. `disabled` stays native; `loading` is the primitive’s `pending`: `aria-busy` and `aria-disabled`, so the button keeps focus, and presses do nothing.',
  'It submits its form unless `type` says otherwise, as the DS does (the primitive’s own default is `button`). `as` is gone: use `asChild`.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Button',
  component: Button,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Button>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** One button with nothing set, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Button data-testid='button'>Button</Button>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.Basic />
    </div>
  </VStack>
);

/** Every designed variant and color, disabled and loading. */
export const States: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        {[{}, { disabled: true }, { loading: true }].map(state => (
          <HStack key={Object.keys(state)[0] ?? 'rest'}>
            <Button variant='primary' color='brand' {...state}>
              Primary
            </Button>
            <Button variant='secondary' color='brand' {...state}>
              Secondary
            </Button>
            <Button variant='outline' color='neutral' {...state}>
              Outline
            </Button>
            <Button variant='ghost' color='neutral' {...state}>
              Ghost
            </Button>
            <Button variant='primary' color='destructive' {...state}>
              Delete
            </Button>
          </HStack>
        ))}
      </VStack>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <VStack>
        <Ds.Disabled />
        <Ds.Loading />
      </VStack>
    </div>
  </VStack>
);

/**
 * New with the primitive: `focusableWhenDisabled` keeps a disabled button in the tab order, so the
 * tooltip that says why can open on focus. The DS has no counterpart.
 */
export const FocusableWhenDisabled: StoryFn<typeof meta> = () => (
  <Tooltip>
    <TooltipTrigger asChild>
      <Button disabled focusableWhenDisabled data-testid='button'>
        Deploy
      </Button>
    </TooltipTrigger>
    <TooltipContent>Fix the failing checks first</TooltipContent>
  </Tooltip>
);

/** `asChild` on a link: it stays a link (the DS `as="a"` too). */
export const LinkAsButton: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Button asChild>
        <a href='https://google.com' target='_blank' rel='noopener noreferrer'>
          Button as link
        </a>
      </Button>
    </div>
    <div data-testid='ark'>
      <p className={label}>DS</p>
      <Ds.LinkAsButton />
    </div>
  </VStack>
);
