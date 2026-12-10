import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import * as ArkStories from '../../../components/OverflowTooltip/OverflowTooltip.stories';
import { VStack } from '../../../components/Stack';
import { OverflowTooltip, OverflowTooltipContent, OverflowTooltipTrigger } from './index';

const DESCRIPTION = [
  'The lab OverflowTooltip (the lab Tooltip, so the behaviors `tooltip` primitive) above, today’s Ark `OverflowTooltip` story below, in the same state.',
  'Look and behavior are meant to be the same: the tooltip opens only while its trigger, or an element inside it, is cut, or always with `forceTooltip`.',
  'What differs: it measures as the tooltip opens, so the first hover counts (in Ark it opens nothing).',
].join(' ');

const meta = {
  title: 'Behaviors/Components/OverflowTooltip',
  component: OverflowTooltip,
  subcomponents: { OverflowTooltipTrigger, OverflowTooltipContent },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof OverflowTooltip>;

export default meta;

type Story = StoryFn<typeof meta>;

// The Ark stories, rendered as components next to the lab version.
const Ark = ArkStories as unknown as Record<Exclude<keyof typeof ArkStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

export const AutoDetection: Story = () => {
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <p className='sb-annotation mb-8'>short — no tooltip</p>
            <OverflowTooltip>
              <OverflowTooltipTrigger>
                <div className='truncate'>Short text</div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>
                This won't show because text isn't overflowing
              </OverflowTooltipContent>
            </OverflowTooltip>
          </div>

          <div>
            <p className='sb-annotation mb-8'>long — tooltip</p>
            <OverflowTooltip>
              <OverflowTooltipTrigger>
                <div className='truncate'>
                  This is a very long text that will be truncated and automatically show a tooltip
                  when hovered
                </div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>
                This is a very long text that will be truncated and automatically show a tooltip
                when hovered
              </OverflowTooltipContent>
            </OverflowTooltip>
          </div>
        </div>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.AutoDetection />
      </div>
    </VStack>
  );
};

const LONG_TEXT =
  'This is a very long text that demonstrates multi-line truncation. It keeps going and going to show how the component handles text that exceeds multiple lines. The tooltip will appear when you hover over the truncated content. And it continues even more to ensure we have enough content for demonstration purposes.';

export const MultiLineAutoDetection: Story = () => {
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <p className='sb-annotation mb-8'>line-clamp-2</p>
            <OverflowTooltip>
              <OverflowTooltipTrigger>
                <div className='line-clamp-2'>{LONG_TEXT}</div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>{LONG_TEXT}</OverflowTooltipContent>
            </OverflowTooltip>
          </div>

          <div>
            <p className='sb-annotation mb-8'>line-clamp-3</p>
            <OverflowTooltip>
              <OverflowTooltipTrigger>
                <div className='line-clamp-3'>{LONG_TEXT}</div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>{LONG_TEXT}</OverflowTooltipContent>
            </OverflowTooltip>
          </div>

          <div>
            <p className='sb-annotation mb-8'>line-clamp-4</p>
            <OverflowTooltip>
              <OverflowTooltipTrigger>
                <div className='line-clamp-4'>{LONG_TEXT}</div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>{LONG_TEXT}</OverflowTooltipContent>
            </OverflowTooltip>
          </div>
        </div>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.MultiLineAutoDetection />
      </div>
    </VStack>
  );
};

export const NestedElements: Story = () => {
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <p className='sb-annotation mb-8'>one level deep</p>
            <OverflowTooltip>
              <OverflowTooltipTrigger>
                <div className='border p-4'>
                  <h3 className='font-bold mb-2'>Card Title</h3>
                  <p className='truncate'>
                    This is a nested element with truncate that will be automatically detected for
                    overflow
                  </p>
                </div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>
                This is a nested element with truncate that will be automatically detected for
                overflow
              </OverflowTooltipContent>
            </OverflowTooltip>
          </div>

          <div>
            <p className='sb-annotation mb-8'>several, each truncating</p>
            <OverflowTooltip>
              <OverflowTooltipTrigger>
                <div className='border p-4'>
                  <h3 className='font-bold mb-2 truncate'>
                    This is a very long title that might be truncated
                  </h3>
                  <p className='line-clamp-2'>
                    And this is a description that can span multiple lines but will be clamped to
                    just two lines. The component will detect if either of these elements overflow.
                  </p>
                </div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>
                <div>
                  <strong>Title:</strong> This is a very long title that might be truncated
                  <br />
                  <strong>Description:</strong> And this is a description that can span multiple
                  lines but will be clamped to just two lines. The component will detect if either
                  of these elements overflow.
                </div>
              </OverflowTooltipContent>
            </OverflowTooltip>
          </div>
        </div>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.NestedElements />
      </div>
    </VStack>
  );
};

export const CustomTooltipContent: Story = () => {
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <p className='sb-annotation mb-8'>rich content</p>
            <OverflowTooltip>
              <OverflowTooltipTrigger>
                <div className='truncate'>
                  /api/v1/users/1234567890/sessions/abc-def-ghi-jkl-mno/tokens/refresh
                </div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>
                <div className='flex flex-col gap-2'>
                  <div className='font-medium text-sm'>API Endpoint</div>
                  <code className='rounded-6 bg-component-kbi-tooltip-bg px-4 py-2 font-mono text-text-primary-alt text-xs'>
                    /api/v1/users/1234567890/sessions/abc-def-ghi-jkl-mno/tokens/refresh
                  </code>
                  <div className='text-xs text-text-secondary-alt'>
                    Method: POST
                    <br />
                    Auth: Bearer Token
                  </div>
                </div>
              </OverflowTooltipContent>
            </OverflowTooltip>
          </div>

          <div>
            <p className='sb-annotation mb-8'>table-like content</p>
            <OverflowTooltip>
              <OverflowTooltipTrigger>
                <div className='truncate'>
                  user@example.com - Administrator - Last login: 2024-01-15
                </div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>
                <div className='grid grid-cols-2 gap-2 text-sm'>
                  <span className='font-medium'>Email:</span>
                  <span>user@example.com</span>
                  <span className='font-medium'>Role:</span>
                  <span>Administrator</span>
                  <span className='font-medium'>Last Login:</span>
                  <span>2024-01-15</span>
                </div>
              </OverflowTooltipContent>
            </OverflowTooltip>
          </div>
        </div>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.CustomTooltipContent />
      </div>
    </VStack>
  );
};

export const ForceTooltip: Story = () => {
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <p className='sb-annotation mb-8'>forced, nothing truncated</p>
            <OverflowTooltip forceTooltip>
              <OverflowTooltipTrigger>
                <div className='truncate w-fit'>Short text</div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>
                This tooltip is forced to show even though the text isn't truncated
              </OverflowTooltipContent>
            </OverflowTooltip>
          </div>

          <div>
            <p className='sb-annotation mb-8'>forced, with extra detail</p>
            <OverflowTooltip forceTooltip>
              <OverflowTooltipTrigger>
                <Button variant='outline' color='neutral'>
                  Click for info
                </Button>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>
                <div className='flex flex-col gap-2'>
                  <strong>Additional Information</strong>
                  <span className='text-sm'>
                    This tooltip provides extra context even when the trigger element doesn't have
                    overflow.
                  </span>
                </div>
              </OverflowTooltipContent>
            </OverflowTooltip>
          </div>
        </div>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.ForceTooltip />
      </div>
    </VStack>
  );
};

const SIDE_TEXT = 'This is a text that will be truncated and show tooltips on different sides';

export const DifferentSides: Story = () => {
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='font-sans flex flex-col gap-32 w-300 py-32'>
          <div>
            <p className='sb-annotation mb-8'>top — the default</p>
            <OverflowTooltip positioning={{ placement: 'top' }}>
              <OverflowTooltipTrigger>
                <div className='truncate'>{SIDE_TEXT}</div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>{SIDE_TEXT}</OverflowTooltipContent>
            </OverflowTooltip>
          </div>

          <div>
            <p className='sb-annotation mb-8'>bottom</p>
            <OverflowTooltip positioning={{ placement: 'bottom' }}>
              <OverflowTooltipTrigger>
                <div className='truncate'>{SIDE_TEXT}</div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>{SIDE_TEXT}</OverflowTooltipContent>
            </OverflowTooltip>
          </div>

          <div>
            <p className='sb-annotation mb-8'>left</p>
            <OverflowTooltip positioning={{ placement: 'left' }}>
              <OverflowTooltipTrigger>
                <div className='truncate'>{SIDE_TEXT}</div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>{SIDE_TEXT}</OverflowTooltipContent>
            </OverflowTooltip>
          </div>

          <div>
            <p className='sb-annotation mb-8'>right</p>
            <OverflowTooltip positioning={{ placement: 'right' }}>
              <OverflowTooltipTrigger>
                <div className='truncate'>{SIDE_TEXT}</div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>{SIDE_TEXT}</OverflowTooltipContent>
            </OverflowTooltip>
          </div>
        </div>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.DifferentSides />
      </div>
    </VStack>
  );
};

const TEXTS = [
  'Short text',
  'This is a medium length text that might overflow',
  'This is a very long text that will definitely overflow and show a tooltip when you hover over it',
  'Another short one',
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt',
];

export const DynamicContent: Story = () => {
  const [text, setText] = useState('Click the button to change this text');

  const handleClick = () => {
    setText(TEXTS[Math.floor(Math.random() * TEXTS.length)] ?? 'Short text');
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <OverflowTooltip>
              <OverflowTooltipTrigger>
                <div className='truncate'>{text}</div>
              </OverflowTooltipTrigger>
              <OverflowTooltipContent>{text}</OverflowTooltipContent>
            </OverflowTooltip>
          </div>

          <Button variant='outline' color='neutral' onClick={handleClick}>
            Change Text
          </Button>
        </div>
      </div>
      <div data-testid='ark'>
        <p className={label}>Ark</p>
        <Ark.DynamicContent />
      </div>
    </VStack>
  );
};
