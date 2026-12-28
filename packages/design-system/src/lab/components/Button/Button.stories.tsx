import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { HStack, VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';

/** One button with nothing set, lab above and DS below. */
export const Basic: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Button data-testid='button'>Button</Button>
    </div>
    {/* DS: Basic (from components/Button/Button.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Button data-testid='button'>Button</DS.Button>
    </div>
  </DS.VStack>
);

/** Every designed variant and color, disabled and loading. */
export const States: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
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
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        {/* DS: Disabled (from components/Button/Button.stories.tsx) */}
        <DS.VStack>
          <span className='sb-annotation'>Brand</span>
          <DS.HStack>
            <DS.Button variant='primary' color='brand' disabled>
              Primary
            </DS.Button>
            <DS.Button variant='ghost' color='brand' disabled>
              Ghost
            </DS.Button>
            <DS.Button variant='secondary' color='brand' disabled>
              Secondary
            </DS.Button>
          </DS.HStack>
          <span className='sb-annotation'>Neutral</span>
          <DS.HStack>
            <DS.Button variant='outline' color='neutral' disabled>
              Outline
            </DS.Button>
            <DS.Button variant='ghost' color='neutral' disabled>
              Ghost
            </DS.Button>
            <DS.Button variant='secondary' color='neutral' disabled>
              Secondary
            </DS.Button>
          </DS.HStack>
          <span className='sb-annotation'>Neutral Alt</span>
          <DS.HStack className='rounded-8 bg-component-toast-bg p-8'>
            <DS.Button variant='ghost' color='neutral-alt' disabled>
              Ghost
            </DS.Button>
            <DS.Button variant='secondary' color='neutral-alt' disabled>
              Secondary
            </DS.Button>
          </DS.HStack>
          <span className='sb-annotation'>Destructive</span>
          <DS.HStack>
            <DS.Button variant='primary' color='destructive' disabled>
              Primary
            </DS.Button>
            <DS.Button variant='outline' color='destructive' disabled>
              Outline
            </DS.Button>
            <DS.Button variant='ghost' color='destructive' disabled>
              Ghost
            </DS.Button>
            <DS.Button variant='secondary' color='destructive' disabled>
              Secondary
            </DS.Button>
          </DS.HStack>
        </DS.VStack>
        {/* DS: Loading (from components/Button/Button.stories.tsx) */}
        <DS.VStack>
          <span className='sb-annotation'>Brand</span>
          <DS.HStack>
            <DS.Button variant='primary' color='brand' loading>
              Primary
            </DS.Button>
            <DS.Button variant='ghost' color='brand' loading>
              Ghost
            </DS.Button>
            <DS.Button variant='secondary' color='brand' loading>
              Secondary
            </DS.Button>
          </DS.HStack>
          <span className='sb-annotation'>Neutral</span>
          <DS.HStack>
            <DS.Button variant='outline' color='neutral' loading>
              Outline
            </DS.Button>
            <DS.Button variant='ghost' color='neutral' loading>
              Ghost
            </DS.Button>
            <DS.Button variant='secondary' color='neutral' loading>
              Secondary
            </DS.Button>
          </DS.HStack>
          <span className='sb-annotation'>Neutral Alt</span>
          <DS.HStack className='rounded-8 bg-component-toast-bg p-8'>
            <DS.Button variant='ghost' color='neutral-alt' loading>
              Ghost
            </DS.Button>
            <DS.Button variant='secondary' color='neutral-alt' loading>
              Secondary
            </DS.Button>
          </DS.HStack>
          <span className='sb-annotation'>Destructive</span>
          <DS.HStack>
            <DS.Button variant='primary' color='destructive' loading>
              Primary
            </DS.Button>
            <DS.Button variant='outline' color='destructive' loading>
              Outline
            </DS.Button>
            <DS.Button variant='ghost' color='destructive' loading>
              Ghost
            </DS.Button>
            <DS.Button variant='secondary' color='destructive' loading>
              Secondary
            </DS.Button>
          </DS.HStack>
        </DS.VStack>
      </DS.VStack>
    </div>
  </DS.VStack>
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
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Button asChild>
        <a href='https://google.com' target='_blank' rel='noopener noreferrer'>
          Button as link
        </a>
      </Button>
    </div>
    {/* DS: LinkAsButton (from components/Button/Button.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Button asChild>
        <a href='https://google.com' target='_blank' rel='noopener noreferrer'>
          Button as link
        </a>
      </DS.Button>
    </div>
  </DS.VStack>
);
