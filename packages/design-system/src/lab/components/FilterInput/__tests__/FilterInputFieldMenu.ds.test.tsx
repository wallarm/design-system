// The DS oracle: components/FilterInput/__tests__/FilterInputFieldMenu.test.tsx, unchanged but for the import lines and its type errors, run on the lab twin.
// Skipped as in DS: its cases predate today's menu API. Unskipped, the same 13 pass and the same 24 (of both files) fail
// on DS and on the twin (checked 2026-12-09), so the skip hides no twin gap.
// TODO: These tests render DropdownMenu (Ark UI Portal + state machine) which does not
// work reliably in jsdom. Migrate to Playwright e2e tests for full interaction coverage.

import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { Condition, FieldMetadata } from '../../../../components/FilterInput/types';
import { ofType } from '../../../testing/dom';
import { FilterInputFieldMenu } from '../FilterInputMenu';

const ipAddress: FieldMetadata = { name: 'ip_address', label: 'IP Address', type: 'string' };
const country: FieldMetadata = { name: 'country', label: 'Country', type: 'enum' };
const timestamp: FieldMetadata = { name: 'timestamp', label: 'Timestamp', type: 'date' };
const requestCount: FieldMetadata = {
  name: 'request_count',
  label: 'Request Count',
  type: 'integer',
};
const responseTime: FieldMetadata = {
  name: 'response_time',
  label: 'Response Time',
  type: 'float',
};
const mockFields = [ipAddress, country, timestamp, requestCount, responseTime];

// Recent fields are recent conditions today.
const recent = (fields: FieldMetadata[]): Condition[] =>
  fields.map(field => ({ type: 'condition', field: field.name, value: '' }));

describe.skip('FilterInputFieldMenu', () => {
  describe('field list display', () => {
    it('displays all fields by label', () => {
      render(<FilterInputFieldMenu fields={mockFields} onSelect={rs.fn()} open={true} />);

      for (const field of mockFields) {
        expect(screen.getByText(field.label)).toBeInTheDocument();
      }
    });

    it('returns null when open is false', () => {
      const { container } = render(
        <FilterInputFieldMenu fields={mockFields} onSelect={rs.fn()} open={false} />,
      );

      expect(container.firstChild).toBeNull();
    });
  });

  describe('search functionality', () => {
    it('filters fields by label (case-insensitive)', async () => {
      const user = userEvent.setup();

      render(<FilterInputFieldMenu fields={mockFields} onSelect={rs.fn()} open={true} />);

      const searchInput = screen.getByPlaceholderText('Search fields...');
      await user.type(searchInput, 'count');

      // Should show "Country" and "Request Count"
      expect(screen.getByText('Country')).toBeInTheDocument();
      expect(screen.getByText('Request Count')).toBeInTheDocument();

      // Should not show other fields
      expect(screen.queryByText('IP Address')).not.toBeInTheDocument();
      expect(screen.queryByText('Timestamp')).not.toBeInTheDocument();
    });

    it('filters fields by name (case-insensitive)', async () => {
      const user = userEvent.setup();

      render(<FilterInputFieldMenu fields={mockFields} onSelect={rs.fn()} open={true} />);

      const searchInput = screen.getByPlaceholderText('Search fields...');
      await user.type(searchInput, 'ip_add');

      expect(screen.getByText('IP Address')).toBeInTheDocument();
      expect(screen.queryByText('Country')).not.toBeInTheDocument();
    });

    it('shows empty state when no matches found', async () => {
      const user = userEvent.setup();

      render(<FilterInputFieldMenu fields={mockFields} onSelect={rs.fn()} open={true} />);

      const searchInput = screen.getByPlaceholderText('Search fields...');
      await user.type(searchInput, 'nonexistent');

      expect(screen.getByText('No fields found')).toBeInTheDocument();
    });

    it('resets search query after field selection', async () => {
      const user = userEvent.setup();
      const onSelect = rs.fn();

      render(<FilterInputFieldMenu fields={mockFields} onSelect={onSelect} open={true} />);

      const searchInput = ofType(screen.getByPlaceholderText('Search fields...'), HTMLInputElement);
      await user.type(searchInput, 'country');

      const countryButton = screen.getByText('Country');
      await user.click(countryButton);

      expect(searchInput.value).toBe('');
    });
  });

  describe('field selection', () => {
    it('calls onSelect when field is clicked', async () => {
      const user = userEvent.setup();
      const onSelect = rs.fn();

      render(<FilterInputFieldMenu fields={mockFields} onSelect={onSelect} open={true} />);

      const ipAddressButton = screen.getByText('IP Address');
      await user.click(ipAddressButton);

      expect(onSelect).toHaveBeenCalledWith(mockFields[0]);
      expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it('calls onOpenChange(false) after selection', async () => {
      const user = userEvent.setup();
      const onSelect = rs.fn();
      const onOpenChange = rs.fn();

      render(
        <FilterInputFieldMenu
          fields={mockFields}
          onSelect={onSelect}
          onOpenChange={onOpenChange}
          open={true}
        />,
      );

      const ipAddressButton = screen.getByText('IP Address');
      await user.click(ipAddressButton);

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  describe('recent fields section', () => {
    const recentFields: FieldMetadata[] = [ipAddress, country];

    it('displays recent fields section when recentFields provided', () => {
      render(
        <FilterInputFieldMenu
          fields={mockFields}
          onSelect={rs.fn()}
          open={true}
          recentConditions={recent(recentFields)}
        />,
      );

      expect(screen.getByText('Recent')).toBeInTheDocument();
      expect(screen.getAllByText('IP Address')).toHaveLength(2); // One in recent, one in all fields
      expect(screen.getAllByText('Country')).toHaveLength(2);
    });

    it('limits recent fields to max 3', () => {
      const manyRecentFields = [...mockFields]; // 5 fields

      render(
        <FilterInputFieldMenu
          fields={mockFields}
          onSelect={rs.fn()}
          open={true}
          recentConditions={recent(manyRecentFields)}
        />,
      );

      // Count buttons in recent section (before separator)
      const recentSection = screen.getByText('Recent').parentElement;
      const recentButtons = recentSection?.querySelectorAll('button');
      expect(recentButtons?.length).toBe(3);
    });

    it('filters recent fields based on search query', async () => {
      const user = userEvent.setup();

      render(
        <FilterInputFieldMenu
          fields={mockFields}
          onSelect={rs.fn()}
          open={true}
          recentConditions={recent(recentFields)}
        />,
      );

      const searchInput = screen.getByPlaceholderText('Search fields...');
      await user.type(searchInput, 'country');

      // Recent section should only show Country
      const recentSection = screen.getByText('Recent').parentElement;
      const recentButtons = recentSection?.querySelectorAll('button');
      expect(recentButtons?.length).toBe(1);
      expect(screen.getAllByText('Country')).toHaveLength(2); // One in recent, one in all
    });

    it('hides recent section when no recent fields match search', async () => {
      const user = userEvent.setup();

      render(
        <FilterInputFieldMenu
          fields={mockFields}
          onSelect={rs.fn()}
          open={true}
          recentConditions={recent([ipAddress])} // Only IP Address
        />,
      );

      const searchInput = screen.getByPlaceholderText('Search fields...');
      await user.type(searchInput, 'timestamp');

      expect(screen.queryByText('Recent')).not.toBeInTheDocument();
    });
  });

  describe('suggestions section', () => {
    const suggestedFields: FieldMetadata[] = [timestamp, requestCount];

    it('displays suggestions section when suggestedFields provided', () => {
      render(
        <FilterInputFieldMenu
          fields={mockFields}
          onSelect={rs.fn()}
          open={true}
          suggestedFields={suggestedFields}
        />,
      );

      expect(screen.getByText('Suggestions')).toBeInTheDocument();
      expect(screen.getAllByText('Timestamp')).toHaveLength(2);
      expect(screen.getAllByText('Request Count')).toHaveLength(2);
    });

    it('filters suggested fields based on search query', async () => {
      const user = userEvent.setup();

      render(
        <FilterInputFieldMenu
          fields={mockFields}
          onSelect={rs.fn()}
          open={true}
          suggestedFields={suggestedFields}
        />,
      );

      const searchInput = screen.getByPlaceholderText('Search fields...');
      await user.type(searchInput, 'timestamp');

      const suggestionsSection = screen.getByText('Suggestions').parentElement;
      const suggestedButtons = suggestionsSection?.querySelectorAll('button');
      expect(suggestedButtons?.length).toBe(1);
    });
  });

  describe('keyboard navigation hints', () => {
    it('displays keyboard navigation hints', () => {
      render(<FilterInputFieldMenu fields={mockFields} onSelect={rs.fn()} open={true} />);

      expect(screen.getByText('to navigate')).toBeInTheDocument();
      expect(screen.getByText('to select')).toBeInTheDocument();
      expect(screen.getByText('↑')).toBeInTheDocument();
      expect(screen.getByText('↓')).toBeInTheDocument();
      expect(screen.getByText('↵')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('has correct ARIA attributes', () => {
      render(<FilterInputFieldMenu fields={mockFields} onSelect={rs.fn()} open={true} />);

      const menu = screen.getByRole('menu');
      expect(menu).toHaveAttribute('aria-label', 'Filter fields');
      expect(menu).toHaveAttribute('aria-expanded', 'true');
    });

    it('has correct role attributes for menu items', () => {
      render(<FilterInputFieldMenu fields={mockFields} onSelect={rs.fn()} open={true} />);

      const menuItems = screen.getAllByRole('menuitem');
      expect(menuItems.length).toBe(mockFields.length);
    });

    it('search input is rendered', () => {
      render(<FilterInputFieldMenu fields={mockFields} onSelect={rs.fn()} open={true} />);

      const searchInput = screen.getByPlaceholderText('Search fields...');
      // Verify search input is in the document
      expect(searchInput).toBeInTheDocument();
      expect(searchInput).toHaveAttribute('type', 'text');
    });
  });

  describe('styling', () => {
    it('applies custom className', () => {
      render(
        <FilterInputFieldMenu
          data-testid='field-menu'
          fields={mockFields}
          onSelect={rs.fn()}
          open={true}
          className='custom-class'
        />,
      );

      const menu = screen.getByTestId('field-menu');
      expect(menu).toHaveClass('custom-class');
    });

    it('has correct base styling', () => {
      render(
        <FilterInputFieldMenu
          data-testid='field-menu'
          fields={mockFields}
          onSelect={rs.fn()}
          open={true}
        />,
      );

      const menu = screen.getByTestId('field-menu');
      expect(menu).toHaveClass('w-80', 'bg-white', 'rounded-xl');
    });
  });
});
