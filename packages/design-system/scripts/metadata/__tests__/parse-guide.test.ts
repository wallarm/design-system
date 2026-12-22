import path from 'path';
import { fileURLToPath } from 'url';

import { describe, expect, it } from '@rstest/core';

import { parseComponentGuide } from '../parse-guide.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COMPONENTS = path.resolve(__dirname, '../../../src/components');

describe('parseComponentGuide', () => {
  const guide = parseComponentGuide(path.join(COMPONENTS, 'Select'), 'Select')!;

  it('reads the featured examples and the H2 sections', () => {
    expect(guide.examples?.[0]).toBe('Sizes');
    expect(guide.sections.map(s => s.id)).toEqual(
      expect.arrayContaining(['about', 'best-practices', 'accessibility', 'related']),
    );
    expect(guide.markdown.startsWith('## About')).toBe(true);
  });

  it("resolves a Do / Don't pair to captions with paste-ready code", () => {
    expect(guide.markdown).not.toContain('```dodont');
    expect(guide.markdown).toContain('**Do:** The empty trigger names the thing to pick.');
    expect(guide.markdown).toContain("**Don't:**");
    // Public imports, plus the module-level data the instance uses and its own import.
    expect(guide.markdown).toContain("from '@wallarm-org/design-system/Select';");
    expect(guide.markdown).toContain(
      "import { createListCollection } from '@ark-ui/react/collection';",
    );
    expect(guide.markdown).toContain('const modes = createListCollection(');
    expect(guide.markdown).toContain('export const SpecificPlaceholder = () =>');
  });

  it('turns key caps into inline code', () => {
    expect(guide.markdown).not.toContain('[[');
    expect(guide.markdown).toContain('`Esc`');
  });

  it('finds a guide beside the stories', () => {
    expect(
      parseComponentGuide(path.join(COMPONENTS, 'Copyable'), 'Copyable')?.sections.length,
    ).toBeGreaterThan(0);
  });

  it('returns undefined for a component without a guide', () => {
    expect(parseComponentGuide(path.join(COMPONENTS, 'Button'), 'NoSuchGuide')).toBeUndefined();
  });
});
