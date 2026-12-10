// Lab-only checks; the DS tests run unchanged on the twin as `*.ds.test.tsx`.
import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import * as DsStories from '../../../components/CodeSnippet/InlineCodeSnippet.stories';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabStories from './InlineCodeSnippet.stories';

describe('Look parity with components/CodeSnippet InlineCodeSnippet', () => {
  it.each(['Default', 'Sizes', 'NonCopyable', 'VariousContent'] as const)(
    '%s looks the same',
    async name => {
      const Ds = (DsStories as unknown as Record<string, FC>)[name] as FC;
      expect(await lookParity(labStory(LabStories[name]), <Ds />)).toBe('');
    },
  );
});
