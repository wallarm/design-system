// Lab-only checks; the DS tests run unchanged on the twin as `*.ds.test.tsx`.
import { describe, expect, it } from '@rstest/core';

import * as DsStories from '../../../components/CodeSnippet/InlineCodeSnippet.stories';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabStories from './InlineCodeSnippet.stories';

describe('Look parity with components/CodeSnippet InlineCodeSnippet', () => {
  it.each(['Default', 'Sizes', 'NonCopyable', 'VariousContent'] as const)(
    '%s looks the same',
    async name => {
      const Ds = storyComponent(DsStories, name);
      expect(await lookParity(labStory(Reflect.get(LabStories, name)), <Ds />)).toBe('');
    },
  );
});
