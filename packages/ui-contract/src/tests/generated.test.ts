import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from '@rstest/core';

import { renderJsonSchema } from '../renderJsonSchema';
import { renderWidgetTypeProto } from '../renderWidgetTypeProto';

/**
 * The two generated files are committed, so a reader sees them in review and the package ships
 * them without a build step. `pnpm generate` rewrites them; this test fails on any drift.
 */
const FILES = {
  'proto/wallarm/type/v1/widget_type.proto': renderWidgetTypeProto,
  'ui-contract.schema.json': renderJsonSchema,
};

describe('generated files', () => {
  it.each(Object.entries(FILES))('%s matches the sources', (file, render) => {
    const path = resolve(process.cwd(), file);
    if (process.env.UPDATE_GENERATED) writeFileSync(path, render());
    expect(readFileSync(path, 'utf8')).toBe(render());
  });
});
