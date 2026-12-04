import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { cardRecipe, cn, kbdRecipe } from '../../../recipes';
import { RuleTableCell, RuleTableRoot, RuleTableRow } from './ruleTable.primitive';

const meta = {
  title: 'Behaviors Lab/Recipes/RuleTable',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A table whose cells are selected and copied as in a spreadsheet, on a primitive of its own: `createGridFocus` keeps one tab stop and `createCellRange` the selected rectangle.',
      },
    },
  },
} satisfies Meta;

export default meta;

const COLUMNS = ['Source', 'Action', 'Scope', 'Comment'];
const RULES = [
  ['10.0.0.1', 'block', 'all', 'Scanner'],
  ['10.0.0.2', 'allow', 'api.example.com', 'Monitoring'],
  ['192.0.2.0/24', 'block', 'login.example.com', 'Brute force'],
  ['198.51.100.7', 'allow', 'all', 'Office'],
  ['203.0.113.0/24', 'block', 'cdn.example.com', 'Path traversal'],
];

const cellClasses = cn(
  'touch-none border-1 border-transparent px-16 py-8 text-text-primary select-none',
  'outline-none focus-visible:ring-2 focus-visible:ring-focus-primary focus-visible:ring-inset',
  'data-selected:bg-states-brand-active',
  'data-[range-edge~=top]:border-t-border-strong-brand',
  'data-[range-edge~=right]:border-r-border-strong-brand',
  'data-[range-edge~=bottom]:border-b-border-strong-brand',
  'data-[range-edge~=left]:border-l-border-strong-brand',
);

/** Use when people take values out of a table in blocks: IP lists, rules, headers. */
export const RuleTable: StoryFn<typeof meta> = () => (
  <div
    data-slot='rule-table'
    data-testid='rule-table'
    className={cn(cardRecipe(), 'h-auto max-w-640 gap-0 py-0')}
  >
    <RuleTableRoot
      rows={RULES}
      aria-label='Rules'
      data-testid='rule-table--grid'
      data-analytics-id='rule-table'
      className='w-full border-separate border-spacing-0 text-left text-sm'
    >
      <thead className='bg-bg-light-primary text-xs text-text-secondary'>
        <tr>
          {COLUMNS.map(column => (
            <th key={column} scope='col' className='px-16 py-4 font-medium'>
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {RULES.map((rule, row) => (
          <RuleTableRow key={rule[0]} data-testid={`rule-table--row-${row}`}>
            {rule.map((text, col) => (
              <RuleTableCell
                key={COLUMNS[col]}
                value={`${row}:${col}`}
                row={row}
                col={col}
                data-testid={`rule-table--cell-${row}-${col}`}
                className={cellClasses}
              >
                {text}
              </RuleTableCell>
            ))}
          </RuleTableRow>
        ))}
      </tbody>
    </RuleTableRoot>
    <p className='border-t border-border-primary-light px-16 py-8 text-xs text-text-secondary'>
      Drag, or hold <kbd className={kbdRecipe()}>Shift</kbd> with the arrows, to select cells. Copy
      pastes into a spreadsheet.
    </p>
  </div>
);
