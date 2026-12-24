// The lab EmptyState (the DS parts re-exported, EmptyStateLink on the lab Link): the same look per
// type and slot, the test-id cascade, consumer attributes and refs on each part, the lab Link fix
// on EmptyStateLink, and the same public API as components/EmptyState. The DS e2e spec is
// screenshots only, so there are no behavior scenarios.

import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/EmptyState';
import { Shapes } from '../../../icons';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as Stories from './EmptyState.stories';
import * as LabIndex from './index';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateIllustration,
  EmptyStateLink,
  EmptyStateMessage,
  type EmptyStateProps,
  EmptyStateTitle,
  type EmptyStateType,
} from './index';

const full = (type: EmptyStateType) => (
  <EmptyState type={type} data-testid='empty'>
    <EmptyStateIllustration>
      <Shapes />
    </EmptyStateIllustration>
    <EmptyStateMessage>
      <EmptyStateTitle>Title</EmptyStateTitle>
      <EmptyStateDescription>Description</EmptyStateDescription>
    </EmptyStateMessage>
    <EmptyStateActions>
      <span>Action</span>
    </EmptyStateActions>
    <EmptyStateLink href='/docs'>Link</EmptyStateLink>
  </EmptyState>
);

const dsFull = (type: EmptyStateType) => (
  <DsIndex.EmptyState type={type} data-testid='empty'>
    <DsIndex.EmptyStateIllustration>
      <Shapes />
    </DsIndex.EmptyStateIllustration>
    <DsIndex.EmptyStateMessage>
      <DsIndex.EmptyStateTitle>Title</DsIndex.EmptyStateTitle>
      <DsIndex.EmptyStateDescription>Description</DsIndex.EmptyStateDescription>
    </DsIndex.EmptyStateMessage>
    <DsIndex.EmptyStateActions>
      <span>Action</span>
    </DsIndex.EmptyStateActions>
    <DsIndex.EmptyStateLink href='/docs'>Link</DsIndex.EmptyStateLink>
  </DsIndex.EmptyState>
);

// The lab Link's kernel owns the root's data-slot (`button`), so the DS `empty-state-link` slot pairs
// with it (MIGRATION.md → empty-state-api #1); `data-disabled` is the primitive's, no class reads it.
const parity = {
  aliases: { 'empty-state-link': 'button' },
  ignoreAttrs: { button: ['data-disabled'] },
};

describe('look parity with components/EmptyState', () => {
  for (const type of ['collection-empty', 'no-results'] as const) {
    it(type, async () => {
      expect(await lookParity(full(type), dsFull(type), parity)).toBe('');
    });
  }

  it('a disabled link', async () => {
    expect(
      await lookParity(
        <EmptyStateLink href='/docs' disabled>
          Link
        </EmptyStateLink>,
        <DsIndex.EmptyStateLink href='/docs' disabled>
          Link
        </DsIndex.EmptyStateLink>,
        parity,
      ),
    ).toBe('');
  });
});

describe('EmptyState', () => {
  it('cascades the test id to every slot', () => {
    render(full('collection-empty'));
    const root = screen.getByTestId('empty');
    expect(root).toHaveAttribute('role', 'status');
    expect(root).toHaveAttribute('data-slot', 'empty-state');
    for (const slot of ['illustration', 'message', 'title', 'description', 'actions']) {
      expect(screen.getByTestId(`empty--${slot}`)).toHaveAttribute(
        'data-slot',
        `empty-state-${slot}`,
      );
    }
    // The lab Link's kernel stamps its own slot (empty-state-api #1).
    expect(screen.getByTestId('empty--link')).toHaveAttribute('data-slot', 'button');
    expect(screen.getByTestId('empty--link').tagName).toBe('A');
    expect(screen.getByTestId('empty--link')).toHaveClass('text-sm');
  });

  it('renders no derived test ids without a root one', () => {
    const { container } = render(
      <EmptyState>
        <EmptyStateMessage>
          <EmptyStateTitle>Title</EmptyStateTitle>
        </EmptyStateMessage>
        <EmptyStateLink href='/docs'>Link</EmptyStateLink>
      </EmptyState>,
    );
    expect(container.querySelector('[data-testid]')).toBeNull();
  });

  it('forwards consumer attributes and ref to the root and the link', () => {
    let node: HTMLDivElement | null = null;
    const ref = (el: HTMLDivElement | null) => {
      node = el;
    };
    const onClick = rs.fn();
    render(
      <EmptyState ref={ref} id='no-apis' data-analytics-id='EMPTY_APIS' data-testid='empty'>
        <EmptyStateLink href='/docs' data-analytics-id='EMPTY_APIS_DOCS' onClick={onClick}>
          Learn more
        </EmptyStateLink>
      </EmptyState>,
    );
    const root = screen.getByTestId('empty');
    expect(root).toHaveAttribute('id', 'no-apis');
    expect(root).toHaveAttribute('data-analytics-id', 'EMPTY_APIS');
    expect(node).toBe(root);
    const link = screen.getByTestId('empty--link');
    expect(link).toHaveAttribute('data-analytics-id', 'EMPTY_APIS_DOCS');
    fireEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('a disabled link runs no onClick and no longer navigates (link-api #1)', () => {
    const onClick = rs.fn();
    render(
      <EmptyState data-testid='empty'>
        <EmptyStateLink href='/docs' disabled onClick={onClick}>
          Learn more
        </EmptyStateLink>
      </EmptyState>,
    );
    const link = screen.getByTestId('empty--link');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(fireEvent.click(link)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('the stories render the lab half with lab buttons and an empty lab select', () => {
    renderStory(Stories.CollectionEmpty, Stories.CollectionEmpty.args);
    expect(screen.getByTestId('empty-state--title')).toHaveTextContent('Title text goes here');
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('NoResultsExamples has the compact state and the empty select trigger', () => {
    renderStory(Stories.NoResultsExamples);
    expect(screen.getByTestId('empty-state')).toHaveClass('w-[240px]');
    expect(screen.getByTestId('empty-select-button')).toHaveTextContent('Select');
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.EmptyState).toBe(DsIndex.EmptyState);
    expect(LabIndex.EmptyStateTitle).toBe(DsIndex.EmptyStateTitle);
    const same: Equals<EmptyStateProps, DsIndex.EmptyStateProps> = true;
    expect(same).toBe(true);
  });
});
