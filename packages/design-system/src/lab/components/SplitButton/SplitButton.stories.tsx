import { Fragment } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { NumericBadge } from '../../../components/NumericBadge';
import { HStack, VStack } from '../../../components/Stack';
import { ChevronDown, CircleDashed } from '../../../icons';
import * as DS from '../../../index';
import { Button, type ButtonProps } from '../Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { SplitButton } from './index';

const DESCRIPTION = [
  'The lab SplitButton above, the DS `SplitButton` story below.',
  'The twin re-exports the DS component (a `role="group"` div that joins the facing corners of its two children, no Ark and no behavior), so markup, classes and look are the same code.',
  'The halves are the lab Button, and the menu opens from the lab DropdownMenu.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/SplitButton',
  component: SplitButton,
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof SplitButton>;

export default meta;

const label = 'text-xs text-text-secondary mb-8';

type Pair = Pick<ButtonProps, 'variant' | 'color'>;

const VARIANTS: { name: string; pair: Pair }[] = [
  { name: 'Primary / Brand', pair: { variant: 'primary', color: 'brand' } },
  { name: 'Outline / Neutral', pair: { variant: 'outline', color: 'neutral' } },
  { name: 'Secondary / Neutral', pair: { variant: 'secondary', color: 'neutral' } },
  { name: 'Ghost / Neutral', pair: { variant: 'ghost', color: 'neutral' } },
  { name: 'Secondary / Brand', pair: { variant: 'secondary', color: 'brand' } },
  { name: 'Ghost / Brand', pair: { variant: 'ghost', color: 'brand' } },
];
const ALT_VARIANTS: { name: string; pair: Pair }[] = [
  { name: 'Ghost / Neutral Alt', pair: { variant: 'ghost', color: 'neutral-alt' } },
  { name: 'Secondary / Neutral Alt', pair: { variant: 'secondary', color: 'neutral-alt' } },
];
const SIZES = [
  ['small', 'Small'],
  ['medium', 'Medium'],
  ['large', 'Large'],
] as const;
const CONTENT_PAIRS: Pair[] = [
  { variant: 'primary', color: 'brand' },
  { variant: 'outline', color: 'neutral' },
  { variant: 'secondary', color: 'neutral' },
];

/** The two halves, lab above and DS below; the group strips their facing corners. */
export const Default: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <SplitButton data-testid='split-button'>
        <Button variant='primary' color='brand'>
          Button
        </Button>
        <Button variant='primary' color='brand'>
          <ChevronDown />
        </Button>
      </SplitButton>
    </div>
    {/* DS: Default (from components/SplitButton/SplitButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.SplitButton data-testid='split-button'>
        <DS.Button variant='primary' color='brand'>
          Button
        </DS.Button>
        <DS.Button variant='primary' color='brand'>
          <ChevronDown />
        </DS.Button>
      </DS.SplitButton>
    </div>
  </DS.VStack>
);

/** Every sanctioned pairing, lab above and DS below. */
export const Variants: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        {VARIANTS.map(({ name, pair }) => (
          <Fragment key={name}>
            <span className='sb-annotation'>{name}</span>
            <HStack>
              <SplitButton>
                <Button {...pair}>Button</Button>
                <Button {...pair}>
                  <ChevronDown />
                </Button>
              </SplitButton>
            </HStack>
          </Fragment>
        ))}
        {ALT_VARIANTS.map(({ name, pair }) => (
          <Fragment key={name}>
            <span className='sb-annotation sb-annotation-alt'>{name}</span>
            <div className='flex flex-col gap-16 rounded-lg bg-component-tooltip-bg p-8'>
              <HStack>
                <SplitButton>
                  <Button {...pair}>Button</Button>
                  <Button {...pair}>
                    <ChevronDown />
                  </Button>
                </SplitButton>
              </HStack>
            </div>
          </Fragment>
        ))}
      </VStack>
    </div>
    {/* DS: Variants (from components/SplitButton/SplitButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        <span className='sb-annotation'>Primary / Brand</span>
        <DS.HStack>
          <DS.SplitButton>
            <DS.Button variant='primary' color='brand'>
              Button
            </DS.Button>
            <DS.Button variant='primary' color='brand'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
        </DS.HStack>
        <span className='sb-annotation'>Outline / Neutral</span>
        <DS.HStack>
          <DS.SplitButton>
            <DS.Button variant='outline' color='neutral'>
              Button
            </DS.Button>
            <DS.Button variant='outline' color='neutral'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
        </DS.HStack>
        <span className='sb-annotation'>Secondary / Neutral</span>
        <DS.HStack>
          <DS.SplitButton>
            <DS.Button variant='secondary' color='neutral'>
              Button
            </DS.Button>
            <DS.Button variant='secondary' color='neutral'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
        </DS.HStack>
        <span className='sb-annotation'>Ghost / Neutral</span>
        <DS.HStack>
          <DS.SplitButton>
            <DS.Button variant='ghost' color='neutral'>
              Button
            </DS.Button>
            <DS.Button variant='ghost' color='neutral'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
        </DS.HStack>
        <span className='sb-annotation'>Secondary / Brand</span>
        <DS.HStack>
          <DS.SplitButton>
            <DS.Button variant='secondary' color='brand'>
              Button
            </DS.Button>
            <DS.Button variant='secondary' color='brand'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
        </DS.HStack>
        <span className='sb-annotation'>Ghost / Brand</span>
        <DS.HStack>
          <DS.SplitButton>
            <DS.Button variant='ghost' color='brand'>
              Button
            </DS.Button>
            <DS.Button variant='ghost' color='brand'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
        </DS.HStack>
        <span className='sb-annotation sb-annotation-alt'>Ghost / Neutral Alt</span>
        <div className='flex flex-col gap-16 rounded-lg bg-component-tooltip-bg p-8'>
          <DS.HStack>
            <DS.SplitButton>
              <DS.Button variant='ghost' color='neutral-alt'>
                Button
              </DS.Button>
              <DS.Button variant='ghost' color='neutral-alt'>
                <ChevronDown />
              </DS.Button>
            </DS.SplitButton>
          </DS.HStack>
        </div>
        <span className='sb-annotation sb-annotation-alt'>Secondary / Neutral Alt</span>
        <div className='flex flex-col gap-16 rounded-lg bg-component-tooltip-bg p-8'>
          <DS.HStack>
            <DS.SplitButton>
              <DS.Button variant='secondary' color='neutral-alt'>
                Button
              </DS.Button>
              <DS.Button variant='secondary' color='neutral-alt'>
                <ChevronDown />
              </DS.Button>
            </DS.SplitButton>
          </DS.HStack>
        </div>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/** Both halves take the same `size`, lab above and DS below. */
export const Sizes: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack align='end' justify='center'>
        {SIZES.map(([size, name]) => (
          <SplitButton key={size}>
            <Button variant='primary' color='brand' size={size}>
              {name}
            </Button>
            <Button variant='primary' color='brand' size={size}>
              <ChevronDown />
            </Button>
          </SplitButton>
        ))}
      </HStack>
    </div>
    {/* DS: Sizes (from components/SplitButton/SplitButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.HStack align='end' justify='center'>
        <DS.SplitButton>
          <DS.Button variant='primary' color='brand' size='small'>
            Small
          </DS.Button>
          <DS.Button variant='primary' color='brand' size='small'>
            <ChevronDown />
          </DS.Button>
        </DS.SplitButton>
        <DS.SplitButton>
          <DS.Button variant='primary' color='brand' size='medium'>
            Medium
          </DS.Button>
          <DS.Button variant='primary' color='brand' size='medium'>
            <ChevronDown />
          </DS.Button>
        </DS.SplitButton>
        <DS.SplitButton>
          <DS.Button variant='primary' color='brand' size='large'>
            Large
          </DS.Button>
          <DS.Button variant='primary' color='brand' size='large'>
            <ChevronDown />
          </DS.Button>
        </DS.SplitButton>
      </DS.HStack>
    </div>
  </DS.VStack>
);

/** Text, icon-and-text, badge and icon-only leading halves, lab above and DS below. */
export const Content: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack>
        <span className='sb-annotation'>Text only</span>
        <HStack align='end'>
          {CONTENT_PAIRS.map(pair => (
            <SplitButton key={pair.variant}>
              <Button {...pair} size='large'>
                Large
              </Button>
              <Button {...pair} size='large'>
                <ChevronDown />
              </Button>
            </SplitButton>
          ))}
        </HStack>

        <span className='sb-annotation'>Icon + Text</span>
        <HStack align='end'>
          {CONTENT_PAIRS.map(pair => (
            <SplitButton key={pair.variant}>
              <Button {...pair} size='large'>
                <CircleDashed />
                Large
              </Button>
              <Button {...pair} size='large'>
                <ChevronDown />
              </Button>
            </SplitButton>
          ))}
        </HStack>

        <span className='sb-annotation'>Icon + Text + Badge</span>
        <HStack align='end'>
          {CONTENT_PAIRS.map(pair => (
            <SplitButton key={pair.variant}>
              <Button {...pair} size='large'>
                <CircleDashed />
                Large
                <NumericBadge type='outline'>1</NumericBadge>
              </Button>
              <Button {...pair} size='large'>
                <ChevronDown />
              </Button>
            </SplitButton>
          ))}
        </HStack>

        <span className='sb-annotation'>Icon only</span>
        <HStack align='end'>
          {CONTENT_PAIRS.map(pair => (
            <SplitButton key={pair.variant}>
              <Button {...pair} size='large'>
                <CircleDashed />
              </Button>
              <Button {...pair} size='large'>
                <ChevronDown />
              </Button>
            </SplitButton>
          ))}
        </HStack>
      </VStack>
    </div>
    {/* DS: Content (from components/SplitButton/SplitButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.VStack>
        <span className='sb-annotation'>Text only</span>
        <DS.HStack align='end'>
          <DS.SplitButton>
            <DS.Button variant='primary' color='brand' size='large'>
              Large
            </DS.Button>
            <DS.Button variant='primary' color='brand' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
          <DS.SplitButton>
            <DS.Button variant='outline' color='neutral' size='large'>
              Large
            </DS.Button>
            <DS.Button variant='outline' color='neutral' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
          <DS.SplitButton>
            <DS.Button variant='secondary' color='neutral' size='large'>
              Large
            </DS.Button>
            <DS.Button variant='secondary' color='neutral' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
        </DS.HStack>
        <span className='sb-annotation'>Icon + Text</span>
        <DS.HStack align='end'>
          <DS.SplitButton>
            <DS.Button variant='primary' color='brand' size='large'>
              <CircleDashed />
              Large
            </DS.Button>
            <DS.Button variant='primary' color='brand' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
          <DS.SplitButton>
            <DS.Button variant='outline' color='neutral' size='large'>
              <CircleDashed />
              Large
            </DS.Button>
            <DS.Button variant='outline' color='neutral' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
          <DS.SplitButton>
            <DS.Button variant='secondary' color='neutral' size='large'>
              <CircleDashed />
              Large
            </DS.Button>
            <DS.Button variant='secondary' color='neutral' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
        </DS.HStack>
        <span className='sb-annotation'>Icon + Text + Badge</span>
        <DS.HStack align='end'>
          <DS.SplitButton>
            <DS.Button variant='primary' color='brand' size='large'>
              <CircleDashed />
              Large
              <DS.NumericBadge type='outline'>1</DS.NumericBadge>
            </DS.Button>
            <DS.Button variant='primary' color='brand' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
          <DS.SplitButton>
            <DS.Button variant='outline' color='neutral' size='large'>
              <CircleDashed />
              Large
              <DS.NumericBadge type='outline'>1</DS.NumericBadge>
            </DS.Button>
            <DS.Button variant='outline' color='neutral' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
          <DS.SplitButton>
            <DS.Button variant='secondary' color='neutral' size='large'>
              <CircleDashed />
              Large
              <DS.NumericBadge type='outline'>1</DS.NumericBadge>
            </DS.Button>
            <DS.Button variant='secondary' color='neutral' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
        </DS.HStack>
        <span className='sb-annotation'>Icon only</span>
        <DS.HStack align='end'>
          <DS.SplitButton>
            <DS.Button variant='primary' color='brand' size='large'>
              <CircleDashed />
            </DS.Button>
            <DS.Button variant='primary' color='brand' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
          <DS.SplitButton>
            <DS.Button variant='outline' color='neutral' size='large'>
              <CircleDashed />
            </DS.Button>
            <DS.Button variant='outline' color='neutral' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
          <DS.SplitButton>
            <DS.Button variant='secondary' color='neutral' size='large'>
              <CircleDashed />
            </DS.Button>
            <DS.Button variant='secondary' color='neutral' size='large'>
              <ChevronDown />
            </DS.Button>
          </DS.SplitButton>
        </DS.HStack>
      </DS.VStack>
    </div>
  </DS.VStack>
);

/**
 * The real shape: the leading half performs the default action, and only the chevron opens the
 * lab DropdownMenu. Lab above, DS below; both menus start closed.
 */
export const WithDropdownMenu: StoryFn<typeof meta> = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <DropdownMenu>
        <SplitButton data-testid='split-button-dropdown'>
          <Button variant='primary' color='brand'>
            Save
          </Button>
          <DropdownMenuTrigger asChild>
            <Button variant='primary' color='brand'>
              <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
        </SplitButton>
        <DropdownMenuContent>
          <DropdownMenuItem value='draft'>Save as draft</DropdownMenuItem>
          <DropdownMenuItem value='publish'>Save and publish</DropdownMenuItem>
          <DropdownMenuItem value='template'>Save as template</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    {/* DS: WithDropdownMenu (from components/SplitButton/SplitButton.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.DropdownMenu>
        <DS.SplitButton data-testid='split-button-dropdown'>
          <DS.Button variant='primary' color='brand'>
            Save
          </DS.Button>
          <DS.DropdownMenuTrigger asChild>
            <DS.Button variant='primary' color='brand'>
              <ChevronDown />
            </DS.Button>
          </DS.DropdownMenuTrigger>
        </DS.SplitButton>
        <DS.DropdownMenuContent>
          <DS.DropdownMenuItem value='draft'>Save as draft</DS.DropdownMenuItem>
          <DS.DropdownMenuItem value='publish'>Save and publish</DS.DropdownMenuItem>
          <DS.DropdownMenuItem value='template'>Save as template</DS.DropdownMenuItem>
        </DS.DropdownMenuContent>
      </DS.DropdownMenu>
    </div>
  </DS.VStack>
);
