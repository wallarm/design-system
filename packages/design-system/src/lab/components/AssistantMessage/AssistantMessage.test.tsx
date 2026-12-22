// The lab AssistantMessage against the DS: the same markup and look, the same public API. The DS
// unit suites run on the twin in the *.ds.test files, the analytics suite in
// AssistantMessage.analytics.test.

import { describe, expect, it } from '@rstest/core';
import * as DsIndex from '../../../components/AssistantMessage';
import {
  HOSTILE,
  STREAMING_SNAPSHOTS,
  WALLY_ANSWER,
} from '../../../components/AssistantMessage/mocks';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import * as LabIndex from './index';

type Index = typeof LabIndex | typeof DsIndex;

// The lab CodeSnippet's parity options (CodeSnippet.test.tsx): the lab ScrollArea and Button. The
// link pairs with the DS one as `button`: the lab Link's kernel owns the slot (Banner precedent).
const CLIP = '[&:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip';
const area = scrollAreaParity();
const PARITY = {
  aliases: { 'tooltip-trigger': 'button', 'assistant-message-markdown-link': 'button' },
  classAliases: {
    ...area.classAliases,
    '[&_[data-part=viewport]:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip': '',
  },
  labOnlyClasses: {
    ...area.labOnlyClasses,
    'scroll-area-viewport': `${area.labOnlyClasses['scroll-area-viewport']} ${CLIP}`,
    button: (el: Element) =>
      [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
  },
  ignoreAttrs: {
    'scroll-area-corner': ['data-state'],
    button: ['data-disabled', 'aria-disabled'],
  },
};

const markdown = (
  { AssistantMessage, AssistantMessageContent, AssistantMessageMarkdown }: Index,
  text: string,
  streaming = false,
) => (
  <AssistantMessage data-testid='m'>
    <AssistantMessageContent>
      <AssistantMessageMarkdown text={text} streaming={streaming} />
    </AssistantMessageContent>
  </AssistantMessage>
);

const parts = ({ AssistantMessage, AssistantMessageError, AssistantMessageLoader }: Index) => (
  <AssistantMessage data-testid='m' aria-busy>
    <AssistantMessageLoader />
    <AssistantMessageError action={<button type='button'>Retry</button>}>
      The connection was lost.
    </AssistantMessageError>
  </AssistantMessage>
);

const chainOfThought = ({ AssistantMessageMarkdown }: Index) => (
  <div data-testid='cot'>
    <AssistantMessageMarkdown
      variant='chain-of-thought'
      text={'Check `rule_id: 1042` in the [guide](https://docs.wallarm.com).'}
    />
  </div>
);

describe('look parity with components/AssistantMessage', () => {
  it('the full markdown answer', async () => {
    expect(
      await lookParity(markdown(LabIndex, WALLY_ANSWER), markdown(DsIndex, WALLY_ANSWER), PARITY),
    ).toBe('');
  });

  it.each(Object.entries(STREAMING_SNAPSHOTS))('streaming snapshot %s', async (_, text) => {
    expect(
      await lookParity(markdown(LabIndex, text, true), markdown(DsIndex, text, true), PARITY),
    ).toBe('');
  });

  it('hostile markdown', async () => {
    expect(await lookParity(markdown(LabIndex, HOSTILE), markdown(DsIndex, HOSTILE), PARITY)).toBe(
      '',
    );
  });

  it('the chain-of-thought variant', async () => {
    expect(await lookParity(chainOfThought(LabIndex), chainOfThought(DsIndex), PARITY)).toBe('');
  });

  it('the loader and the error', async () => {
    expect(await lookParity(parts(LabIndex), parts(DsIndex), PARITY)).toBe('');
  });
});

describe('Public API', () => {
  it('has the DS exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('re-exports the plain parts', () => {
    expect(LabIndex.AssistantMessage).toBe(DsIndex.AssistantMessage);
    expect(LabIndex.AssistantMessageContent).toBe(DsIndex.AssistantMessageContent);
    expect(LabIndex.AssistantMessageError).toBe(DsIndex.AssistantMessageError);
    expect(LabIndex.AssistantMessageLoader).toBe(DsIndex.AssistantMessageLoader);
    expect(LabIndex.AssistantMessageMarkdownTable).toBe(DsIndex.AssistantMessageMarkdownTable);
  });
});
