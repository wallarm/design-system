import { useState } from 'react';

import {
  SegmentedControl,
  SegmentedControlItem,
} from '@wallarm-org/design-system/SegmentedControl';
import { cn } from '@wallarm-org/design-system/utils/cn';

type Face = 'sans' | 'mono' | 'pixel';

const FACES: { value: Face; label: string; className: string; role: string }[] = [
  {
    value: 'sans',
    label: 'Geist',
    className: 'font-sans-display',
    role: 'Everything people read: headings, body, labels.',
  },
  {
    value: 'mono',
    label: 'Geist Mono',
    className: 'font-mono',
    role: 'Code, tokens, endpoints, IP addresses, numbers in tables.',
  },
  {
    value: 'pixel',
    label: 'Geist Pixel',
    className: 'font-pixel',
    role: 'Display accents only: a counter, a letter board, a poster.',
  },
];

const WEIGHTS = [
  { value: '400', label: 'Regular 400' },
  { value: '450', label: 'Medium 450' },
];

/** A live specimen: switch the face and the weight, edit the line. */
export function BrandType() {
  const [face, setFace] = useState<Face>('sans');
  const [weight, setWeight] = useState('450');
  const current = FACES.find(f => f.value === face) ?? FACES[0];

  return (
    <div data-slot='brand-type' className='rp-not-doc flex flex-col gap-12'>
      <div className='flex flex-wrap items-center gap-12'>
        <SegmentedControl
          value={face}
          onChange={value => setFace(value as Face)}
          aria-label='Typeface'
        >
          {FACES.map(({ value, label }) => (
            <SegmentedControlItem key={value} value={value}>
              {label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        {face === 'pixel' ? null : (
          <SegmentedControl value={weight} onChange={setWeight} aria-label='Weight'>
            {WEIGHTS.map(({ value, label }) => (
              <SegmentedControlItem key={value} value={value}>
                {label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
      </div>
      <div className='doc-canvas flex min-h-[220px] items-center rounded-12 border border-border-primary-light p-32'>
        <p
          contentEditable
          suppressContentEditableWarning
          spellCheck={false}
          aria-label='Specimen text, editable'
          className={cn(
            'm-0 w-full text-[56px] leading-[64px] tracking-[-0.02em] text-text-primary outline-none',
            current?.className,
            face !== 'pixel' && weight === '450' ? 'font-medium' : 'font-normal',
          )}
        >
          POST /api/v1/login blocked in 4 ms
        </p>
      </div>
      <p className='m-0 text-sm text-text-secondary'>{current?.role}</p>
    </div>
  );
}

export default BrandType;
