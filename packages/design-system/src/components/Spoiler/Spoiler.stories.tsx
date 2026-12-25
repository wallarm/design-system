import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Button } from '../Button';
import { Spoiler, SpoilerContent, SpoilerTrigger } from './index';
import { paragraphs } from './mocks';

const meta = {
  title: 'Data Display/Spoiler',
  component: Spoiler,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Spoiler>;
export default meta;
/** Long inline content expands in place, with a shared bottom fade. */
export const Basic: StoryFn<typeof meta> = () => (
  <Spoiler className='w-384' data-testid='spoiler'>
    <SpoilerContent>
      <div className='space-y-16'>
        {paragraphs.map(text => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </SpoilerContent>
    <SpoilerTrigger />
  </Spoiler>
);

/** Content that fits has no disclosure control or fade. */
export const ShortContent: StoryFn<typeof meta> = () => (
  <Spoiler className='w-384' data-testid='spoiler'>
    <SpoilerContent>A short description.</SpoilerContent>
    <SpoilerTrigger />
  </Spoiler>
);
ShortContent.storyName = 'Short Content';
/** A taller cut keeps more of the description visible. */
export const MaxHeight: StoryFn<typeof meta> = () => (
  <Spoiler maxHeight={220} className='w-384' data-testid='spoiler'>
    <SpoilerContent>
      <div className='space-y-16'>
        {paragraphs.map(text => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </SpoilerContent>
    <SpoilerTrigger />
  </Spoiler>
);
MaxHeight.storyName = 'Max Height';
/** Disable the fade for a hard edge. */
export const WithoutFade: StoryFn<typeof meta> = () => (
  <Spoiler fade={false} className='w-384' data-testid='spoiler'>
    <SpoilerContent>
      <div className='space-y-16'>
        {paragraphs.map(text => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </SpoilerContent>
    <SpoilerTrigger />
  </Spoiler>
);
WithoutFade.storyName = 'Without Fade';
/** Align the trigger independently of the text. */
export const TriggerAlignment: StoryFn<typeof meta> = () => (
  <div className='flex gap-24'>
    {(['start', 'center', 'end'] satisfies Array<'start' | 'center' | 'end'>).map(align => (
      <Spoiler key={align} className='w-240' data-testid={align}>
        <SpoilerContent>
          <div className='space-y-16'>
            {paragraphs.map(text => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </SpoilerContent>
        <SpoilerTrigger align={align} />
      </Spoiler>
    ))}
  </div>
);
TriggerAlignment.storyName = 'Trigger Alignment';
/** Labels can name the specific content being disclosed. */
export const CustomLabels: StoryFn<typeof meta> = () => (
  <Spoiler className='w-384' data-testid='spoiler'>
    <SpoilerContent>
      <div className='space-y-16'>
        {paragraphs.map(text => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </SpoilerContent>
    <SpoilerTrigger showLabel='Show full description' hideLabel='Hide description' />
  </Spoiler>
);
CustomLabels.storyName = 'Custom Labels';
/** The application can own the open state. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  return (
    <div className='space-y-16'>
      <Button onClick={() => setOpen(!open)}>Toggle description</Button>
      <Spoiler open={open} onOpenChange={setOpen} className='w-384' data-testid='spoiler'>
        <SpoilerContent>
          <div className='space-y-16'>
            {paragraphs.map(text => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </SpoilerContent>
        <SpoilerTrigger />
      </Spoiler>
    </div>
  );
};
/** Start with the entire description visible. */
export const DefaultOpen: StoryFn<typeof meta> = () => (
  <Spoiler defaultOpen className='w-384' data-testid='spoiler'>
    <SpoilerContent>
      <div className='space-y-16'>
        {paragraphs.map(text => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </SpoilerContent>
    <SpoilerTrigger />
  </Spoiler>
);
DefaultOpen.storyName = 'Default Open';
/** Disable the trigger itself when an application needs to block clicks. */
export const Disabled: StoryFn<typeof meta> = () => (
  <Spoiler className='w-384' data-testid='spoiler'>
    <SpoilerContent>
      <div className='space-y-16'>
        {paragraphs.map(text => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </SpoilerContent>
    <SpoilerTrigger disabled />
  </Spoiler>
);
/** Tabbing to a link below the cut reveals it automatically. */
export const WithFocusableContent: StoryFn<typeof meta> = () => (
  <Spoiler className='w-384' data-testid='spoiler'>
    <SpoilerContent>
      <div className='space-y-16'>
        {paragraphs.map(text => (
          <p key={text}>{text}</p>
        ))}
        <a href='#details' data-testid='details-link'>
          Read related details
        </a>
      </div>
    </SpoilerContent>
    <SpoilerTrigger />
  </Spoiler>
);
WithFocusableContent.storyName = 'With Focusable Content';
/** Analytics attributes reach the real disclosure button. */
export const Analytics: StoryFn<typeof meta> = () => (
  <Spoiler className='w-384' data-testid='spoiler'>
    <SpoilerContent>
      <div className='space-y-16'>
        {paragraphs.map(text => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </SpoilerContent>
    <SpoilerTrigger
      data-analytics-id='description-toggle'
      data-analytics-props='{"surface":"details"}'
    />
  </Spoiler>
);
