import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { cardRecipe, cn, kbdRecipe } from '../../../recipes';
// The story is named after the component, so the root comes in under another name.
import {
  RuleTableCell,
  RuleTableColumnHeader,
  RuleTable as RuleTableGrid,
  RuleTableHead,
  RuleTableRow,
} from './index';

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

/** Use when people take values out of a table in blocks: IP lists, rules, headers. */
export const RuleTable: StoryFn<typeof meta> = () => (
  <div
    data-slot='rule-table'
    data-testid='rule-table'
    className={cn(cardRecipe(), 'h-auto max-w-640 gap-0 py-0')}
  >
    <RuleTableGrid
      rows={RULES}
      aria-label='Rules'
      data-testid='rule-table--grid'
      data-analytics-id='rule-table'
    >
      <RuleTableHead>
        <tr>
          {COLUMNS.map((column, col) => (
            <RuleTableColumnHeader key={column} col={col}>
              {column}
            </RuleTableColumnHeader>
          ))}
        </tr>
      </RuleTableHead>
      <tbody>
        {RULES.map((rule, row) => (
          <RuleTableRow key={rule[0]} index={row}>
            {rule.map((text, col) => (
              <RuleTableCell key={COLUMNS[col]} value={`${row}:${col}`} row={row} col={col}>
                {text}
              </RuleTableCell>
            ))}
          </RuleTableRow>
        ))}
      </tbody>
    </RuleTableGrid>
    <p className='border-t border-border-primary-light px-16 py-8 text-xs text-text-secondary'>
      Drag, or hold <kbd className={kbdRecipe()}>Shift</kbd> with the arrows, to select cells. Copy
      pastes into a spreadsheet.
    </p>
  </div>
);
