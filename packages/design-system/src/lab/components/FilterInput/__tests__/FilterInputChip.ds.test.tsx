// The DS oracle: components/FilterInput/__tests__/FilterInputChip.test.tsx, unchanged but for the import lines and its casts, run on the lab twin.
// Other edits: the chip's `error` prop is `invalidSegment` on the twin (MIGRATION.md `filter-input-api` #2), renamed
// in the five renders that pass it; `pair.error` and the context's `error` are unchanged.
import type { ReactNode } from 'react';
import { createRef } from 'react';
import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { TestIdProvider } from '../../../../utils/testId';
import { defined } from '../../../testing/dom';
import { FilterInputProvider } from '../FilterInputContext/FilterInputProvider';
import type { FilterInputContextValue } from '../FilterInputContext/types';
import { FilterInputChip, FilterInputConnectorChip } from '../FilterInputField';
import { EditingProvider } from '../FilterInputField/FilterInputChip/context/EditingContext';

const mockContextValue: FilterInputContextValue = {
  chips: [],
  buildingChipData: null,
  buildingChipRef: createRef(),
  inputText: '',
  inputRef: createRef(),
  placeholder: '',
  error: false,
  showKeyboardHint: false,
  menuOpen: false,
  insertIndex: 0,
  insertAfterConnector: false,
  onInputChange: rs.fn(),
  onInputKeyDown: rs.fn(),
  onInputClick: rs.fn(),
  onAreaClick: rs.fn(),
  onGapClick: rs.fn(),
  onChipClick: rs.fn(),
  onPairChipClick: rs.fn(),
  onBuildingChipClick: rs.fn(),
  onSwitchEditSegment: rs.fn(() => false),
  onRemoveEditingChip: rs.fn(),
  onConnectorChange: rs.fn(),
  onChipRemove: rs.fn(),
  onClear: rs.fn(),
  editingChipId: null,
  editingSegment: null,
  editingSide: 0,
  segmentFilterText: '',
  onSegmentFilterChange: rs.fn(),
  onCancelSegmentEdit: rs.fn(),
  onCustomValueCommit: rs.fn(),
  onCustomAttributeCommit: rs.fn(),
  onCustomOperatorCommit: rs.fn(),
  menuRef: createRef(),
  closeAutocompleteMenu: rs.fn(),
  registerChipRef: rs.fn(),
  segmentAttributeInputRef: createRef(),
  segmentOperatorInputRef: createRef(),
  segmentValueInputRef: createRef(),
};

const FilterInputWrapper = ({ children }: { children: ReactNode }) => (
  <FilterInputProvider value={mockContextValue}>
    <TestIdProvider value='fi'>{children}</TestIdProvider>
  </FilterInputProvider>
);

describe('FilterInputChip', () => {
  it('renders chip with attribute, operator, and value', () => {
    render(<FilterInputChip attribute='IP Address' operator='is' value='192.168.1.1' />);

    expect(screen.getByText('IP Address')).toBeInTheDocument();
    expect(screen.getByText('is')).toBeInTheDocument();
    expect(screen.getByText('192.168.1.1')).toBeInTheDocument();
  });

  it('renders chip with only attribute', () => {
    render(<FilterInputChip attribute='Country' />);

    expect(screen.getByText('Country')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(<FilterInputChip data-testid='chip' attribute='Test' className='custom-class' />);

    const chip = screen.queryByTestId('chip');
    expect(chip).toHaveClass('custom-class');
  });

  it('renders delete button when onRemove is provided', () => {
    const onRemove = rs.fn();
    render(<FilterInputChip attribute='Test' onRemove={onRemove} />);
    const deleteButton = screen.getByRole('button', { name: /remove filter/i });
    expect(deleteButton).toBeInTheDocument();
  });

  it('calls onRemove when delete button is clicked', async () => {
    const user = userEvent.setup();
    const onRemove = rs.fn();
    render(<FilterInputChip attribute='Test' onRemove={onRemove} />);
    const deleteButton = screen.getByRole('button', { name: /remove filter/i });
    await user.click(deleteButton);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  // The delete button is opacity-0 but overlays the chip's right edge and the
  // field area next to it. Without pointer-events gating it silently eats clicks
  // meant for the chip/input and deletes the chip (AS-1179).
  it('does not capture pointer events while hidden (only on hover/focus)', () => {
    const onRemove = rs.fn();
    render(<FilterInputChip attribute='Test' onRemove={onRemove} />);
    const deleteButton = screen.getByRole('button', { name: /remove filter/i });
    expect(deleteButton.className).toContain('pointer-events-none');
    expect(deleteButton.className).toContain('group-hover/chip:pointer-events-auto');
    expect(deleteButton.className).toContain('focus:pointer-events-auto');
  });

  it('does not show delete button when onRemove is not provided', async () => {
    const user = userEvent.setup();

    render(<FilterInputChip data-testid='chip' attribute='Test' />);

    const chip = screen.queryByTestId('chip');
    await user.hover(defined(chip));

    const deleteButton = screen.queryByRole('button', { name: /remove filter/i });
    expect(deleteButton).not.toBeInTheDocument();
  });

  describe('error state', () => {
    it('applies error styling when error is true', () => {
      render(<FilterInputChip data-testid='chip' attribute='Test' invalidSegment={true} />);

      const chip = screen.queryByTestId('chip');
      expect(chip).toHaveClass('bg-bg-light-danger', 'border-border-danger');
    });

    it('applies normal styling when error is false', () => {
      render(<FilterInputChip data-testid='chip' attribute='Test' invalidSegment={false} />);

      const chip = screen.queryByTestId('chip');
      expect(chip).toHaveClass('bg-badge-badge-bg', 'border-border-primary');
    });

    // An errored chip is red when idle, but while the user is editing it (fixing
    // it) the red is suppressed so editing reads cleanly (AS-1179).
    it('suppresses error styling while the chip is being edited', () => {
      const { rerender } = render(
        <FilterInputChip
          data-testid='chip'
          chipId='chip-0'
          attribute='Status'
          operator='is'
          value=''
          invalidSegment='value'
        />,
      );
      const chip = () => screen.queryByTestId('chip');
      expect(chip()).toHaveClass('border-border-danger');

      rerender(
        <EditingProvider
          editingChipId='chip-0'
          editingSegment='value'
          editingSide={0}
          segmentFilterText=''
          onSegmentFilterChange={() => {}}
          onSegmentEditKeyDown={() => {}}
          onSegmentEditBlur={() => {}}
        >
          <FilterInputChip
            data-testid='chip'
            chipId='chip-0'
            attribute='Status'
            operator='is'
            value=''
            invalidSegment='value'
          />
        </EditingProvider>,
      );
      expect(chip()).not.toHaveClass('border-border-danger');
    });
  });

  describe('accessibility', () => {
    it('has correct aria-label for delete button', () => {
      const onRemove = rs.fn();
      render(<FilterInputChip attribute='Test' onRemove={onRemove} />);
      const deleteButton = screen.getByRole('button', { name: /remove filter/i });
      expect(deleteButton).toHaveAttribute('aria-label', 'Remove filter');
    });
  });
});

describe('FilterInputConnectorChip', () => {
  it('renders AND text', () => {
    render(<FilterInputConnectorChip variant='and' chipId='c-1' onChange={rs.fn()} />, {
      wrapper: FilterInputWrapper,
    });
    expect(screen.getByText('AND')).toBeInTheDocument();
  });

  it('renders OR text', () => {
    render(<FilterInputConnectorChip variant='or' chipId='c-1' onChange={rs.fn()} />, {
      wrapper: FilterInputWrapper,
    });
    expect(screen.getByText('OR')).toBeInTheDocument();
  });

  it('applies normal styling', () => {
    render(<FilterInputConnectorChip variant='and' chipId='c-1' onChange={rs.fn()} />, {
      wrapper: FilterInputWrapper,
    });
    const chip = screen.queryByTestId('fi--connector-chip');
    expect(chip).toHaveClass('bg-badge-badge-bg', 'border-border-primary');
  });
});

describe('FilterInputChip building mode', () => {
  it('renders with only attribute', () => {
    render(<FilterInputChip building attribute='IP Address' />);
    expect(screen.getByText('IP Address')).toBeInTheDocument();
  });

  it('renders with attribute and operator', () => {
    render(<FilterInputChip building attribute='IP Address' operator='is' />);
    expect(screen.getByText('IP Address')).toBeInTheDocument();
    expect(screen.getByText('is')).toBeInTheDocument();
  });

  it('renders with attribute, operator, and value', () => {
    render(<FilterInputChip building attribute='IP Address' operator='is' value='192.168.1.1' />);
    expect(screen.getByText('IP Address')).toBeInTheDocument();
    expect(screen.getByText('is')).toBeInTheDocument();
    expect(screen.getByText('192.168.1.1')).toBeInTheDocument();
  });

  it('does not have hover/remove functionality', () => {
    render(<FilterInputChip data-testid='chip' building attribute='Test' />);
    const chip = screen.queryByTestId('chip');
    fireEvent.mouseEnter(defined(chip));

    const deleteButton = screen.queryByRole('button', { name: /remove filter/i });
    expect(deleteButton).not.toBeInTheDocument();
  });

  describe('paired chip (AS-1160)', () => {
    it('renders the second triplet and a ; separator', () => {
      render(
        <FilterInputChip
          attribute='Context Param'
          operator='is'
          value='xxx'
          pair={{ attribute: 'Value', operator: 'is', value: 'yyy' }}
        />,
      );
      expect(screen.getByText('Context Param')).toBeInTheDocument();
      expect(screen.getByText('xxx')).toBeInTheDocument();
      expect(screen.getByText('Value')).toBeInTheDocument();
      expect(screen.getByText('yyy')).toBeInTheDocument();
      expect(screen.getByText(';')).toBeInTheDocument();
    });

    it('lifts the cap on a standalone chip and caps a paired chip at 500px (AS-1064)', () => {
      const { rerender } = render(
        <FilterInputChip
          data-testid='chip'
          attribute='Context Param'
          operator='is'
          value='header'
        />,
      );
      const chip = () => screen.queryByTestId('chip');
      // Standalone: the chip grows (the value segment carries the 500px cap).
      expect(chip()?.style.maxWidth).toBe('none');

      rerender(
        <FilterInputChip
          data-testid='chip'
          attribute='Context Param'
          operator='is'
          value='header'
          pair={{ attribute: 'Value', operator: 'is', value: 'x' }}
        />,
      );
      // Paired: the whole chip is capped, its two values share the width.
      expect(chip()?.style.maxWidth).toBe('500px');
    });

    it('caps the base value in a paired chip so a long key cannot hog the row (AS-1179)', () => {
      render(
        <FilterInputChip
          data-testid='chip'
          attribute='Context Param'
          operator='is'
          value='averylongcontextparameterkey'
          pair={{ attribute: 'Value', operator: 'is', value: 'x' }}
        />,
      );
      // The first value segment is the base "key"; it is capped at 90px max and sizes
      // to content, shrinking when space is tight so all segments remain visible.
      const baseValue = screen.getAllByTestId('chip--value')[0];
      expect(baseValue?.className).toContain('max-w-[90px]');
      expect(baseValue?.className).toContain('shrink');
    });

    it('makes the fixed "Value" label clickable and resumes at the first missing pair segment (AS-1179/AS-1192)', async () => {
      const user = userEvent.setup();
      const onPairSegmentClick = rs.fn();
      const { rerender } = render(
        <FilterInputChip
          data-testid='chip'
          attribute='Context Param'
          operator='is'
          value='header'
          pair={{ attribute: 'Value', value: '', error: 'value' }}
          onPairSegmentClick={onPairSegmentClick}
        />,
      );
      // Second attribute segment = the paired "Value" label. With its operator/
      // value segments empty (unclickable), it must itself be interactive so the
      // user can resume the second part.
      const pairAttr = () => defined(screen.getAllByTestId('chip--attribute')[1]);
      expect(pairAttr()).toHaveAttribute('role', 'button');
      // No pair operator yet → resume at the operator, not the value (AS-1192).
      await user.click(pairAttr());
      expect(onPairSegmentClick).toHaveBeenLastCalledWith('operator', expect.anything());

      // Operator chosen but value still missing → resume at the value (AS-1179).
      rerender(
        <FilterInputChip
          data-testid='chip'
          attribute='Context Param'
          operator='is'
          value='header'
          pair={{ attribute: 'Value', operator: 'is', value: '', error: 'value' }}
          onPairSegmentClick={onPairSegmentClick}
        />,
      );
      await user.click(pairAttr());
      expect(onPairSegmentClick).toHaveBeenLastCalledWith('value', expect.anything());

      // A complete pair keeps the label non-interactive.
      rerender(
        <FilterInputChip
          data-testid='chip'
          attribute='Context Param'
          operator='is'
          value='header'
          pair={{ attribute: 'Value', operator: 'is', value: 'yyy' }}
          onPairSegmentClick={onPairSegmentClick}
        />,
      );
      expect(pairAttr()).not.toHaveAttribute('role', 'button');
    });

    it('renders the whole chip as errored when only the paired triplet errors (AS-1179)', () => {
      render(
        <FilterInputChip
          data-testid='chip'
          attribute='Context Param'
          operator='is'
          value='xxx'
          pair={{ attribute: 'Value', operator: 'is', value: '', error: 'value' }}
        />,
      );
      const chip = screen.queryByTestId('chip');
      // Container reflects the pair error even though the base triplet is valid.
      expect(chip?.className).toContain('border-border-danger');
    });

    it('renders a clickable value placeholder for an incomplete standalone chip (AS-1192)', async () => {
      // An empty required value on a standalone chip otherwise has no segment, so
      // the trailing × sits where the user clicks to fill it, deleting the chip.
      // A placeholder value segment must render and be clickable to resume entry.
      const user = userEvent.setup();
      const onSegmentClick = rs.fn();
      render(
        <FilterInputChip
          data-testid='chip'
          attribute='Application ID'
          operator='is'
          value=''
          invalidSegment='value'
          onSegmentClick={onSegmentClick}
        />,
      );
      const valueSeg = screen.queryByTestId('chip--value');
      expect(valueSeg).not.toBeNull();
      expect(valueSeg).toHaveAttribute('role', 'button');
      await user.click(defined(valueSeg));
      expect(onSegmentClick).toHaveBeenCalledWith('value', expect.anything());
    });

    it('renders the separator as aria-hidden and non-interactive', () => {
      render(
        <FilterInputChip
          data-testid='chip'
          attribute='Context Param'
          operator='is'
          value='xxx'
          pair={{ attribute: 'Value', operator: 'is', value: 'yyy' }}
        />,
      );
      const separator = screen.queryByTestId('chip--separator');
      expect(separator).toBeInTheDocument();
      expect(separator).toHaveAttribute('aria-hidden');
    });

    it('calls onPairSegmentClick when a paired value is clicked', async () => {
      const user = userEvent.setup();
      const onPairSegmentClick = rs.fn();
      render(
        <FilterInputChip
          attribute='Context Param'
          operator='is'
          value='xxx'
          pair={{ attribute: 'Value', operator: 'is', value: 'yyy' }}
          onPairSegmentClick={onPairSegmentClick}
        />,
      );
      await user.click(screen.getByText('yyy'));
      expect(onPairSegmentClick).toHaveBeenCalledWith('value', expect.any(HTMLElement));
    });
  });
});
