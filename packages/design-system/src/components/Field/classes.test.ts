import { describe, it } from '@rstest/core';

import { expectClassNames } from '../../testUtils/expectClassNames';
import {
  fieldActionClassNames,
  fieldDescriptionClassNames,
  fieldErrorClassNames,
  fieldLabelClassNames,
  fieldLegendClassNames,
  fieldVariants,
} from './classes';

// Preserve the pre-extraction classes; Oxfmt may reorder the tokens.
describe('Field recipes', () => {
  it('fieldVariants renders each orientation as before', () => {
    const base = 'group/field flex gap-4 w-full min-w-0 data-[invalid=true]:text-text-danger';
    expectClassNames(fieldVariants(), `${base} flex-col [&>*]:w-full [&>.sr-only]:w-auto`);
    expectClassNames(
      fieldVariants({ orientation: 'vertical' }),
      `${base} flex-col [&>*]:w-full [&>.sr-only]:w-auto`,
    );
    expectClassNames(
      fieldVariants({ orientation: 'horizontal' }),
      `${base} flex-row items-center [&>[data-slot=field-label]]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px has-[>[data-slot=field-content]]:items-start`,
    );
    expectClassNames(
      fieldVariants({ orientation: 'responsive' }),
      `${base} @md/field-group:flex-row @md/field-group:items-center @md/field-group:[&>*]:w-auto flex-col [&>*]:w-full [&>.sr-only]:w-auto @md/field-group:[&>[data-slot=field-label]]:flex-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px`,
    );
  });

  it('the part class strings are the ones the parts rendered', () => {
    expectClassNames(
      fieldLabelClassNames,
      'group/field-label transition-opacity flex w-fit gap-4 text-sm text-text-primary font-medium leading-snug group-data-[disabled=true]/field:opacity-50 has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:rounded-8 has-[>[data-slot=field]]:border [&>[data-slot=field]]:p-4',
    );
    expectClassNames(
      fieldDescriptionClassNames,
      'text-text-secondary text-sm font-normal leading-normal group-has-[[data-orientation=horizontal]]/field:text-balance nth-last-2:-mt-1 last:mt-0 [[data-variant=legend]+&]:mb-16',
    );
    expectClassNames(fieldErrorClassNames, 'flex gap-4 text-text-danger');
    expectClassNames(
      fieldLegendClassNames,
      'font-medium text-text-primary data-[variant=legend]:text-lg data-[variant=label]:text-sm [&+[data-slot=field-group]]:mt-16',
    );
    expectClassNames(
      fieldActionClassNames,
      'ml-auto hover:decoration-transparent active:decoration-transparent',
    );
  });
});
