import { base } from '@wallarm-org/oxfmt-config';
import { defineConfig } from 'oxfmt';

export default defineConfig({
  ...base,
  ignorePatterns: [
    ...base.ignorePatterns,
    'scripts/agent-avatars/data/**',
    'src/components/CodeEditor/engine/languages/http/parser.ts',
    'src/components/CodeEditor/engine/languages/http/parser.terms.ts',
    // Theme CSS is generated from Figma tokens.
    'src/theme/**/*.css',
  ],
});
