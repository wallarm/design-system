// The lab UserMessage (the DS component, re-exported) against the DS: the same markup and look, the
// same public API. The DS unit suite runs on the twin in UserMessage.ds.test.

import { afterEach, describe, expect, it, rs } from '@rstest/core';

import * as DsIndex from '../../../components/UserMessage';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import {
  UserMessage,
  UserMessageBubble,
  type UserMessageBubbleProps,
  type UserMessageProps,
  UserMessageShowMore,
  type UserMessageShowMoreProps,
} from './index';

afterEach(() => {
  rs.restoreAllMocks();
});

describe('look parity with components/UserMessage', () => {
  it('a message that fits', async () => {
    expect(
      await lookParity(
        <UserMessage data-testid='msg'>
          <UserMessageBubble>Hi</UserMessageBubble>
        </UserMessage>,
        <DsIndex.UserMessage data-testid='msg'>
          <DsIndex.UserMessageBubble>Hi</DsIndex.UserMessageBubble>
        </DsIndex.UserMessage>,
      ),
    ).toBe('');
  });

  it('an overflowing message with a custom toggle', async () => {
    rs.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(400);
    rs.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(220);
    expect(
      await lookParity(
        <UserMessage data-testid='msg'>
          <UserMessageBubble showMore={<UserMessageShowMore showMoreLabel='Expand' />}>
            Long
          </UserMessageBubble>
        </UserMessage>,
        <DsIndex.UserMessage data-testid='msg'>
          <DsIndex.UserMessageBubble
            showMore={<DsIndex.UserMessageShowMore showMoreLabel='Expand' />}
          >
            Long
          </DsIndex.UserMessageBubble>
        </DsIndex.UserMessage>,
      ),
    ).toBe('');
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    const root: Equals<UserMessageProps, DsIndex.UserMessageProps> = true;
    const bubble: Equals<UserMessageBubbleProps, DsIndex.UserMessageBubbleProps> = true;
    const toggle: Equals<UserMessageShowMoreProps, DsIndex.UserMessageShowMoreProps> = true;
    expect([root, bubble, toggle]).toEqual([true, true, true]);
  });
});
