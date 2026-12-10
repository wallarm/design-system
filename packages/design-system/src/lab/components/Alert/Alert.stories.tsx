import { type FC, type ReactNode, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Alert/Alert.stories';
import { VStack } from '../../../components/Stack';
import { cn } from '../../../utils/cn';
import { Button } from '../Button';
import { Code } from '../Code';
import {
  Alert,
  AlertClose,
  AlertContent,
  AlertControls,
  AlertDescription,
  AlertIcon,
  type AlertProps,
  AlertTitle,
} from './index';

const DESCRIPTION = [
  'The lab Alert (the DS root, content, controls and icon; the close button on the lab Button and Tooltip, the title and description on the lab OverflowTooltip) above, today’s `Alert` below, in the same state.',
  'Same props, markup and classes: the close button is the lab Button with a "Close" tooltip, and a clamped title or description shows its full text in a tooltip only while it is cut.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Alert',
  component: Alert,
  subcomponents: {
    AlertClose,
    AlertContent,
    AlertControls,
    AlertDescription,
    AlertIcon,
    AlertTitle,
  },
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
  argTypes: {
    color: {
      control: { type: 'select' },
      options: ['primary', 'destructive', 'info', 'warning', 'success'],
    },
  },
} satisfies Meta<typeof Alert>;

export default meta;

type Story = StoryFn<AlertProps>;

// The DS stories, rendered as components below the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;
const label = 'text-xs text-text-secondary mb-8';

const side = (lab: ReactNode, ds: ReactNode) => (
  <VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      {lab}
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      {ds}
    </div>
  </VStack>
);

/** The five colours with the icon each implies. */
export const AllColors: Story = () =>
  side(
    <div className='flex flex-col gap-16 w-[600px]'>
      <Alert color='primary' data-testid='alert-primary'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Primary Alert</AlertTitle>
          <AlertDescription>This is a neutral alert for general information.</AlertDescription>
        </AlertContent>
      </Alert>
      <Alert color='destructive' data-testid='alert-destructive'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Destructive Alert</AlertTitle>
          <AlertDescription>This alert indicates an error or dangerous action.</AlertDescription>
        </AlertContent>
      </Alert>
      <Alert color='info' data-testid='alert-info'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Info Alert</AlertTitle>
          <AlertDescription>
            This alert provides informational content to the user.
          </AlertDescription>
        </AlertContent>
      </Alert>
      <Alert color='warning' data-testid='alert-warning'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Warning Alert</AlertTitle>
          <AlertDescription>This alert warns the user about potential issues.</AlertDescription>
        </AlertContent>
      </Alert>
      <Alert color='success' data-testid='alert-success'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Success Alert</AlertTitle>
          <AlertDescription>This alert confirms a successful action or operation.</AlertDescription>
        </AlertContent>
      </Alert>
    </div>,
    <Ds.AllColors />,
  );

/** A title on its own is a complete alert. */
export const TitleOnly: Story = () =>
  side(
    <div className='flex flex-col gap-16 w-[600px]'>
      <Alert color='primary' data-testid='alert-primary'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Alert with title only</AlertTitle>
        </AlertContent>
      </Alert>
      <Alert color='info' data-testid='alert-info'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Information message without description</AlertTitle>
        </AlertContent>
      </Alert>
    </div>,
    <Ds.TitleOnly />,
  );

/** `AlertClose` dismisses: each alert here unmounts when its X is pressed. */
export const WithCloseButton: Story = () => {
  const [showInfo, setShowInfo] = useState(true);
  const [showWarning, setShowWarning] = useState(true);
  const hideInfo = () => setShowInfo(false);
  const hideWarning = () => setShowWarning(false);

  return side(
    <div className='flex flex-col gap-16 w-[600px]'>
      {showInfo && (
        <Alert color='info' data-testid='alert-info'>
          <AlertIcon />
          <AlertContent>
            <AlertTitle>Dismissable Alert</AlertTitle>
            <AlertDescription>This alert can be closed by clicking the X button.</AlertDescription>
          </AlertContent>
          <AlertClose onClick={hideInfo} />
        </Alert>
      )}
      {showWarning && (
        <Alert color='warning' data-testid='alert-warning'>
          <AlertIcon />
          <AlertContent>
            <AlertTitle>Warning with close</AlertTitle>
          </AlertContent>
          <AlertClose onClick={hideWarning} />
        </Alert>
      )}
    </div>,
    <Ds.WithCloseButton />,
  );
};

/** `AlertControls` as a direct child of `Alert` puts the actions top-right. */
export const WithControls: Story = () =>
  side(
    <div className='flex flex-col gap-16 w-[600px]'>
      <Alert color='info' data-testid='alert-two-actions'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Alert with Two Action Buttons</AlertTitle>
          <AlertDescription>
            This alert has two action buttons on the right side without a close button.
          </AlertDescription>
        </AlertContent>
        <AlertControls>
          <Button variant='secondary' color='neutral' size='small' data-testid='learn-more'>
            Learn more
          </Button>
          <Button variant='secondary' color='neutral' size='small'>
            Dismiss
          </Button>
        </AlertControls>
      </Alert>
      <Alert color='info' data-testid='alert-actions-close'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Alert with Actions and Close</AlertTitle>
          <AlertDescription>This alert has action buttons and a close button.</AlertDescription>
        </AlertContent>
        <AlertControls>
          <Button variant='secondary' color='neutral' size='small' data-testid='learn-more-close'>
            Learn more
          </Button>
        </AlertControls>
        <AlertClose />
      </Alert>
      <Alert color='destructive' data-testid='alert-critical'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Critical Error</AlertTitle>
          <AlertDescription>An error occurred that requires your attention.</AlertDescription>
        </AlertContent>
        <AlertControls>
          <Button variant='secondary' color='destructive' size='small'>
            Fix now
          </Button>
        </AlertControls>
        <AlertClose />
      </Alert>
    </div>,
    <Ds.WithControls />,
  );

/** The same controls nested inside `AlertContent` drop below the text. */
export const WithBottomActions: Story = () =>
  side(
    <div className='flex flex-col gap-16 w-[600px]'>
      <Alert color='info' data-testid='alert-bottom'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Alert with Bottom Actions</AlertTitle>
          <AlertDescription>
            This alert has action buttons at the bottom of the content area.
          </AlertDescription>
          <AlertControls>
            <Button variant='secondary' color='neutral' size='small' data-testid='primary-action'>
              Primary Action
            </Button>
            <Button variant='secondary' color='neutral' size='small'>
              Secondary
            </Button>
          </AlertControls>
        </AlertContent>
        <AlertClose />
      </Alert>
      <Alert color='destructive' data-testid='alert-bottom-destructive'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Destructive Alert with Actions</AlertTitle>
          <AlertDescription>
            This error requires immediate action. Please review and take necessary steps.
          </AlertDescription>
          <AlertControls>
            <Button variant='secondary' color='destructive' size='small'>
              Delete
            </Button>
            <Button variant='secondary' color='neutral' size='small'>
              Cancel
            </Button>
          </AlertControls>
        </AlertContent>
      </Alert>
    </div>,
    <Ds.WithBottomActions />,
  );

const edge = 'border border-dashed border-border-primary';

/** The alert takes its container's width, clamped between 256 and 980px (or `maxWidth`). */
export const MinMaxWidth: Story = () =>
  side(
    <div className='flex flex-col gap-24'>
      <div>
        <p className='sb-annotation mb-8'>
          200px container — holds its 256px minimum and overflows
        </p>
        <div className={cn('w-[200px]', edge)}>
          <Alert color='info'>
            <AlertIcon />
            <AlertContent>
              <AlertTitle>Short</AlertTitle>
            </AlertContent>
          </Alert>
        </div>
      </div>
      <div>
        <p className='sb-annotation mb-8'>600px container — fills it</p>
        <div className={cn('w-[600px]', edge)}>
          <Alert color='warning'>
            <AlertIcon />
            <AlertContent>
              <AlertTitle>
                This is a very long alert title that demonstrates the maximum width behavior of the
                component
              </AlertTitle>
              <AlertDescription>
                This is an extended description that shows how the alert handles longer content, and
                wraps within whatever width the container gives it.
              </AlertDescription>
            </AlertContent>
            <AlertClose />
          </Alert>
        </div>
      </div>
      <div className='overflow-x-auto'>
        <p className='sb-annotation mb-8'>1100px container — stops at the 980px ceiling</p>
        <div className={cn('w-[1100px]', edge)}>
          <Alert color='primary'>
            <AlertIcon />
            <AlertContent>
              <AlertTitle>
                Past 980px the alert stops widening and leaves the rest of the container empty
              </AlertTitle>
              <AlertDescription>
                A line of text long enough to reach the ceiling, so the gap on the right is the
                ceiling rather than the content running out.
              </AlertDescription>
            </AlertContent>
            <AlertClose />
          </Alert>
        </div>
      </div>
      <div>
        <p className='sb-annotation mb-8'>600px container — maxWidth 500 brings the ceiling down</p>
        <div className={cn('w-[600px]', edge)}>
          <Alert color='success' maxWidth={500}>
            <AlertIcon />
            <AlertContent>
              <AlertTitle>
                This is a very long alert title that demonstrates the custom maximum width behavior
              </AlertTitle>
              <AlertDescription>
                This alert has a custom maxWidth of 500px set via prop.
              </AlertDescription>
            </AlertContent>
            <AlertClose />
          </Alert>
        </div>
      </div>
    </div>,
    <Ds.MinMaxWidth />,
  );
MinMaxWidth.parameters = { layout: 'padded' };

const LONG_TITLE =
  'This is a very long title that should be truncated after a certain number of lines. It keeps going and going to demonstrate the line clamp functionality. We need even more text to ensure it exceeds the maximum number of lines allowed.';
const LONG_DESCRIPTION =
  'This is a very long description that demonstrates the text truncation feature. The description can be quite lengthy and should be limited to a maximum of 4 lines by default. When the text exceeds this limit, it will be truncated with an ellipsis. This behavior ensures that the alert remains compact and does not take up too much vertical space on the page. Additional text is added here to make sure the truncation is visible.';

/** `lineClamp` truncates; the full string then moves into a tooltip. */
export const MaxLines: Story = () =>
  side(
    <div className='flex flex-col gap-16 w-600'>
      <div>
        <p className='sb-annotation mb-8'>lineClamp 4</p>
        <Alert color='info' data-testid='alert-clamp-4'>
          <AlertIcon />
          <AlertContent>
            <AlertTitle lineClamp={4}>{LONG_TITLE}</AlertTitle>
            <AlertDescription lineClamp={4}>{LONG_DESCRIPTION}</AlertDescription>
          </AlertContent>
        </Alert>
      </div>
      <div>
        <p className='sb-annotation mb-8'>lineClamp 2</p>
        <Alert color='warning' data-testid='alert-clamp-2'>
          <AlertIcon />
          <AlertContent>
            <AlertTitle lineClamp={2}>{LONG_TITLE}</AlertTitle>
            <AlertDescription lineClamp={2}>{LONG_DESCRIPTION}</AlertDescription>
          </AlertContent>
        </Alert>
      </div>
      <div>
        <p className='sb-annotation mb-8'>no clamp</p>
        <Alert color='success' data-testid='alert-no-clamp'>
          <AlertIcon />
          <AlertContent>
            <AlertTitle>{LONG_TITLE}</AlertTitle>
            <AlertDescription>{LONG_DESCRIPTION}</AlertDescription>
          </AlertContent>
        </Alert>
      </div>
    </div>,
    <Ds.MaxLines />,
  );

/** An inline `Code` line inside the content. */
export const WithCode: Story = () =>
  side(
    <div className='flex flex-col gap-16 w-700'>
      <Alert color='destructive'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Message goes here</AlertTitle>
          <AlertDescription>Description goes here</AlertDescription>
          <div className='pt-8'>
            <Code size='s' color='destructive'>
              Optional code output
            </Code>
          </div>
        </AlertContent>
      </Alert>
      <Alert color='destructive'>
        <AlertIcon />
        <AlertContent>
          <AlertTitle>Syntax Error in Configuration</AlertTitle>
          <AlertDescription>
            An error occurred while parsing the configuration file.
          </AlertDescription>
          <div className='pt-8'>
            <Code size='s' color='destructive'>
              Error: Unexpected token at line 42, column 15
            </Code>
          </div>
        </AlertContent>
        <AlertClose />
      </Alert>
    </div>,
    <Ds.WithCode />,
  );
