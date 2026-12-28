import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { ChevronLeft, ChevronRight } from '../../../icons';
import {
  TransferList,
  TransferListActions,
  type TransferListChangeDetails,
  TransferListList,
  TransferListMoveButton,
  TransferListOption,
  type TransferListValue,
} from './index';

const meta = {
  title: 'Behaviors/Agent-built/TransferList',
  component: TransferList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "Two lists side by side that items move between, built on `createTransfer` from `@wallarm-org/behaviors` and the DS recipes, as UI SDK's column chooser. Drag an item to the other list or to a new place in its own: a copy follows the pointer, the item waits as a dashed slot where it would land, the list under the pointer lights up and scrolls near its edge, and Escape puts it back. From the keyboard, each list is one tab stop: Up, Down, Home and End move focus in a list and Left and Right to the other, Space or Enter picks the focused item up, Up, Down, Home and End move it in its list, Left and Right carry it to the other list, Space or Enter drops it and Escape cancels. The lists show the move as it goes; only the drop changes the value, and screen readers hear each step. The buttons between the lists send the focused item across. Each list renders its options from a function of its item keys.",
      },
    },
  },
} satisfies Meta<typeof TransferList>;

export default meta;

const RULES: Record<string, string> = {
  sqli: 'SQL injection',
  xss: 'Cross-site scripting',
  rce: 'Remote code execution',
  ptrav: 'Path traversal',
  ssrf: 'Server-side request forgery',
  xxe: 'XML external entity',
  bola: 'Broken object level authorization',
  crlf: 'CRLF injection',
  ldap: 'LDAP injection',
  nosqli: 'NoSQL injection',
};
const START: TransferListValue = {
  available: ['sqli', 'rce', 'ptrav', 'ssrf', 'xxe', 'bola', 'crlf', 'ldap', 'nosqli'],
  chosen: ['xss'],
};
/**
 * Pick which detection rules apply to an application, in the order they run. The value is
 * controlled and the last change shows below: a drag or a keyboard drop changes it once.
 */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState(START);
  const [last, setLast] = useState('');
  const handleValueChange = (next: TransferListValue, details: TransferListChangeDetails) => {
    setValue(next);
    setLast(`${details.keys.map(id => RULES[id]).join(', ')} by ${details.reason}`);
  };
  return (
    <div className='flex flex-col gap-12'>
      <TransferList
        aria-label='Detection rules'
        value={value}
        onValueChange={handleValueChange}
        data-testid='transfer-list'
      >
        <TransferListList side='available' aria-label='Available rules'>
          {(ids: string[]) =>
            ids.map(id => (
              <TransferListOption key={id} value={id}>
                {RULES[id]}
              </TransferListOption>
            ))
          }
        </TransferListList>
        <TransferListActions>
          <TransferListMoveButton from='available' aria-label='Apply rule'>
            <ChevronRight aria-hidden />
          </TransferListMoveButton>
          <TransferListMoveButton from='chosen' aria-label='Remove rule'>
            <ChevronLeft aria-hidden />
          </TransferListMoveButton>
        </TransferListActions>
        <TransferListList side='chosen' aria-label='Applied rules'>
          {(ids: string[]) =>
            ids.map(id => (
              <TransferListOption key={id} value={id}>
                {RULES[id]}
              </TransferListOption>
            ))
          }
        </TransferListList>
      </TransferList>
      <p className='text-sm text-text-secondary' data-testid='transfer-list--value'>
        Applied: {value.chosen.map(id => RULES[id]).join(', ') || 'none'}
        {last ? `. Last moved: ${last}` : ''}
      </p>
    </div>
  );
};

/** Disabled: nothing can be picked up, dragged or moved. */
export const Disabled: StoryFn<typeof meta> = () => (
  <TransferList
    aria-label='Detection rules'
    defaultValue={{ available: ['xss', 'ptrav', 'ssrf'], chosen: ['sqli', 'rce'] }}
    disabled
    data-testid='transfer-list'
  >
    <TransferListList side='available' aria-label='Available rules'>
      {(ids: string[]) =>
        ids.map(id => (
          <TransferListOption key={id} value={id}>
            {RULES[id]}
          </TransferListOption>
        ))
      }
    </TransferListList>
    <TransferListActions>
      <TransferListMoveButton from='available' aria-label='Apply rule'>
        <ChevronRight aria-hidden />
      </TransferListMoveButton>
      <TransferListMoveButton from='chosen' aria-label='Remove rule'>
        <ChevronLeft aria-hidden />
      </TransferListMoveButton>
    </TransferListActions>
    <TransferListList side='chosen' aria-label='Applied rules'>
      {(ids: string[]) =>
        ids.map(id => (
          <TransferListOption key={id} value={id}>
            {RULES[id]}
          </TransferListOption>
        ))
      }
    </TransferListList>
  </TransferList>
);

/** Every item chosen: the available list is empty, its button stays idle, and a drop still fills it. */
export const AllChosen: StoryFn<typeof meta> = () => (
  <TransferList
    aria-label='Detection rules'
    defaultValue={{ available: [], chosen: Object.keys(RULES) }}
    data-testid='transfer-list'
  >
    <TransferListList side='available' aria-label='Available rules'>
      {(ids: string[]) =>
        ids.map(id => (
          <TransferListOption key={id} value={id}>
            {RULES[id]}
          </TransferListOption>
        ))
      }
    </TransferListList>
    <TransferListActions>
      <TransferListMoveButton from='available' aria-label='Apply rule'>
        <ChevronRight aria-hidden />
      </TransferListMoveButton>
      <TransferListMoveButton from='chosen' aria-label='Remove rule'>
        <ChevronLeft aria-hidden />
      </TransferListMoveButton>
    </TransferListActions>
    <TransferListList side='chosen' aria-label='Applied rules'>
      {(ids: string[]) =>
        ids.map(id => (
          <TransferListOption key={id} value={id}>
            {RULES[id]}
          </TransferListOption>
        ))
      }
    </TransferListList>
  </TransferList>
);

/** Right to left: the lists run from the right, and Left carries a picked-up item to the next list. */
export const RightToLeft: StoryFn<typeof meta> = () => (
  <div dir='rtl'>
    <TransferList aria-label='Detection rules' defaultValue={START} data-testid='transfer-list'>
      <TransferListList side='available' aria-label='Available rules'>
        {(ids: string[]) =>
          ids.map(id => (
            <TransferListOption key={id} value={id}>
              {RULES[id]}
            </TransferListOption>
          ))
        }
      </TransferListList>
      <TransferListActions>
        <TransferListMoveButton from='available' aria-label='Apply rule'>
          <ChevronLeft aria-hidden />
        </TransferListMoveButton>
        <TransferListMoveButton from='chosen' aria-label='Remove rule'>
          <ChevronRight aria-hidden />
        </TransferListMoveButton>
      </TransferListActions>
      <TransferListList side='chosen' aria-label='Applied rules'>
        {(ids: string[]) =>
          ids.map(id => (
            <TransferListOption key={id} value={id}>
              {RULES[id]}
            </TransferListOption>
          ))
        }
      </TransferListList>
    </TransferList>
  </div>
);
