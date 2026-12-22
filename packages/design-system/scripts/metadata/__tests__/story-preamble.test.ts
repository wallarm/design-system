import { describe, expect, it } from '@rstest/core';

import { checkPreambles, PREAMBLE_LIMIT, preambleLines } from '../story-preamble.js';

const example = (name: string, dataLines: number) => ({
  name,
  storyFile: 'X/X.stories.tsx',
  code: [
    "import { X } from '@wallarm-org/design-system/X';",
    '',
    ...Array.from({ length: dataLines }, (_, i) => `const d${i} = ${i};`),
    '',
    `export const ${name} = () => <X />;`,
  ].join('\n'),
});

describe('story preamble', () => {
  it('counts the declarations between the imports and the story', () => {
    expect(preambleLines(example('Basic', 3).code, 'Basic')).toBe(3);
    expect(preambleLines('<X />', 'Basic')).toBe(0);
    const bareJsx = example('Basic', 3).code.replace('export const Basic = () => <X />;', '<X />');
    expect(preambleLines(bareJsx, 'Basic')).toBe(3);
  });

  it('flags an example over the limit unless it is allowed', () => {
    const examples = [example('Small', 5), example('Big', PREAMBLE_LIMIT + 1)];
    expect(checkPreambles([{ examples }], {})).toEqual([
      expect.stringContaining('X/X.stories.tsx#Big'),
    ]);
    expect(checkPreambles([{ examples }], { 'X/X.stories.tsx#Big': 'reason' })).toEqual([]);
  });

  it('flags an allowlist entry that is no longer over the limit', () => {
    const examples = [example('Small', 5)];
    expect(checkPreambles([{ examples }], { 'X/X.stories.tsx#Small': 'reason' })).toEqual([
      expect.stringContaining('remove it'),
    ]);
  });
});
