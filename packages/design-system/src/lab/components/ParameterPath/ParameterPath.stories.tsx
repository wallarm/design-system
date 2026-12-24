import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
import { ParameterPath } from './index';

const DESCRIPTION = [
  'The lab ParameterPath (the behaviors `bindOverflowFit` with `from: "middle"`, and the lab Tooltip) above, today’s `ParameterPath` below, in the same state.',
  'Look and behavior are meant to be the same: a path that doesn’t fit folds to first … last, shows the full path in a tooltip, and with `expandable` opens inline.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/ParameterPath',
  component: ParameterPath,
  parameters: { layout: 'centered', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof ParameterPath>;

export default meta;

type Story = StoryFn<typeof meta>;
const label = 'text-xs text-text-secondary mb-8';
const DEEP = ['multipart', 'json_abc', 'json_doc', 'qwerty_doc', 'hash', 'formData', 'get'];
const LONG = [
  'multipart',
  'json_abc',
  'json_doc',
  'qwerty_doc',
  'hash',
  'formData',
  'session_token',
  'nested_payload',
  'get',
];

/** Select the path and copy it: the clipboard gets a filter query, not the text on screen. */
export const FullPath: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ParameterPath
        data-testid='parameter-path'
        method='POST'
        segments={['JSON', 'nginx_config']}
        encoding='BASE64'
        attack
      />
    </div>
    {/* DS: FullPath (from components/ParameterPath/ParameterPath.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ParameterPath
        data-testid='parameter-path'
        method='POST'
        segments={['JSON', 'nginx_config']}
        encoding='BASE64'
        attack
      />
    </div>
  </DS.VStack>
);

/** In 280px the middle segments fold into "…"; hover the path for all of it. */
export const DeepNestedTruncated: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div style={{ width: 280 }}>
        <ParameterPath data-testid='parameter-path' method='POST' segments={DEEP} attack />
      </div>
    </div>
    {/* DS: DeepNestedTruncated (from components/ParameterPath/ParameterPath.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div style={{ width: 280 }}>
        <DS.ParameterPath
          data-testid='parameter-path'
          method='POST'
          segments={['multipart', 'json_abc', 'json_doc', 'qwerty_doc', 'hash', 'formData', 'get']}
          attack
        />
      </div>
    </div>
  </DS.VStack>
);

/** Without `method` the path starts at its first segment. */
export const NoMethod: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <ParameterPath segments={['cookie', 'session_id']} attack />
    </div>
    {/* DS: NoMethod (from components/ParameterPath/ParameterPath.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <DS.ParameterPath segments={['cookie', 'session_id']} attack />
    </div>
  </DS.VStack>
);

/** Click the folded path, or focus it and press Enter: it opens inline; again, it folds. */
export const ExpandableTruncated: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div style={{ width: 600 }}>
        <ParameterPath
          data-testid='parameter-path'
          className='justify-center'
          method='POST'
          segments={LONG}
          attack
          expandable
        />
      </div>
    </div>
    {/* DS: ExpandableTruncated (from components/ParameterPath/ParameterPath.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div style={{ width: 600 }}>
        {/* The root is w-full (it must span the available space to measure it),
        so centering happens inside the component, not on the container. */}
        <DS.ParameterPath
          data-testid='parameter-path'
          className='justify-center'
          method='POST'
          segments={[
            'multipart',
            'json_abc',
            'json_doc',
            'qwerty_doc',
            'hash',
            'formData',
            'session_token',
            'nested_payload',
            'get',
          ]}
          attack
          expandable
        />
      </div>
    </div>
  </DS.VStack>
);

/** With room to fit, `expandable` leaves nothing behind: no "…", no cursor, no focus stop. */
export const ExpandableFitsInline: Story = () => (
  <DS.VStack gap={32} align='start'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <div style={{ width: 720, display: 'flex', justifyContent: 'center' }}>
        <ParameterPath
          data-testid='parameter-path'
          method='POST'
          segments={DEEP}
          attack
          expandable
        />
      </div>
    </div>
    {/* DS: ExpandableFitsInline (from components/ParameterPath/ParameterPath.stories.tsx) */}
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <div style={{ width: 720, display: 'flex', justifyContent: 'center' }}>
        <DS.ParameterPath
          data-testid='parameter-path'
          method='POST'
          segments={['multipart', 'json_abc', 'json_doc', 'qwerty_doc', 'hash', 'formData', 'get']}
          attack
          expandable
        />
      </div>
    </div>
  </DS.VStack>
);
