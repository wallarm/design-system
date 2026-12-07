import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { ChevronLeft, ChevronRight } from '../../../icons';
import {
  TransferList,
  TransferListList,
  TransferListMoveButton,
  TransferListOption,
} from './index';

const meta = {
  title: 'Behaviors/Lab/Agent-built/TransferList',
  component: TransferList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "Two multi-select lists side by side; the move buttons carry the selection across. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes: a small `transferList` primitive owns the chosen items and each side's selection, and each list is a shipped `ListboxRoot` with `multiple`. Render every option in both lists; each shows only in the list that holds it. Space or a click selects, the buttons move.",
      },
    },
  },
} satisfies Meta<typeof TransferList>;

export default meta;

const RULES = [
  { id: 'sqli', label: 'SQL injection' },
  { id: 'xss', label: 'Cross-site scripting' },
  { id: 'rce', label: 'Remote code execution' },
  { id: 'ptrav', label: 'Path traversal' },
  { id: 'ssrf', label: 'Server-side request forgery' },
  { id: 'xxe', label: 'XML external entity' },
];

/** Pick which detection rules apply to an application; the counter shows the value outside. */
export const Basic: StoryFn<typeof meta> = () => {
  const [value, setValue] = useState<string[]>(['xss']);
  const handleValueChange = (next: string[]) => setValue(next);
  return (
    <div className='flex flex-col gap-12'>
      <TransferList
        aria-label='Detection rules'
        value={value}
        onValueChange={handleValueChange}
        data-testid='transfer-list'
      >
        <TransferListList side='available' aria-label='Available rules'>
          {RULES.map(rule => (
            <TransferListOption key={rule.id} value={rule.id}>
              {rule.label}
            </TransferListOption>
          ))}
        </TransferListList>
        <div className='flex flex-col justify-center gap-8'>
          <TransferListMoveButton from='available' aria-label='Add selected'>
            <ChevronRight aria-hidden />
          </TransferListMoveButton>
          <TransferListMoveButton from='chosen' aria-label='Remove selected'>
            <ChevronLeft aria-hidden />
          </TransferListMoveButton>
        </div>
        <TransferListList side='chosen' aria-label='Applied rules'>
          {RULES.map(rule => (
            <TransferListOption key={rule.id} value={rule.id}>
              {rule.label}
            </TransferListOption>
          ))}
        </TransferListList>
      </TransferList>
      <p className='text-sm text-text-secondary' data-testid='transfer-list--value'>
        Applied: {value.join(', ') || 'none'}
      </p>
    </div>
  );
};

/** Disabled: nothing can be selected or moved. */
export const Disabled: StoryFn<typeof meta> = () => (
  <TransferList
    aria-label='Detection rules'
    defaultValue={['sqli', 'rce']}
    disabled
    data-testid='transfer-list'
  >
    <TransferListList side='available' aria-label='Available rules'>
      {RULES.map(rule => (
        <TransferListOption key={rule.id} value={rule.id}>
          {rule.label}
        </TransferListOption>
      ))}
    </TransferListList>
    <div className='flex flex-col justify-center gap-8'>
      <TransferListMoveButton from='available' aria-label='Add selected'>
        <ChevronRight aria-hidden />
      </TransferListMoveButton>
      <TransferListMoveButton from='chosen' aria-label='Remove selected'>
        <ChevronLeft aria-hidden />
      </TransferListMoveButton>
    </div>
    <TransferListList side='chosen' aria-label='Applied rules'>
      {RULES.map(rule => (
        <TransferListOption key={rule.id} value={rule.id}>
          {rule.label}
        </TransferListOption>
      ))}
    </TransferListList>
  </TransferList>
);

/** Every item chosen: the available list is empty and its button stays idle. */
export const AllChosen: StoryFn<typeof meta> = () => (
  <TransferList
    aria-label='Detection rules'
    defaultValue={RULES.map(rule => rule.id)}
    data-testid='transfer-list'
  >
    <TransferListList side='available' aria-label='Available rules'>
      {RULES.map(rule => (
        <TransferListOption key={rule.id} value={rule.id}>
          {rule.label}
        </TransferListOption>
      ))}
    </TransferListList>
    <div className='flex flex-col justify-center gap-8'>
      <TransferListMoveButton from='available' aria-label='Add selected'>
        <ChevronRight aria-hidden />
      </TransferListMoveButton>
      <TransferListMoveButton from='chosen' aria-label='Remove selected'>
        <ChevronLeft aria-hidden />
      </TransferListMoveButton>
    </div>
    <TransferListList side='chosen' aria-label='Applied rules'>
      {RULES.map(rule => (
        <TransferListOption key={rule.id} value={rule.id}>
          {rule.label}
        </TransferListOption>
      ))}
    </TransferListList>
  </TransferList>
);
