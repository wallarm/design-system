import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Button } from '../../../components/Button';
import * as DSOverflowTooltip from '../../../components/OverflowTooltip';
import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8';

export const AutoDetection: Story = () => {
  return (
    <DS.VStack gap={32}>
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
      {/* DS: AutoDetection (from components/OverflowTooltip/OverflowTooltip.stories.tsx) */}
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <p className='sb-annotation mb-8'>short — no tooltip</p>
            <DS.OverflowTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='truncate'>Short text</div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>
                This won't show because text isn't overflowing
              </DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
          <div>
            <p className='sb-annotation mb-8'>long — tooltip</p>
            <DS.OverflowTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='truncate'>
                  This is a very long text that will be truncated and automatically show a tooltip
                  when hovered
                </div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>
                This is a very long text that will be truncated and automatically show a tooltip
                when hovered
              </DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
        </div>
      </div>
    </DS.VStack>
  );
};

const LONG_TEXT =
  'This is a very long text that demonstrates multi-line truncation. It keeps going and going to show how the component handles text that exceeds multiple lines. The tooltip will appear when you hover over the truncated content. And it continues even more to ensure we have enough content for demonstration purposes.';

export const MultiLineAutoDetection: Story = () => {
  // DS: MultiLineAutoDetection (from components/OverflowTooltip/OverflowTooltip.stories.tsx)
  const longText =
    'This is a very long text that demonstrates multi-line truncation. It keeps going and going to show how the component handles text that exceeds multiple lines. The tooltip will appear when you hover over the truncated content. And it continues even more to ensure we have enough content for demonstration purposes.';

  return (
    <DS.VStack gap={32}>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <p className='sb-annotation mb-8'>line-clamp-2</p>
            <DS.OverflowTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='line-clamp-2'>{longText}</div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>{longText}</DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
          <div>
            <p className='sb-annotation mb-8'>line-clamp-3</p>
            <DS.OverflowTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='line-clamp-3'>{longText}</div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>{longText}</DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
          <div>
            <p className='sb-annotation mb-8'>line-clamp-4</p>
            <DS.OverflowTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='line-clamp-4'>{longText}</div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>{longText}</DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
        </div>
      </div>
    </DS.VStack>
  );
};

export const NestedElements: Story = () => {
  return (
    <DS.VStack gap={32}>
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
      {/* DS: NestedElements (from components/OverflowTooltip/OverflowTooltip.stories.tsx) */}
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <p className='sb-annotation mb-8'>one level deep</p>
            <DS.OverflowTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='border p-4'>
                  <h3 className='font-bold mb-2'>Card Title</h3>
                  <p className='truncate'>
                    This is a nested element with truncate that will be automatically detected for
                    overflow
                  </p>
                </div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>
                This is a nested element with truncate that will be automatically detected for
                overflow
              </DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
          <div>
            <p className='sb-annotation mb-8'>several, each truncating</p>
            <DS.OverflowTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='border p-4'>
                  <h3 className='font-bold mb-2 truncate'>
                    This is a very long title that might be truncated
                  </h3>
                  <p className='line-clamp-2'>
                    And this is a description that can span multiple lines but will be clamped to
                    just two lines. The component will detect if either of these elements overflow.
                  </p>
                </div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>
                <div>
                  <strong>Title:</strong> This is a very long title that might be truncated
                  <br />
                  <strong>Description:</strong> And this is a description that can span multiple
                  lines but will be clamped to just two lines. The component will detect if either
                  of these elements overflow.
                </div>
              </DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
        </div>
      </div>
    </DS.VStack>
  );
};

export const CustomTooltipContent: Story = () => {
  return (
    <DS.VStack gap={32}>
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
      {/* DS: CustomTooltipContent (from components/OverflowTooltip/OverflowTooltip.stories.tsx) */}
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <p className='sb-annotation mb-8'>rich content</p>
            <DS.OverflowTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='truncate'>
                  /api/v1/users/1234567890/sessions/abc-def-ghi-jkl-mno/tokens/refresh
                </div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>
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
              </DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
          <div>
            <p className='sb-annotation mb-8'>table-like content</p>
            <DS.OverflowTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='truncate'>
                  user@example.com - Administrator - Last login: 2024-01-15
                </div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>
                <div className='grid grid-cols-2 gap-2 text-sm'>
                  <span className='font-medium'>Email:</span>
                  <span>user@example.com</span>
                  <span className='font-medium'>Role:</span>
                  <span>Administrator</span>
                  <span className='font-medium'>Last Login:</span>
                  <span>2024-01-15</span>
                </div>
              </DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
        </div>
      </div>
    </DS.VStack>
  );
};

export const ForceTooltip: Story = () => {
  return (
    <DS.VStack gap={32}>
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
      {/* DS: ForceTooltip (from components/OverflowTooltip/OverflowTooltip.stories.tsx) */}
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <p className='sb-annotation mb-8'>forced, nothing truncated</p>
            <DS.OverflowTooltip forceTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='truncate w-fit'>Short text</div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>
                This tooltip is forced to show even though the text isn't truncated
              </DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
          <div>
            <p className='sb-annotation mb-8'>forced, with extra detail</p>
            <DS.OverflowTooltip forceTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <DS.Button variant='outline' color='neutral'>
                  Click for info
                </DS.Button>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>
                <div className='flex flex-col gap-2'>
                  <strong>Additional Information</strong>
                  <span className='text-sm'>
                    This tooltip provides extra context even when the trigger element doesn't have
                    overflow.
                  </span>
                </div>
              </DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
        </div>
      </div>
    </DS.VStack>
  );
};

const SIDE_TEXT = 'This is a text that will be truncated and show tooltips on different sides';

export const DifferentSides: Story = () => {
  // DS: DifferentSides (from components/OverflowTooltip/OverflowTooltip.stories.tsx)
  const text = 'This is a text that will be truncated and show tooltips on different sides';

  return (
    <DS.VStack gap={32}>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='font-sans flex flex-col gap-32 w-300 py-32'>
          <div>
            <p className='sb-annotation mb-8'>top — the default</p>
            <DS.OverflowTooltip positioning={{ placement: 'top' }}>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='truncate'>{text}</div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>{text}</DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
          <div>
            <p className='sb-annotation mb-8'>bottom</p>
            <DS.OverflowTooltip positioning={{ placement: 'bottom' }}>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='truncate'>{text}</div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>{text}</DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
          <div>
            <p className='sb-annotation mb-8'>left</p>
            <DS.OverflowTooltip positioning={{ placement: 'left' }}>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='truncate'>{text}</div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>{text}</DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
          <div>
            <p className='sb-annotation mb-8'>right</p>
            <DS.OverflowTooltip positioning={{ placement: 'right' }}>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='truncate'>{text}</div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>{text}</DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
        </div>
      </div>
    </DS.VStack>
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
  // DS: DynamicContent (from components/OverflowTooltip/OverflowTooltip.stories.tsx)
  const [dsText, setDsText] = useState('Click the button to change this text');
  const handleDsClick = () => {
    const texts = [
      'Short text',
      'This is a medium length text that might overflow',
      'This is a very long text that will definitely overflow and show a tooltip when you hover over it',
      'Another short one',
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt',
    ];
    setDsText(texts[Math.floor(Math.random() * texts.length)] ?? 'Short text');
  };

  return (
    <DS.VStack gap={32}>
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
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='font-sans flex flex-col gap-16 w-300'>
          <div>
            <DS.OverflowTooltip>
              <DSOverflowTooltip.OverflowTooltipTrigger>
                <div className='truncate'>{dsText}</div>
              </DSOverflowTooltip.OverflowTooltipTrigger>
              <DS.OverflowTooltipContent>{dsText}</DS.OverflowTooltipContent>
            </DS.OverflowTooltip>
          </div>
          <DS.Button variant='outline' color='neutral' onClick={handleDsClick}>
            Change Text
          </DS.Button>
        </div>
      </div>
    </DS.VStack>
  );
};
