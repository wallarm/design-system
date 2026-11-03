import { useState } from 'react';

import { Button } from '@wallarm-org/design-system/Button';
import { Copyable } from '@wallarm-org/design-system/Copyable';
import { ChevronDown } from '@wallarm-org/design-system/icons/ChevronDown';
import { ChevronUp } from '@wallarm-org/design-system/icons/ChevronUp';

export interface ColorScale {
  /** The hue as the tokens spell it: `slate`, `w-orange`. */
  hue: string;
  /** Step to hex value: `{ "50": "#f8fafc", … }`. */
  steps: Record<string, string>;
}

export interface ColorScaleGroup {
  title: string;
  scales: ColorScale[];
}

export interface ColorScalesProps {
  /** The palette from the token metadata. The first group shows; the rest fold under a button. */
  groups: ColorScaleGroup[];
}

const byNumber = (a: string, b: string): number => Number(a) - Number(b);

function Group({ group }: { group: ColorScaleGroup }) {
  const steps = [...new Set(group.scales.flatMap(scale => Object.keys(scale.steps)))].sort(
    byNumber,
  );
  return (
    <div className='flex flex-col gap-8'>
      <div className='flex items-center gap-8 font-mono text-xs text-text-secondary'>
        <span className='w-[88px] shrink-0 text-text-primary'>{group.title}</span>
        {steps.map(step => (
          <span key={step} className='min-w-0 flex-1 text-center'>
            {step}
          </span>
        ))}
      </div>
      {group.scales.map(scale => (
        <div key={scale.hue} className='flex items-center gap-8'>
          <span className='w-[88px] shrink-0 font-mono text-xs text-text-secondary'>
            {scale.hue}
          </span>
          {steps.map(step => {
            const value = scale.steps[step];
            if (!value) return <span key={step} className='min-w-0 flex-1' />;
            const token = `--color-${scale.hue}-${step}`;
            return (
              <Copyable
                key={step}
                text={token}
                tooltip={{ idle: `${scale.hue}-${step} · ${value}`, copied: 'Copied' }}
              >
                <button
                  type='button'
                  aria-label={`Copy ${token}, ${value}`}
                  // The value, not var(): Tailwind leaves a palette token nobody uses out of the CSS.
                  style={{ backgroundColor: value }}
                  className='h-40 min-w-0 flex-1 cursor-pointer rounded-8 border border-border-primary transition-transform outline-none hover:scale-105 focus-visible:ring-3 focus-visible:ring-focus-primary motion-reduce:transition-none'
                />
              </Copyable>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/**
 * The palette as a grid: a row a hue, a column a step, every swatch painted by its own token.
 * A click copies the token's name. The palette is reference: product code uses the semantic
 * tokens built from it, which is what the rest of the Color page is about.
 */
export function ColorScales({ groups }: ColorScalesProps) {
  const [open, setOpen] = useState(false);
  if (import.meta.env.SSG_MD) return null;
  const [first, ...rest] = groups;
  if (!first) return null;
  const more = rest.reduce((count, group) => count + group.scales.length, 0);
  return (
    <div
      data-slot='color-scales'
      className='rp-not-doc doc-canvas flex flex-col gap-24 overflow-x-auto rounded-12 border border-border-primary-light p-24'
    >
      <div className='flex min-w-[640px] flex-col gap-32'>
        <Group group={first} />
        {open && rest.map(group => <Group key={group.title} group={group} />)}
      </div>
      {more > 0 && (
        <div>
          <Button
            variant='ghost'
            color='neutral'
            size='small'
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? 'Show fewer scales' : `Show ${more} more scales`}
            {open ? <ChevronUp /> : <ChevronDown />}
          </Button>
        </div>
      )}
    </div>
  );
}

ColorScales.displayName = 'ColorScales';

// Rspress injects markdown.globalComponents as default imports.
export default ColorScales;
