import { InlineCodeSnippet } from '@wallarm-org/design-system/CodeSnippet';
import { cn } from '@wallarm-org/design-system/utils/cn';

export interface Layer {
  /** The z-index of the layer. */
  z: number;
  /** The component that sits there. */
  code: string;
  /** What the layer is for. */
  use: string;
  /** The word on the layer's plate in the drawing; a layer without one is not drawn. */
  plate?: string;
}

export interface LayerStackProps {
  /** The layers, highest first. */
  rows: Layer[];
}

const STEP = 24;
const PLATE_W = 216;
const PLATE_H = 96;

/**
 * The stacking order as plates pulled apart: the page at the bottom, every overlay a step up
 * and to the right, its z-index on the plate. Then a row a layer, highest first: the z-index,
 * the component that sits there and what the layer is for.
 */
export function LayerStack({ rows }: LayerStackProps) {
  // The Markdown output keeps the layers as a list.
  if (import.meta.env.SSG_MD) {
    return (
      <ul>
        {rows.map(row => (
          <li key={row.code + row.z}>
            {row.z}: <code>{row.code}</code>. {row.use}
          </li>
        ))}
      </ul>
    );
  }
  const plates = [
    { label: 'page', backdrop: false },
    ...rows
      .filter(row => row.plate)
      .sort((a, b) => a.z - b.z)
      .map(row => ({ label: `${row.plate} · ${row.z}`, backdrop: row.plate === 'backdrop' })),
  ];
  const rise = (plates.length - 1) * STEP;
  return (
    <div
      data-slot='layer-stack'
      className='rp-not-doc overflow-hidden rounded-12 border border-border-primary-light'
    >
      <div aria-hidden className='doc-canvas flex justify-center overflow-x-auto p-32'>
        <div
          className='relative shrink-0'
          style={{ width: PLATE_W + rise, height: PLATE_H + rise }}
        >
          {plates.map((plate, i) => (
            <span
              key={plate.label}
              style={{ left: i * STEP, bottom: i * STEP, width: PLATE_W, height: PLATE_H }}
              className={cn(
                'absolute flex items-end rounded-8 border px-8 pb-4 font-mono text-2xs text-text-secondary',
                plate.backdrop
                  ? 'border-dashed border-border-strong-primary bg-component-dialog-overlay'
                  : 'border-border-primary bg-bg-surface-1 shadow-sm',
              )}
            >
              {plate.label}
            </span>
          ))}
        </div>
      </div>
      {rows.map(row => (
        <div
          key={row.code + row.z}
          className='flex items-center gap-12 border-t border-border-primary-light bg-bg-surface-1 px-16 py-8'
        >
          <span className='w-[40px] shrink-0 text-right font-mono text-xs text-text-secondary'>
            {row.z}
          </span>
          <span className='flex w-[152px] shrink-0 max-sm:w-[120px]'>
            <InlineCodeSnippet code={row.code} size='sm' className='max-w-full truncate' />
          </span>
          <span className='min-w-0 flex-1 text-sm text-text-primary'>{row.use}</span>
        </div>
      ))}
    </div>
  );
}

LayerStack.displayName = 'LayerStack';

// Rspress injects markdown.globalComponents as default imports.
export default LayerStack;
