import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { LandingSearch } from '../landing/LandingSearch';

const search = rs.fn();

rs.mock('@rspress/core/theme-original', () => ({
  useFullTextSearch: () => ({ initialized: true, search }),
  useLinkNavigate: () => () => undefined,
}));

const page = (title: string) => [
  {
    group: 'default',
    renderType: 'default',
    result: [{ type: 'title', title, header: title, link: `/${title}`, statement: '', query: '' }],
  },
];

const type = async (query: string) =>
  fireEvent.change(await screen.findByPlaceholderText('Search the docs'), {
    target: { value: query },
  });

describe('LandingSearch', () => {
  afterEach(() => {
    search.mockReset();
    rs.restoreAllMocks();
  });

  it('shows no results and reports when the search fails', async () => {
    const error = new Error('index broken');
    const consoleError = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    const unhandled = rs.fn();
    process.on('unhandledRejection', unhandled);
    try {
      search.mockResolvedValueOnce(page('Button')).mockRejectedValueOnce(error);

      render(<LandingSearch />);
      fireEvent.click(screen.getByRole('button', { name: 'Search' }));
      await type('but');
      // The index is built after the dialog's entrance.
      expect(await screen.findAllByText('Button', {}, { timeout: 2000 })).not.toHaveLength(0);

      await type('butt');
      await waitFor(() => expect(consoleError).toHaveBeenCalledWith('Search failed', error));
      expect(screen.queryAllByText('Button')).toHaveLength(0);
      expect(screen.getByText('No results for “butt”')).toBeTruthy();

      await new Promise(resolve => setTimeout(resolve, 0));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
      consoleError.mockRestore();
    }
  });
});
