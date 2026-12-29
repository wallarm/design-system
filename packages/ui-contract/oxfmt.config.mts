import { base } from '@wallarm-org/oxfmt-config';
import { defineConfig } from 'oxfmt';

// Generated from the sources and compared with them byte for byte (src/tests/generated.test.ts).
export default defineConfig({
  ...base,
  ignorePatterns: [...(base.ignorePatterns ?? []), 'ui-contract.schema.json'],
});
