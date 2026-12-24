import { useState } from 'react';

import { groupChecked, paginationRange, toggleAll } from '@wallarm-org/behaviors';
import {
  CheckboxControl,
  CheckboxGroupRoot,
  CheckboxInput,
  CheckboxLabel,
  CheckboxRoot,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, Minus } from '../../../../icons';
import { buttonBaseRecipe, buttonRecipe, checkboxClasses, cn } from '../../../../recipes';

// The collection helpers are plain functions: these examples call them in render and draw the
// result with DS recipes and the checkbox primitive.

const meta = {
  title: 'Behaviors/Examples/Utilities/Collections',
  component: CheckboxRoot,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof CheckboxRoot>;

export default meta;

// The DS Checkbox look, as on the Checkbox primitive page.
const checkboxRoot = cn(
  'flex items-center gap-x-8 font-sans',
  'not-data-disabled:cursor-pointer data-disabled:cursor-not-allowed data-disabled:opacity-50',
);
const control = cn(checkboxClasses, 'group');
const checkIcon = 'group-not-data-[state=checked]:hidden';
const minusIcon = 'group-not-data-[state=indeterminate]:hidden';
const label = 'text-sm font-normal text-text-primary';
const column = 'flex flex-col gap-8';
const note = 'font-mono text-xs text-text-secondary';

const RULES = ['sqli', 'xss', 'rce', 'ssrf'];
const LABELS: Record<string, string> = {
  sqli: 'SQL injection',
  xss: 'Cross-site scripting',
  rce: 'Remote code execution',
  ssrf: 'Server-side request forgery',
};
const LOCKED = ['rce'];
// The parent counts only the rules a click can change, so the locked one never holds it back.
const ENABLED = RULES.filter(rule => !LOCKED.includes(rule));

/** All rules starts with a dash: only SQL injection is on, besides the locked Remote code execution. Click All rules: every rule checks. Click it again: all clear but Remote code execution, which is disabled and stays checked. Check the three others one by one: All rules checks too. */
export const SelectAll: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['sqli', 'rce']);
  const handleAllChange = () => setValue(toggleAll(ENABLED, value));
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div data-testid='collections-select-all' className={column}>
      <CheckboxRoot
        checked={groupChecked(ENABLED, value)}
        onCheckedChange={handleAllChange}
        data-testid='collections-select-all-parent'
        className={checkboxRoot}
      >
        <CheckboxControl className={control}>
          <Check className={checkIcon} />
          <Minus className={minusIcon} />
        </CheckboxControl>
        <CheckboxLabel className={label}>All rules</CheckboxLabel>
        <CheckboxInput className='sr-only' />
      </CheckboxRoot>
      <CheckboxGroupRoot
        aria-label='Rules'
        value={value}
        onValueChange={handleValueChange}
        data-testid='collections-select-all-group'
        className={cn(column, 'ps-24')}
      >
        {RULES.map(rule => (
          <CheckboxRoot
            key={rule}
            value={rule}
            disabled={LOCKED.includes(rule)}
            className={checkboxRoot}
          >
            <CheckboxControl className={control}>
              <Check className={checkIcon} />
              <Minus className={minusIcon} />
            </CheckboxControl>
            <CheckboxLabel className={label}>{LABELS[rule]}</CheckboxLabel>
            <CheckboxInput className='sr-only' />
          </CheckboxRoot>
        ))}
      </CheckboxGroupRoot>
      <output data-testid='collections-select-all-value' className={note}>
        {JSON.stringify(value)}
      </output>
    </div>
  );
};

// Pages drawn the way the Pagination primitive page draws its items, as static cells.
const step = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    loading: false,
    hasNonTextEnd: false,
    fullWidth: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const toolbar = 'flex items-center gap-8';
const table = 'border-collapse text-sm font-sans text-text-primary';
const headCell = 'px-8 py-6 text-start text-xs font-medium text-text-secondary';
const cell = 'border-t border-border-primary-light px-8 py-6 align-middle';
const pages = 'flex items-center gap-2';
const pageCell = cn(
  'inline-flex size-24 shrink-0 items-center justify-center rounded-8',
  'text-sm font-medium text-text-primary',
  'data-[current]:bg-states-primary-active',
);
const gapCell =
  'inline-flex size-24 shrink-0 items-center justify-center text-text-secondary opacity-50';

const PAGE_COUNTS = [5, 7, 10, 100];
const LAST_PAGE = 10;

/** Press Next: the current page moves on every row, and each row keeps its length, so no page shifts under the pointer. A row with fewer pages stops on its last one: paginationRange clamps the page. With seven pages or fewer, every page shows and there is no gap. */
export const PaginationRanges: StoryFn<typeof meta> = () => {
  const [page, setPage] = useState(5);
  const handlePrevious = () => setPage(Math.max(1, page - 1));
  const handleNext = () => setPage(Math.min(LAST_PAGE, page + 1));
  return (
    <div data-testid='collections-pagination-ranges' className={column}>
      <div className={toolbar}>
        <button type='button' className={step} onClick={handlePrevious}>
          Previous
        </button>
        <button type='button' className={step} onClick={handleNext}>
          Next
        </button>
        <span className={note} data-testid='collections-pagination-page'>
          page: {page}
        </span>
      </div>
      <table className={table}>
        <thead>
          <tr>
            <th className={headCell}>pageCount</th>
            <th className={headCell}>paginationRange</th>
          </tr>
        </thead>
        <tbody>
          {PAGE_COUNTS.map(pageCount => {
            const current = Math.min(page, pageCount);
            return (
              <tr key={pageCount} data-testid={`collections-pagination-row-${pageCount}`}>
                <td className={cell}>{pageCount}</td>
                <td className={cell}>
                  <span className={pages}>
                    {paginationRange({ page, pageCount }).map(item =>
                      typeof item === 'number' ? (
                        <span
                          key={item}
                          data-current={item === current ? '' : undefined}
                          className={pageCell}
                        >
                          {item}
                        </span>
                      ) : (
                        <span key={item} className={gapCell}>
                          …
                        </span>
                      ),
                    )}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
