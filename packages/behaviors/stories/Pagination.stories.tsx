import { type ChangeEvent, useState } from 'react';

import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  RouterProvider,
  useRouterState,
} from '@tanstack/react-router';
import type { PaginationChangeDetails, PaginationRangeItem } from '@wallarm-org/behaviors';
import {
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  PaginationRoot,
  SeparatorRoot,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  ArrowLeft,
  ArrowRight,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
} from './icons';

const meta = {
  title: 'Behaviors/Primitives/Pagination',
  component: PaginationRoot,
} satisfies Meta<typeof PaginationRoot>;

export default meta;

/** 12 pages. Click 5: it becomes the current page, and 4 and 6 show beside it. Previous and Next step one page; on page 1, Previous is dimmed but still takes focus, and pressing it does nothing. */
export const Basic: StoryFn<typeof meta> = () => {
  // One `PaginationItem` (the `li`) per entry of the range, keyed by the entry, so a page keeps
  // its element (and focus) as the range moves.
  const renderSteps = ({ items }: { items: PaginationRangeItem[] }) => (
    <>
      <PaginationItem>
        <PaginationPrevious>
          <ArrowLeft />
          Previous
        </PaginationPrevious>
      </PaginationItem>
      {items.map(item => (
        <PaginationItem key={item}>
          {typeof item === 'number' ? (
            <PaginationLink page={item} />
          ) : (
            <PaginationEllipsis>
              <Ellipsis />
            </PaginationEllipsis>
          )}
        </PaginationItem>
      ))}
      <PaginationItem>
        <PaginationNext>
          Next
          <ArrowRight />
        </PaginationNext>
      </PaginationItem>
    </>
  );

  return (
    <PaginationRoot
      data-testid='pagination'
      aria-label='Search results'
      pageCount={12}
      defaultPage={2}
    >
      <PaginationList>{renderSteps}</PaginationList>
    </PaginationRoot>
  );
};

/** For a dense place, like a table footer: no siblings and no boundary pages, so only the current page shows between the gaps. 240 rows at 20 a page (`defaultPageSize`) make 12 pages. Click Next: 3 becomes current. */
export const Small: StoryFn<typeof meta> = () => {
  // One `PaginationItem` (the `li`) per entry of the range, keyed by the entry, so a page keeps
  // its element (and focus) as the range moves.
  const renderSteps = ({ items }: { items: PaginationRangeItem[] }) => (
    <>
      <PaginationItem>
        <PaginationPrevious>
          <ArrowLeft />
          Previous
        </PaginationPrevious>
      </PaginationItem>
      {items.map(item => (
        <PaginationItem key={item}>
          {typeof item === 'number' ? (
            <PaginationLink page={item} />
          ) : (
            <PaginationEllipsis>
              <Ellipsis />
            </PaginationEllipsis>
          )}
        </PaginationItem>
      ))}
      <PaginationItem>
        <PaginationNext>
          Next
          <ArrowRight />
        </PaginationNext>
      </PaginationItem>
    </>
  );

  return (
    <PaginationRoot
      data-testid='pagination'
      aria-label='Table pages'
      total={240}
      defaultPageSize={20}
      defaultPage={2}
      siblings={0}
      boundaries={0}
    >
      <PaginationList>{renderSteps}</PaginationList>
    </PaginationRoot>
  );
};

/** 50 pages with two siblings and two boundary pages: 1, 2, a gap, 23 to 27, a gap, 49, 50. Click 27: the window slides to 25 to 29, and the list keeps its length. */
export const ManyPages: StoryFn<typeof meta> = () => {
  // One `PaginationItem` (the `li`) per entry of the range, keyed by the entry, so a page keeps
  // its element (and focus) as the range moves.
  const renderSteps = ({ items }: { items: PaginationRangeItem[] }) => (
    <>
      <PaginationItem>
        <PaginationPrevious>
          <ArrowLeft />
          Previous
        </PaginationPrevious>
      </PaginationItem>
      {items.map(item => (
        <PaginationItem key={item}>
          {typeof item === 'number' ? (
            <PaginationLink page={item} />
          ) : (
            <PaginationEllipsis>
              <Ellipsis />
            </PaginationEllipsis>
          )}
        </PaginationItem>
      ))}
      <PaginationItem>
        <PaginationNext>
          Next
          <ArrowRight />
        </PaginationNext>
      </PaginationItem>
    </>
  );

  return (
    <PaginationRoot
      data-testid='pagination'
      aria-label='Event pages'
      pageCount={50}
      defaultPage={25}
      siblings={2}
      boundaries={2}
    >
      <PaginationList>{renderSteps}</PaginationList>
    </PaginationRoot>
  );
};

/** Icon steps with First and Last. Press Last page: 20 becomes current, and Next page and Last page dim. Press First page to go back to 1. */
export const FirstAndLast: StoryFn<typeof meta> = () => {
  const renderFirstLast = ({ items }: { items: PaginationRangeItem[] }) => (
    <>
      <PaginationItem>
        <PaginationFirst aria-label='First page'>
          <ChevronFirst />
        </PaginationFirst>
      </PaginationItem>
      <PaginationItem>
        <PaginationPrevious aria-label='Previous page'>
          <ChevronLeft />
        </PaginationPrevious>
      </PaginationItem>
      {items.map(item => (
        <PaginationItem key={item}>
          {typeof item === 'number' ? (
            <PaginationLink page={item} />
          ) : (
            <PaginationEllipsis>
              <Ellipsis />
            </PaginationEllipsis>
          )}
        </PaginationItem>
      ))}
      <PaginationItem>
        <PaginationNext aria-label='Next page'>
          <ChevronRight />
        </PaginationNext>
      </PaginationItem>
      <PaginationItem>
        <PaginationLast aria-label='Last page'>
          <ChevronLast />
        </PaginationLast>
      </PaginationItem>
    </>
  );

  return (
    <PaginationRoot
      data-testid='pagination'
      aria-label='Audit log pages'
      pageCount={20}
      defaultPage={8}
    >
      <PaginationList>{renderFirstLast}</PaginationList>
    </PaginationRoot>
  );
};

/** 120 rows at 10 a page. Go to page 12, then set Rows per page to 50: there are 3 pages now, so the page goes back to 1. */
export const PageSize: StoryFn<typeof meta> = () => {
  const [size, setSize] = useState(10);

  const handleSizeChange = (event: ChangeEvent<HTMLSelectElement>) =>
    setSize(Number(event.target.value));

  // One `PaginationItem` (the `li`) per entry of the range, keyed by the entry, so a page keeps
  // its element (and focus) as the range moves.
  const renderSteps = ({ items }: { items: PaginationRangeItem[] }) => (
    <>
      <PaginationItem>
        <PaginationPrevious>
          <ArrowLeft />
          Previous
        </PaginationPrevious>
      </PaginationItem>
      {items.map(item => (
        <PaginationItem key={item}>
          {typeof item === 'number' ? (
            <PaginationLink page={item} />
          ) : (
            <PaginationEllipsis>
              <Ellipsis />
            </PaginationEllipsis>
          )}
        </PaginationItem>
      ))}
      <PaginationItem>
        <PaginationNext>
          Next
          <ArrowRight />
        </PaginationNext>
      </PaginationItem>
    </>
  );

  return (
    <PaginationRoot
      data-testid='pagination'
      aria-label='Row pages'
      total={120}
      pageSize={size}
      onPageSizeChange={setSize}
    >
      <label>
        Rows per page
        <select value={size} onChange={handleSizeChange}>
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
        </select>
      </label>
      <SeparatorRoot orientation='vertical' decorative />
      <PaginationList>{renderSteps}</PaginationList>
    </PaginationRoot>
  );
};

/** The page lives in state, and the text below follows it. Check Unsaved changes, then click 5: the change is canceled and page 3 stays current. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [current, setCurrent] = useState(3);
  const [unsaved, setUnsaved] = useState(false);

  const handlePageChange = (value: number, details: PaginationChangeDetails) => {
    if (unsaved) details.cancel();
    else setCurrent(value);
  };
  const handleUnsavedChange = (event: ChangeEvent<HTMLInputElement>) =>
    setUnsaved(event.target.checked);

  // One `PaginationItem` (the `li`) per entry of the range, keyed by the entry, so a page keeps
  // its element (and focus) as the range moves.
  const renderSteps = ({ items }: { items: PaginationRangeItem[] }) => (
    <>
      <PaginationItem>
        <PaginationPrevious>
          <ArrowLeft />
          Previous
        </PaginationPrevious>
      </PaginationItem>
      {items.map(item => (
        <PaginationItem key={item}>
          {typeof item === 'number' ? (
            <PaginationLink page={item} />
          ) : (
            <PaginationEllipsis>
              <Ellipsis />
            </PaginationEllipsis>
          )}
        </PaginationItem>
      ))}
      <PaginationItem>
        <PaginationNext>
          Next
          <ArrowRight />
        </PaginationNext>
      </PaginationItem>
    </>
  );

  return (
    <>
      <PaginationRoot
        data-testid='pagination'
        aria-label='Rule pages'
        pageCount={10}
        page={current}
        onPageChange={handlePageChange}
      >
        <PaginationList>{renderSteps}</PaginationList>
      </PaginationRoot>
      <label>
        <input type='checkbox' checked={unsaved} onChange={handleUnsavedChange} />
        Unsaved changes
      </label>
      <p data-testid='pagination-page'>Page {current} of 10</p>
    </>
  );
};

/** While results load, every page and step does nothing: they dim, keep focus, and pressing them leaves page 4 current. */
export const Disabled: StoryFn<typeof meta> = () => {
  // One `PaginationItem` (the `li`) per entry of the range, keyed by the entry, so a page keeps
  // its element (and focus) as the range moves.
  const renderSteps = ({ items }: { items: PaginationRangeItem[] }) => (
    <>
      <PaginationItem>
        <PaginationPrevious>
          <ArrowLeft />
          Previous
        </PaginationPrevious>
      </PaginationItem>
      {items.map(item => (
        <PaginationItem key={item}>
          {typeof item === 'number' ? (
            <PaginationLink page={item} />
          ) : (
            <PaginationEllipsis>
              <Ellipsis />
            </PaginationEllipsis>
          )}
        </PaginationItem>
      ))}
      <PaginationItem>
        <PaginationNext>
          Next
          <ArrowRight />
        </PaginationNext>
      </PaginationItem>
    </>
  );

  return (
    <PaginationRoot
      data-testid='pagination'
      aria-label='Loading results'
      pageCount={12}
      defaultPage={4}
      disabled
    >
      <PaginationList>{renderSteps}</PaginationList>
    </PaginationRoot>
  );
};

const linkHref = (target: number) => `#results-page-${target}`;

/** With `getHref`, pages and steps are links: hover 3 to see `#results-page-3`. Click it: the page changes and the URL hash follows. Cmd- or Ctrl-click opens the link the browser's way and leaves the page as it is. */
export const Links: StoryFn<typeof meta> = () => {
  // One `PaginationItem` (the `li`) per entry of the range, keyed by the entry, so a page keeps
  // its element (and focus) as the range moves.
  const renderSteps = ({ items }: { items: PaginationRangeItem[] }) => (
    <>
      <PaginationItem>
        <PaginationPrevious>
          <ArrowLeft />
          Previous
        </PaginationPrevious>
      </PaginationItem>
      {items.map(item => (
        <PaginationItem key={item}>
          {typeof item === 'number' ? (
            <PaginationLink page={item} />
          ) : (
            <PaginationEllipsis>
              <Ellipsis />
            </PaginationEllipsis>
          )}
        </PaginationItem>
      ))}
      <PaginationItem>
        <PaginationNext>
          Next
          <ArrowRight />
        </PaginationNext>
      </PaginationItem>
    </>
  );

  return (
    <PaginationRoot
      data-testid='pagination'
      aria-label='Linked results'
      pageCount={12}
      getHref={linkHref}
    >
      <PaginationList>{renderSteps}</PaginationList>
    </PaginationRoot>
  );
};

const routeHref = (target: number) => `/results/${target}`;

// A route's page, as in an app: the current page is the path, so there is no change handler.
// Every page and step is the router's link through `asChild`. TanStack's `Link` builds its own
// `href` from `to`, so there is no `getHref`; a step at its end is the router's disabled link.
const Results = () => {
  const pathname = useRouterState({ select: state => state.location.pathname });
  const current = Number(pathname.split('/').at(-1)) || 1;

  const renderRouted = ({ items }: { items: PaginationRangeItem[] }) => (
    <>
      <PaginationItem>
        <PaginationPrevious asChild>
          <Link to={routeHref(current - 1)} disabled={current === 1}>
            <ArrowLeft />
            Previous
          </Link>
        </PaginationPrevious>
      </PaginationItem>
      {items.map(item => (
        <PaginationItem key={item}>
          {typeof item === 'number' ? (
            <PaginationLink page={item} asChild>
              <Link to={routeHref(item)}>{item}</Link>
            </PaginationLink>
          ) : (
            <PaginationEllipsis>
              <Ellipsis />
            </PaginationEllipsis>
          )}
        </PaginationItem>
      ))}
      <PaginationItem>
        <PaginationNext asChild>
          <Link to={routeHref(current + 1)} disabled={current === 12}>
            Next
            <ArrowRight />
          </Link>
        </PaginationNext>
      </PaginationItem>
    </>
  );

  return (
    <>
      <PaginationRoot
        data-testid='pagination'
        aria-label='Routed results'
        pageCount={12}
        page={current}
      >
        <PaginationList>{renderRouted}</PaginationList>
      </PaginationRoot>
      <p data-testid='route-pagination-path'>URL: {pathname}</p>
    </>
  );
};

// The story's own router, on a memory history, so a click never moves Storybook's URL.
const createResultsRouter = () => {
  const rootRoute = createRootRoute({ component: Results });
  const anyPath = createRoute({ getParentRoute: () => rootRoute, path: '$' });
  return createRouter({
    routeTree: rootRoute.addChildren([anyPath]),
    history: createMemoryHistory({ initialEntries: ['/results/1'] }),
  });
};

/** Every page and step is a TanStack Router `Link`, and the page comes from the path. Click 3: the router navigates, the URL line reads /results/3, and 3 becomes current. On page 1, Previous does nothing. */
export const RouterLinks: StoryFn<typeof meta> = () => {
  const [router] = useState(createResultsRouter);
  return <RouterProvider router={router} />;
};
