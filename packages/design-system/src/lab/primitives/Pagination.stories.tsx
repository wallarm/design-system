import { type ChangeEvent, useState } from 'react';
import { Link as RouterLink } from '@tanstack/react-router';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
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
} from '@wallarm-org/behaviors/react';
import { StoryRouter, useStoryPathname } from '../../components/AppShell/story-content';
import {
  ArrowLeft,
  ArrowRight,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
} from '../../icons';
import { buttonBaseRecipe, buttonRecipe, cn, inputRecipe, separatorRecipe } from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Pagination',
  component: PaginationRoot,
} satisfies Meta<typeof PaginationRoot>;

export default meta;

// The DS Pagination look. Steps are the DS ghost neutral Button; Next ends with an icon, so it
// takes `hasNonTextEnd`. A step at its end stays focusable (`aria-disabled`), so it dims through
// `aria-disabled:` instead of `disabled:`. Pages and the ellipsis have no recipe yet: these are the
// DS `paginationItemVariants` and `paginationEllipsisVariants` class strings (`Pagination/classes.ts`),
// with the current page on `data-current`.
const root = 'flex w-full items-center justify-center gap-6';
const list = 'flex items-center gap-2';
// The DS puts its steps beside the list (`gap-6`); here they are items of it (`gap-2`), so their
// items take the 4px back.
const beforePages = 'me-4';
const afterPages = 'ms-4';
const stepEnd = 'aria-disabled:opacity-50 aria-disabled:pointer-events-none';
const step = (size: 'medium' | 'small', hasNonTextEnd: boolean) =>
  cn(
    buttonBaseRecipe({ size, iconOnly: false, loading: false, hasNonTextEnd, fullWidth: false }),
    buttonRecipe({ variant: 'ghost', color: 'neutral' }),
    stepEnd,
  );
const pageBase = cn(
  'inline-flex items-center justify-center shrink-0 rounded-8',
  'text-sm font-medium font-sans text-text-primary',
  'cursor-pointer transition-colors',
  'border-1 border-transparent bg-transparent',
  'hover:bg-states-primary-hover active:bg-states-primary-pressed',
  'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus-primary',
  'aria-disabled:opacity-50 aria-disabled:pointer-events-none',
  'data-[current]:bg-states-primary-active',
);
const gapBase =
  'inline-flex items-center justify-center shrink-0 text-text-secondary opacity-50 [&_svg]:icon-md';
const page = { medium: cn(pageBase, 'size-32'), small: cn(pageBase, 'size-24') };
const gap = { medium: cn(gapBase, 'size-32'), small: cn(gapBase, 'size-24') };
const previous = { medium: step('medium', false), small: step('small', false) };
const next = { medium: step('medium', true), small: step('small', true) };
const iconStep = cn(
  buttonBaseRecipe({
    size: 'medium',
    iconOnly: true,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'ghost', color: 'neutral' }),
  stepEnd,
);
const sizeSelect = cn(inputRecipe({ error: false, size: 'medium' }), 'w-72 px-8');
const divider = separatorRecipe({ orientation: 'vertical' });
const note = 'text-sm text-text-secondary';
const column = 'flex w-full flex-col items-center gap-12';

type Size = 'medium' | 'small';

// One `PaginationItem` (the `li`) per entry of the range, keyed by the entry, so a page keeps its
// element (and focus) as the range moves.
const renderItems = (items: PaginationRangeItem[], size: Size) =>
  items.map(item => (
    <PaginationItem key={item}>
      {typeof item === 'number' ? (
        <PaginationLink page={item} className={page[size]} />
      ) : (
        <PaginationEllipsis className={gap[size]}>
          <Ellipsis size='md' />
        </PaginationEllipsis>
      )}
    </PaginationItem>
  ));

const renderMedium = ({ items }: { items: PaginationRangeItem[] }) => (
  <>
    <PaginationItem className={beforePages}>
      <PaginationPrevious className={previous.medium}>
        <ArrowLeft />
        Previous
      </PaginationPrevious>
    </PaginationItem>
    {renderItems(items, 'medium')}
    <PaginationItem className={afterPages}>
      <PaginationNext className={next.medium}>
        Next
        <ArrowRight />
      </PaginationNext>
    </PaginationItem>
  </>
);

const renderSmall = ({ items }: { items: PaginationRangeItem[] }) => (
  <>
    <PaginationItem className={beforePages}>
      <PaginationPrevious className={previous.small}>
        <ArrowLeft />
        Previous
      </PaginationPrevious>
    </PaginationItem>
    {renderItems(items, 'small')}
    <PaginationItem className={afterPages}>
      <PaginationNext className={next.small}>
        Next
        <ArrowRight />
      </PaginationNext>
    </PaginationItem>
  </>
);

/** 12 pages. Click 5: it becomes the current page, and 4 and 6 show beside it. Previous and Next step one page; on page 1, Previous is dimmed but still takes focus, and pressing it does nothing. */
export const Basic: StoryFn<typeof meta> = () => (
  <PaginationRoot
    data-testid='pagination'
    aria-label='Pagination'
    pageCount={12}
    defaultPage={2}
    className={root}
  >
    <PaginationList className={list}>{renderMedium}</PaginationList>
  </PaginationRoot>
);

/** The small size, for a table footer: 24px pages and steps. Click 3: it becomes the current page. */
export const Small: StoryFn<typeof meta> = () => (
  <PaginationRoot
    data-testid='pagination'
    aria-label='Pagination'
    pageCount={12}
    defaultPage={2}
    className={root}
  >
    <PaginationList className={list}>{renderSmall}</PaginationList>
  </PaginationRoot>
);

/** 50 pages with two siblings and two boundary pages: 1, 2, a gap, 23 to 27, a gap, 49, 50. Click 27: the window slides to 25 to 29, and the list keeps its length. */
export const ManyPages: StoryFn<typeof meta> = () => (
  <PaginationRoot
    data-testid='pagination'
    aria-label='Pagination'
    pageCount={50}
    defaultPage={25}
    siblings={2}
    boundaries={2}
    className={root}
  >
    <PaginationList className={list}>{renderMedium}</PaginationList>
  </PaginationRoot>
);

const renderFirstLast = ({ items }: { items: PaginationRangeItem[] }) => (
  <>
    <PaginationItem>
      <PaginationFirst aria-label='First page' className={iconStep}>
        <ChevronFirst />
      </PaginationFirst>
    </PaginationItem>
    <PaginationItem className={beforePages}>
      <PaginationPrevious aria-label='Previous page' className={iconStep}>
        <ChevronLeft />
      </PaginationPrevious>
    </PaginationItem>
    {renderItems(items, 'medium')}
    <PaginationItem className={afterPages}>
      <PaginationNext aria-label='Next page' className={iconStep}>
        <ChevronRight />
      </PaginationNext>
    </PaginationItem>
    <PaginationItem>
      <PaginationLast aria-label='Last page' className={iconStep}>
        <ChevronLast />
      </PaginationLast>
    </PaginationItem>
  </>
);

/** Icon steps with First and Last. Press Last page: 20 becomes current, and Next page and Last page dim. Press First page to go back to 1. */
export const FirstAndLast: StoryFn<typeof meta> = () => (
  <PaginationRoot
    data-testid='pagination'
    aria-label='Pagination'
    pageCount={20}
    defaultPage={8}
    className={root}
  >
    <PaginationList className={list}>{renderFirstLast}</PaginationList>
  </PaginationRoot>
);

/** 120 rows at 10 a page. Go to page 12, then set Rows per page to 50: there are 3 pages now, so the page goes back to 1. */
export const PageSize: StoryFn<typeof meta> = () => {
  const [size, setSize] = useState(10);

  const handleSizeChange = (event: ChangeEvent<HTMLSelectElement>) =>
    setSize(Number(event.target.value));

  return (
    <PaginationRoot
      data-testid='pagination'
      aria-label='Pagination'
      total={120}
      pageSize={size}
      onPageSizeChange={setSize}
      className={root}
    >
      <label className='flex items-center gap-6 text-sm font-medium text-text-primary'>
        Rows per page
        <select value={size} onChange={handleSizeChange} className={sizeSelect}>
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
        </select>
      </label>
      <div className={divider} />
      <PaginationList className={list}>{renderMedium}</PaginationList>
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

  return (
    <div data-testid='pagination-controlled' className={column}>
      <PaginationRoot
        data-testid='pagination'
        aria-label='Pagination'
        pageCount={10}
        page={current}
        onPageChange={handlePageChange}
        className={root}
      >
        <PaginationList className={list}>{renderMedium}</PaginationList>
      </PaginationRoot>
      <label className='flex items-center gap-6 text-sm text-text-primary'>
        <input type='checkbox' checked={unsaved} onChange={handleUnsavedChange} />
        Unsaved changes
      </label>
      <p className={note}>Page {current} of 10</p>
    </div>
  );
};

/** While results load, every page and step does nothing: they dim, keep focus, and pressing them leaves page 4 current. */
export const Disabled: StoryFn<typeof meta> = () => (
  <PaginationRoot
    data-testid='pagination'
    aria-label='Pagination'
    pageCount={12}
    defaultPage={4}
    disabled
    className={root}
  >
    <PaginationList className={list}>{renderMedium}</PaginationList>
  </PaginationRoot>
);

const linkHref = (target: number) => `#results-page-${target}`;

/** With `getHref`, pages and steps are links: hover 3 to see `#results-page-3`. Click it: the page changes and the URL hash follows. Cmd- or Ctrl-click opens the link the browser's way and leaves the page as it is. */
export const Links: StoryFn<typeof meta> = () => (
  <PaginationRoot
    data-testid='pagination'
    aria-label='Pagination'
    pageCount={12}
    getHref={linkHref}
    className={root}
  >
    <PaginationList className={list}>{renderMedium}</PaginationList>
  </PaginationRoot>
);

const routeHref = (target: number) => `/results/${target}`;

// A route's page, as in an app: the current page is the path, so there is no change handler.
// Every page and step is the router's link through `asChild`. TanStack's `Link` builds its own
// `href` from `to`, so there is no `getHref`; a step at its end is the router's disabled link.
const Results = () => {
  const pathname = useStoryPathname();
  const current = Number(pathname.split('/').at(-1)) || 1;

  const renderRouted = ({ items }: { items: PaginationRangeItem[] }) => (
    <>
      <PaginationItem className={beforePages}>
        <PaginationPrevious asChild className={previous.medium}>
          <RouterLink to={routeHref(current - 1)} disabled={current === 1}>
            <ArrowLeft />
            Previous
          </RouterLink>
        </PaginationPrevious>
      </PaginationItem>
      {items.map(item => (
        <PaginationItem key={item}>
          {typeof item === 'number' ? (
            <PaginationLink page={item} asChild className={page.medium}>
              <RouterLink to={routeHref(item)}>{item}</RouterLink>
            </PaginationLink>
          ) : (
            <PaginationEllipsis className={gap.medium}>
              <Ellipsis size='md' />
            </PaginationEllipsis>
          )}
        </PaginationItem>
      ))}
      <PaginationItem className={afterPages}>
        <PaginationNext asChild className={next.medium}>
          <RouterLink to={routeHref(current + 1)} disabled={current === 12}>
            Next
            <ArrowRight />
          </RouterLink>
        </PaginationNext>
      </PaginationItem>
    </>
  );

  return (
    <div data-testid='route-pagination' className={column}>
      <PaginationRoot
        data-testid='pagination'
        aria-label='Pagination'
        pageCount={12}
        page={current}
        className={root}
      >
        <PaginationList className={list}>{renderRouted}</PaginationList>
      </PaginationRoot>
      <p data-testid='route-pagination-path' className={note}>
        URL: {pathname}
      </p>
    </div>
  );
};

/** Every page and step is a TanStack Router `Link`, and the page comes from the path. Click 3: the router navigates, the URL line reads /results/3, and 3 becomes current. On page 1, Previous does nothing. */
export const RouterLinks: StoryFn<typeof meta> = () => (
  <StoryRouter initialPath='/results/1'>
    <Results />
  </StoryRouter>
);
