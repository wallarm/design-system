import { describe, expect, it } from '@rstest/core';

import {
  fieldActionClassNames,
  fieldDescriptionClassNames,
  fieldErrorClassNames,
  fieldLabelClassNames,
  fieldLegendClassNames,
  fieldVariants,
} from './classes';

// The strings Field.tsx and its parts rendered inline before the move (a pure move: byte-identical).
describe('Field recipes', () => {
  it('fieldVariants renders each orientation as before', () => {
    const base = 'group/field flex gap-4 w-full min-w-0 data-[invalid=true]:text-text-danger';
    expect(fieldVariants()).toBe(`${base} flex-col [&>*]:w-full [&>.sr-only]:w-auto`);
    expect(fieldVariants({ orientation: 'vertical' })).toBe(
      `${base} flex-col [&>*]:w-full [&>.sr-only]:w-auto`,
    );
    expect(fieldVariants({ orientation: 'horizontal' })).toBe(
      `${base} flex-row items-center [&>[data-slot=field-label]]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px has-[>[data-slot=field-content]]:items-start`,
    );
    expect(fieldVariants({ orientation: 'responsive' })).toBe(
      `${base} @md/field-group:flex-row @md/field-group:items-center @md/field-group:[&>*]:w-auto flex-col [&>*]:w-full [&>.sr-only]:w-auto @md/field-group:[&>[data-slot=field-label]]:flex-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px`,
    );
  });

  it('the part class strings are the ones the parts rendered', () => {
    expect(fieldLabelClassNames).toBe(
      'group/field-label flex w-fit gap-4 text-sm text-text-primary font-medium leading-snug group-data-[disabled=true]/field:opacity-50 has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:rounded-8 has-[>[data-slot=field]]:border [&>[data-slot=field]]:p-4',
    );
    expect(fieldDescriptionClassNames).toBe(
      'text-text-secondary text-sm font-normal leading-normal group-has-[[data-orientation=horizontal]]/field:text-balance nth-last-2:-mt-1 last:mt-0 [[data-variant=legend]+&]:mb-16',
    );
    expect(fieldErrorClassNames).toBe('flex gap-4 text-text-danger');
    expect(fieldLegendClassNames).toBe(
      'font-medium text-text-primary data-[variant=legend]:text-lg data-[variant=label]:text-sm [&+[data-slot=field-group]]:mt-16',
    );
    expect(fieldActionClassNames).toBe(
      'ml-auto hover:decoration-transparent active:decoration-transparent',
    );
  });
});
