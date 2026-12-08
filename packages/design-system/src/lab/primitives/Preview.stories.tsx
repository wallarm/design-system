// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { Button } from '../../components/Button';
import {
  cn,
  listPanelClasses,
  segmentedControlIndicatorClasses,
  segmentedControlItemClasses,
  segmentedControlRecipe,
} from '../../recipes';
import { PreviewPicker, PreviewPickerOption } from './preview.primitive';

const meta = {
  title: 'Behaviors/Primitives/Preview',
  component: PreviewPicker,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof PreviewPicker>;

export default meta;

// The DS SegmentedControl look. The chosen option wears the DS indicator's pill; the option being
// tried gets the hover tint, so a preview never looks chosen.
const picker = segmentedControlRecipe({ fullWidth: false });
const option = cn(
  segmentedControlItemClasses,
  'touch-none select-none hover:text-text-primary',
  'data-previewing:bg-states-primary-hover data-previewing:text-text-primary',
);
const chosen = cn(segmentedControlIndicatorClasses, 'text-text-primary');
// The DS Table's cell tokens. `tableHeadCellRecipe` and `tableBodyCellRecipe` use physical
// `pl`/`pr` and `border-r`; these are logical sides for right to left.
const frame = cn(listPanelClasses, 'w-full max-w-600');
const table = 'w-full border-separate border-spacing-0 text-start font-sans';
const headCell =
  'border-b border-e border-border-primary-light bg-bg-light-primary h-32 ps-16 pe-4 py-4 text-start text-xs font-medium text-text-secondary whitespace-nowrap last:border-e-0';
const bodyCell =
  'border-b border-e border-border-primary-light bg-bg-surface-2 px-16 text-sm text-text-primary align-top transition-[padding] duration-150 motion-reduce:transition-none last:border-e-0 group-last/row:border-b-0';
const note = 'text-sm text-text-secondary';

const densities = [
  { value: 'comfortable', label: 'Comfortable', cell: 'py-16' },
  { value: 'default', label: 'Default', cell: 'py-8' },
  { value: 'compact', label: 'Compact', cell: 'py-2' },
];

const attacks = [
  { type: 'SQL injection', host: 'api.example.com', hits: 128 },
  { type: 'Path traversal', host: 'cdn.example.com', hits: 42 },
  { type: 'Brute force', host: 'login.example.com', hits: 960 },
];

/**
 * Focus Default, then press Right Arrow: the table turns compact, but Default stays chosen. Press
 * Enter to keep Compact, or Escape to put the table back. Press Comfortable and slide across the
 * options: letting go on one chooses it, letting go off them chooses nothing. Let an agent suggest
 * one previews Compact, and the value changes only when you keep it.
 */
export const TableDensity: StoryFn<typeof meta> = () => {
  // Created before the picker renders, so the agent hears it as it's made.
  const [agent] = useState(() => createAgent());
  const [value, setValue] = useState('default');
  const [preview, setPreview] = useState<string | null>(null);
  const shown = preview ?? value;
  const cell = cn(bodyCell, densities.find(density => density.value === shown)?.cell);

  const handleValueChange = (next: string) => setValue(next);
  const handlePreviewChange = (next: string | null) => setPreview(next);
  const handleSuggest = () =>
    agent.act({ steps: [{ ref: 'Density', action: 'preview', args: ['compact'] }] });

  return (
    <div data-testid='table-density' className='flex flex-col items-start gap-16'>
      <div className='flex items-center gap-12'>
        <PreviewPicker
          aria-label='Density'
          defaultValue='default'
          onValueChange={handleValueChange}
          onPreviewChange={handlePreviewChange}
          data-testid='density'
          className={picker}
        >
          {densities.map(density => (
            <PreviewPickerOption
              key={density.value}
              value={density.value}
              className={cn(option, density.value === value && chosen)}
            >
              {density.label}
            </PreviewPickerOption>
          ))}
        </PreviewPicker>
        <Button variant='outline' color='neutral' onClick={handleSuggest} data-testid='suggest'>
          Let an agent suggest one
        </Button>
      </div>
      <div className={frame}>
        <table className={table}>
          <thead>
            <tr>
              <th className={headCell}>Attack</th>
              <th className={headCell}>Host</th>
              <th className={headCell}>Hits</th>
            </tr>
          </thead>
          <tbody data-testid='rows'>
            {attacks.map(attack => (
              <tr key={attack.type} className='group/row'>
                <td className={cell}>{attack.type}</td>
                <td className={cell}>{attack.host}</td>
                <td className={cell}>{attack.hits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <output data-testid='value' className={note}>
        {preview ? `Previewing ${preview}; the value is ${value}` : `The value is ${value}`}
      </output>
    </div>
  );
};
