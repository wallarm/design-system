import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/Banner/Banner.stories';
import { VStack } from '../../../components/Stack';
import { Megaphone } from '../../../icons';
import { Button } from '../Button';
import {
  Banner,
  BannerClose,
  BannerContent,
  BannerControls,
  BannerDescription,
  BannerIcon,
  BannerLink,
  type BannerProps,
  BannerTitle,
} from './index';

const DESCRIPTION = [
  'The lab Banner above, the DS `Banner` story below.',
  'The root, BannerContent, BannerControls and BannerIcon are the DS files (no Ark); BannerClose is on the lab Button and Tooltip, BannerTitle and BannerDescription on the lab OverflowTooltip, BannerLink on the lab Link.',
  'Same markup, classes and props.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Banner',
  component: Banner,
  subcomponents: {
    BannerClose,
    BannerContent,
    BannerControls,
    BannerDescription,
    BannerIcon,
    BannerLink,
    BannerTitle,
  },
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: DESCRIPTION } },
  },
  argTypes: {
    variant: {
      control: { type: 'select' },
      options: ['primary', 'secondary', 'destructive', 'info', 'warning'],
      description: 'Visual variant of the banner',
    },
  },
} satisfies Meta<typeof Banner>;

export default meta;

interface BannerControlArgs extends BannerProps {
  customIcon: boolean;
  description: boolean;
  inlineAction: boolean;
  actions: boolean;
  closable: boolean;
  title: string;
  text: string;
}

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<
  Exclude<keyof typeof DsStories, 'default' | 'Default'>,
  FC
> & { Default: FC<BannerControlArgs> };

const label = 'text-xs text-text-secondary mb-8 px-16';

/** The playground, lab above and DS below with the same args. */
export const Default: StoryFn<BannerControlArgs> = args => {
  const { variant, customIcon, description, inlineAction, actions, closable, title, text } = args;
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Banner variant={variant} data-testid='banner'>
          <BannerIcon
            icon={customIcon ? <Megaphone size='lg' className='text-icon-brand' /> : undefined}
          />
          <BannerContent>
            <BannerTitle
              action={inlineAction ? <BannerLink href='#'>Action</BannerLink> : undefined}
            >
              {title}
            </BannerTitle>
            {description && <BannerDescription>{text}</BannerDescription>}
          </BannerContent>
          {(actions || closable) && (
            <BannerControls>
              {actions && (
                <Button variant='secondary' color='neutral' size='small'>
                  Button
                </Button>
              )}
              {closable && <BannerClose />}
            </BannerControls>
          )}
        </Banner>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Default {...args} />
      </div>
    </VStack>
  );
};
Default.args = DsStories.Default.args;
Default.argTypes = DsStories.Default.argTypes;

/** Every variant: primary and secondary carry no icon of their own. */
export const AllColors: StoryFn<BannerProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div className='flex flex-col gap-16'>
        <Banner variant='primary' data-testid='banner-primary'>
          <BannerContent>
            <BannerTitle>Message goes here</BannerTitle>
          </BannerContent>
        </Banner>
        <Banner variant='secondary' data-testid='banner-secondary'>
          <BannerContent>
            <BannerTitle>Message goes here</BannerTitle>
          </BannerContent>
        </Banner>
        <Banner variant='destructive' data-testid='banner-destructive'>
          <BannerIcon />
          <BannerContent>
            <BannerTitle>Message goes here</BannerTitle>
          </BannerContent>
        </Banner>
        <Banner variant='info' data-testid='banner-info'>
          <BannerIcon />
          <BannerContent>
            <BannerTitle>Message goes here</BannerTitle>
          </BannerContent>
        </Banner>
        <Banner variant='warning' data-testid='banner-warning'>
          <BannerIcon />
          <BannerContent>
            <BannerTitle>Message goes here</BannerTitle>
          </BannerContent>
        </Banner>
      </div>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.AllColors />
    </div>
  </VStack>
);

/** A description under the title. */
export const WithDescription: StoryFn<BannerProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Banner variant='info' data-testid='banner'>
        <BannerIcon />
        <BannerContent>
          <BannerTitle>Credential Stuffing Detection</BannerTitle>
          <BannerDescription>
            Credential Stuffing Detection requires Wallarm node version 4.10.3 or higher.
          </BannerDescription>
        </BannerContent>
      </Banner>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithDescription />
    </div>
  </VStack>
);

/** A BannerLink inside the title. */
export const WithInlineLink: StoryFn<BannerProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Banner variant='warning' data-testid='banner'>
        <BannerIcon />
        <BannerContent>
          <BannerTitle action={<BannerLink href='#'>Learn more</BannerLink>}>
            You have exceeded the monthly quota for your company
          </BannerTitle>
        </BannerContent>
      </Banner>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithInlineLink />
    </div>
  </VStack>
);

/** Clamped to two lines, then truncated into a tooltip. */
export const LongText: StoryFn<BannerProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Banner variant='primary' data-testid='banner'>
        <BannerContent>
          <BannerTitle lineClamp={2}>
            Banner will render at most two lines before truncating the text. Banners address
            system-wide conditions, not individual user actions. The voice should be institutional
            and factual, even when the situation is urgent. Every word must earn its place within
            the 2-line budget, but one line is more preferred.
          </BannerTitle>
        </BannerContent>
        <BannerControls>
          <BannerClose />
        </BannerControls>
      </Banner>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.LongText />
    </div>
  </VStack>
);

/** BannerIcon's `icon` overrides the variant default. */
export const CustomIcon: StoryFn<BannerProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Banner variant='secondary' data-testid='banner'>
        <BannerIcon icon={<Megaphone size='lg' className='text-icon-brand' />} />
        <BannerContent>
          <BannerTitle action={<BannerLink href='#'>View plans</BannerLink>}>
            New features are now available on the Pro plan
          </BannerTitle>
        </BannerContent>
        <BannerControls>
          <BannerClose />
        </BannerControls>
      </Banner>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.CustomIcon />
    </div>
  </VStack>
);

/** Trailing buttons in BannerControls. */
export const WithActions: StoryFn<BannerProps> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <Banner variant='destructive' data-testid='banner'>
        <BannerIcon />
        <BannerContent>
          <BannerTitle>Your subscription has expired</BannerTitle>
        </BannerContent>
        <BannerControls>
          <Button variant='outline' color='neutral' size='small' data-testid='banner-dismiss'>
            Dismiss
          </Button>
          <Button variant='outline' color='neutral' size='small' data-testid='banner-renew'>
            Renew
          </Button>
        </BannerControls>
      </Banner>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.WithActions />
    </div>
  </VStack>
);

/** BannerClose dismisses the banner; "Show banner" brings it back. */
export const Closable: StoryFn<BannerProps> = () => {
  const [open, setOpen] = useState(true);
  const handleShow = () => setOpen(true);
  const handleClose = () => setOpen(false);

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        {open ? (
          <Banner variant='primary' data-testid='banner'>
            <BannerContent>
              <BannerTitle>A new version of the dashboard is available</BannerTitle>
            </BannerContent>
            <BannerControls>
              <BannerClose onClick={handleClose} />
            </BannerControls>
          </Banner>
        ) : (
          <div className='p-16'>
            <Button onClick={handleShow} data-testid='banner-show'>
              Show banner
            </Button>
          </div>
        )}
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Closable />
      </div>
    </VStack>
  );
};
