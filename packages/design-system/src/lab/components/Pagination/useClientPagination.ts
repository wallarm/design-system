import { useState } from 'react';

import type { PaginationPageChangeDetails, PaginationPageSizeChangeDetails } from './Pagination';

export interface ClientPagination<T> {
  total: number;
  page: number;
  pageSize: number;
  pageData: T[];
  onPageChange: (page: number, details: PaginationPageChangeDetails) => void;
  onPageSizeChange: (pageSize: number, details: PaginationPageSizeChangeDetails) => void;
}

/** Client-side paging: slices `data` for the current page; spread the rest into `<Pagination>`. */
export function useClientPagination<T>(data: T[], initialPageSize = 10): ClientPagination<T> {
  const [requestedPage, setRequestedPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const total = data.length;
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)));
  const start = (page - 1) * pageSize;

  return {
    total,
    page,
    pageSize,
    pageData: data.slice(start, start + pageSize),
    onPageChange: nextPage => setRequestedPage(nextPage),
    onPageSizeChange: nextSize => {
      setPageSize(nextSize);
      setRequestedPage(1);
    },
  };
}
