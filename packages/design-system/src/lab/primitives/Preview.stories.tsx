// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { Button } from '../../components/Button';
import {
  cn,
  segmentedControlIndicatorClasses,
  segmentedControlItemClasses,
  segmentedControlRecipe,
} from '../../recipes';
import { PreviewPicker, PreviewPickerOption } from './preview.primitive';

const meta = {
  title: 'Behaviors Lab/Primitives/Preview',
  component: PreviewPicker,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          '`createPreview` on the behaviors kernel: trying an option before choosing it. The preview is its own state beside the value, so the page renders `preview ?? value`. Arrows preview and Enter or Space keeps; Escape, or focus leaving the group, puts the page back. A pointer can press an option and slide across the others: letting go on one chooses it, letting go off them chooses nothing. An agent previews through the primitive’s `preview` action, and the value changes only when a person keeps it.',
      },
    },
  },
} satisfies Meta<typeof PreviewPicker>;

export default meta;

const densities = [
  { value: 'comfortable', label: 'Comfortable', cell: 'px-12 py-16' },
  { value: 'default', label: 'Default', cell: 'px-12 py-8' },
  { value: 'compact', label: 'Compact', cell: 'px-12 py-2' },
];

const attacks = [
  { type: 'SQL injection', host: 'api.example.com', hits: 128 },
  { type: 'Path traversal', host: 'cdn.example.com', hits: 42 },
  { type: 'Brute force', host: 'login.example.com', hits: 960 },
];

/** A table's density, previewed on the table before it's chosen. */
export const TableDensity: StoryFn<typeof meta> = () => {
  // Created before the picker renders, so the agent hears it as it's made.
  const [agent] = useState(() => createAgent());
  const [value, setValue] = useState('default');
  const [preview, setPreview] = useState<string | null>(null);
  const shown = preview ?? value;
  const cell = densities.find(density => density.value === shown)?.cell;

  const handleValueChange = (next: string) => setValue(next);
  const handlePreviewChange = (next: string | null) => setPreview(next);
  const handleSuggest = () =>
    agent.act({ steps: [{ ref: 'Density', action: 'preview', args: ['compact'] }] });

  return (
    <div className='flex flex-col items-start gap-16'>
      <div className='flex items-center gap-12'>
        <PreviewPicker
          aria-label='Density'
          defaultValue='default'
          onValueChange={handleValueChange}
          onPreviewChange={handlePreviewChange}
          data-testid='density'
          className={segmentedControlRecipe()}
        >
          {densities.map(density => (
            <PreviewPickerOption
              key={density.value}
              value={density.value}
              className={cn(
                segmentedControlItemClasses,
                'touch-none select-none aria-checked:text-text-primary',
                density.value === shown && segmentedControlIndicatorClasses,
              )}
            >
              {density.label}
            </PreviewPickerOption>
          ))}
        </PreviewPicker>
        <Button variant='outline' color='neutral' onClick={handleSuggest} data-testid='suggest'>
          Let an agent suggest one
        </Button>
      </div>
      <table className='w-full max-w-600 text-left text-sm text-text-primary'>
        <tbody data-testid='rows'>
          {attacks.map(attack => (
            <tr key={attack.type} className='border-b border-border-primary-light'>
              <td className={cell}>{attack.type}</td>
              <td className={cell}>{attack.host}</td>
              <td className={cell}>{attack.hits}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <output data-testid='value' className='text-sm text-text-secondary'>
        {preview ? `Previewing ${preview}; the value is ${value}` : `The value is ${value}`}
      </output>
    </div>
  );
};
