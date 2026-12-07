import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { InlineEdit, InlineEditInput, InlineEditPreview } from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/InlineEdit',
  component: InlineEdit,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Text that turns into a field on press. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes, on a primitive of its own. A click or Enter opens the field with the text selected; Enter or blur saves through `onValueChange(value, details)`, Escape cancels. Focus returns to the text after Enter or Escape, not after a blur.',
      },
    },
  },
} satisfies Meta<typeof InlineEdit>;

export default meta;

/** Use to rename an object in place, such as a project title on its detail page. */
export const Basic: StoryFn<typeof meta> = () => {
  const [name, setName] = useState('Production API');
  const handleValueChange = (value: string) => setName(value);
  return (
    <div className='flex flex-col gap-12'>
      <div className='flex items-center gap-8'>
        <span className='text-sm text-text-secondary'>Project</span>
        <InlineEdit
          aria-label='Project name'
          value={name}
          onValueChange={handleValueChange}
          data-testid='inline-edit'
        >
          <InlineEditPreview placeholder='Add a name' />
          <InlineEditInput />
        </InlineEdit>
      </div>
      <p className='text-sm text-text-secondary' data-testid='inline-edit--saved'>
        Saved: {name}
      </p>
    </div>
  );
};

/** An empty value shows the preview's `placeholder` in a secondary color. */
export const Placeholder: StoryFn<typeof meta> = () => (
  <InlineEdit aria-label='Description' defaultValue='' data-testid='inline-edit'>
    <InlineEditPreview placeholder='Add a description' />
    <InlineEditInput />
  </InlineEdit>
);

/** `disabled` sets `aria-disabled` on the text; it never opens the field. */
export const Disabled: StoryFn<typeof meta> = () => (
  <InlineEdit
    aria-label='Project name'
    defaultValue='Production API'
    disabled
    data-testid='inline-edit'
  >
    <InlineEditPreview />
    <InlineEditInput />
  </InlineEdit>
);
