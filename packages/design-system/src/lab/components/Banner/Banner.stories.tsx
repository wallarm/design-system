import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Megaphone } from '../../../icons';
import * as DS from '../../../index';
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

const label = 'text-xs text-text-secondary mb-8 px-16';

/** The playground, lab above and DS below with the same args. */
export const Default: StoryFn<BannerControlArgs> = args => {
  const { variant, customIcon, description, inlineAction, actions, closable, title, text } = args;
  return (
    <DS.VStack gap={32}>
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
      {/* DS: Default (from components/Banner/Banner.stories.tsx) with args */}
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Banner variant={args.variant}>
          <DS.BannerIcon
            icon={args.customIcon ? <Megaphone size='lg' className='text-icon-brand' /> : undefined}
          />
          <DS.BannerContent>
            <DS.BannerTitle
              action={
                args.inlineAction ? <DS.BannerLink href='#'>Action</DS.BannerLink> : undefined
              }
            >
              {args.title}
            </DS.BannerTitle>
            {args.description && <DS.BannerDescription>{args.text}</DS.BannerDescription>}
          </DS.BannerContent>
          {(args.actions || args.closable) && (
            <DS.BannerControls>
              {args.actions && (
                <DS.Button variant='secondary' color='neutral' size='small'>
                  Button
                </DS.Button>
              )}
              {args.closable && <DS.BannerClose />}
            </DS.BannerControls>
          )}
        </DS.Banner>
      </div>
    </DS.VStack>
  );
};
Default.args = {
  variant: 'info',
  customIcon: false,
  description: false,
  inlineAction: false,
  actions: false,
  closable: false,
  title: 'Message goes here',
  text: 'Description goes here',
};

Default.argTypes = {
  customIcon: {
    control: 'boolean',
    description: 'Override with a custom icon',
  },
  description: { control: 'boolean', description: 'Show the description line' },
  inlineAction: {
    control: 'boolean',
    description: 'Show an inline action link in the title',
  },
  actions: { control: 'boolean', description: 'Show a trailing action button' },
  closable: { control: 'boolean', description: 'Show the close button' },
  title: { control: 'text', description: 'Title (message) text' },
  text: { control: 'text', description: 'Description text' },
};

/** Every variant: primary and secondary carry no icon of their own. */
export const AllColors: StoryFn<BannerProps> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: AllColors (from components/Banner/Banner.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div className='flex flex-col gap-16'>
        <DS.Banner variant='primary'>
          <DS.BannerContent>
            <DS.BannerTitle>Message goes here</DS.BannerTitle>
          </DS.BannerContent>
        </DS.Banner>
        <DS.Banner variant='secondary'>
          <DS.BannerContent>
            <DS.BannerTitle>Message goes here</DS.BannerTitle>
          </DS.BannerContent>
        </DS.Banner>
        <DS.Banner variant='destructive'>
          <DS.BannerIcon />
          <DS.BannerContent>
            <DS.BannerTitle>Message goes here</DS.BannerTitle>
          </DS.BannerContent>
        </DS.Banner>
        <DS.Banner variant='info'>
          <DS.BannerIcon />
          <DS.BannerContent>
            <DS.BannerTitle>Message goes here</DS.BannerTitle>
          </DS.BannerContent>
        </DS.Banner>
        <DS.Banner variant='warning'>
          <DS.BannerIcon />
          <DS.BannerContent>
            <DS.BannerTitle>Message goes here</DS.BannerTitle>
          </DS.BannerContent>
        </DS.Banner>
      </div>
    </div>
  </DS.VStack>
);

/** A description under the title. */
export const WithDescription: StoryFn<BannerProps> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithDescription (from components/Banner/Banner.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Banner variant='info'>
        <DS.BannerIcon />
        <DS.BannerContent>
          <DS.BannerTitle>Credential Stuffing Detection</DS.BannerTitle>
          <DS.BannerDescription>
            Credential Stuffing Detection requires Wallarm node version 4.10.3 or higher.
          </DS.BannerDescription>
        </DS.BannerContent>
      </DS.Banner>
    </div>
  </DS.VStack>
);

/** A BannerLink inside the title. */
export const WithInlineLink: StoryFn<BannerProps> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithInlineLink (from components/Banner/Banner.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Banner variant='warning'>
        <DS.BannerIcon />
        <DS.BannerContent>
          <DS.BannerTitle action={<DS.BannerLink href='#'>Learn more</DS.BannerLink>}>
            You have exceeded the monthly quota for your company
          </DS.BannerTitle>
        </DS.BannerContent>
      </DS.Banner>
    </div>
  </DS.VStack>
);

/** Clamped to two lines, then truncated into a tooltip. */
export const LongText: StoryFn<BannerProps> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: LongText (from components/Banner/Banner.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Banner variant='primary'>
        <DS.BannerContent>
          <DS.BannerTitle lineClamp={2}>
            Banner will render at most two lines before truncating the text. Banners address
            system-wide conditions, not individual user actions. The voice should be institutional
            and factual, even when the situation is urgent. Every word must earn its place within
            the 2-line budget, but one line is more preferred.
          </DS.BannerTitle>
        </DS.BannerContent>
        <DS.BannerControls>
          <DS.BannerClose />
        </DS.BannerControls>
      </DS.Banner>
    </div>
  </DS.VStack>
);

/** BannerIcon's `icon` overrides the variant default. */
export const CustomIcon: StoryFn<BannerProps> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: CustomIcon (from components/Banner/Banner.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Banner variant='secondary'>
        <DS.BannerIcon icon={<Megaphone size='lg' className='text-icon-brand' />} />
        <DS.BannerContent>
          <DS.BannerTitle action={<DS.BannerLink href='#'>View plans</DS.BannerLink>}>
            New features are now available on the Pro plan
          </DS.BannerTitle>
        </DS.BannerContent>
        <DS.BannerControls>
          <DS.BannerClose />
        </DS.BannerControls>
      </DS.Banner>
    </div>
  </DS.VStack>
);

/** Trailing buttons in BannerControls. */
export const WithActions: StoryFn<BannerProps> = () => (
  <DS.VStack gap={32}>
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
    {/* DS: WithActions (from components/Banner/Banner.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.Banner variant='destructive'>
        <DS.BannerIcon />
        <DS.BannerContent>
          <DS.BannerTitle>Your subscription has expired</DS.BannerTitle>
        </DS.BannerContent>
        <DS.BannerControls>
          <DS.Button variant='outline' color='neutral' size='small'>
            Dismiss
          </DS.Button>
          <DS.Button variant='outline' color='neutral' size='small'>
            Renew
          </DS.Button>
        </DS.BannerControls>
      </DS.Banner>
    </div>
  </DS.VStack>
);

/** BannerClose dismisses the banner; "Show banner" brings it back. */
export const Closable: StoryFn<BannerProps> = () => {
  const [open, setOpen] = useState(true);
  const handleShow = () => setOpen(true);
  const handleClose = () => setOpen(false);
  // DS half of Closable (components/Banner/Banner.stories.tsx), by hand: its early return is a ternary
  const [dsOpen, setDsOpen] = useState(true);
  const handleDsShow = () => setDsOpen(true);
  const handleDsClose = () => setDsOpen(false);

  return (
    <DS.VStack gap={32}>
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
        {dsOpen ? (
          <DS.Banner variant='primary'>
            <DS.BannerContent>
              <DS.BannerTitle>A new version of the dashboard is available</DS.BannerTitle>
            </DS.BannerContent>
            <DS.BannerControls>
              <DS.BannerClose onClick={handleDsClose} />
            </DS.BannerControls>
          </DS.Banner>
        ) : (
          <div className='p-16'>
            <DS.Button onClick={handleDsShow}>Show banner</DS.Button>
          </div>
        )}
      </div>
    </DS.VStack>
  );
};
