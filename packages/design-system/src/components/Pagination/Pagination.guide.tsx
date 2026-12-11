// Do / Don't instances for the docs site (Pagination.guide.md). Not stories and not published.
import { Pagination } from './Pagination';
import { PaginationList } from './PaginationList';
import { PaginationNext } from './PaginationNext';
import { PaginationPrevious } from './PaginationPrevious';

export const SeveralPages = () => (
  <Pagination count={50} pageSize={10} defaultPage={2} size='small' align='center'>
    <PaginationPrevious />
    <PaginationList />
    <PaginationNext />
  </Pagination>
);

export const OnePage = () => (
  <Pagination count={8} pageSize={10} size='small' align='center'>
    <PaginationPrevious />
    <PaginationList />
    <PaginationNext />
  </Pagination>
);
