// The lab ApprovalCard (the DS component, re-exported) against the DS: the same markup and look, the
// same public API. The DS unit suite runs on the twin in ApprovalCard.ds.test, the analytics suite
// in ApprovalCard.analytics.test.

import { describe, expect, it } from '@rstest/core';

import * as DsIndex from '../../../components/ApprovalCard';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { ApprovalCard, ApprovalCardActions, ApprovalCardContent } from './index';

describe('look parity with components/ApprovalCard', () => {
  it.each(['pending', 'approved', 'rejected'] as const)('a %s card', async status => {
    expect(
      await lookParity(
        <ApprovalCard data-testid='ac' status={status}>
          <ApprovalCardContent>Add 203.0.113.42 to the denylist</ApprovalCardContent>
          <ApprovalCardActions>
            <button type='button'>Reject</button>
          </ApprovalCardActions>
        </ApprovalCard>,
        <DsIndex.ApprovalCard data-testid='ac' status={status}>
          <DsIndex.ApprovalCardContent>
            Add 203.0.113.42 to the denylist
          </DsIndex.ApprovalCardContent>
          <DsIndex.ApprovalCardActions>
            <button type='button'>Reject</button>
          </DsIndex.ApprovalCardActions>
        </DsIndex.ApprovalCard>,
      ),
    ).toBe('');
  });
});

describe('Public API', () => {
  it('is the DS component', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.ApprovalCard).toBe(DsIndex.ApprovalCard);
    expect(LabIndex.ApprovalCardContent).toBe(DsIndex.ApprovalCardContent);
    expect(LabIndex.ApprovalCardActions).toBe(DsIndex.ApprovalCardActions);
  });
});
