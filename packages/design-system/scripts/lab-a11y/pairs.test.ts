import { describe, expect, it } from '@rstest/core';

import { storyPairs } from '../lab-a11y';

const entry = (
  id: string,
  folder: string,
  name: string,
  type = 'story',
  file = 'Stories.stories.tsx',
) => ({
  [id]: { id, name, type, importPath: `./src/${folder}/${file}` },
});

describe('storyPairs', () => {
  it('pairs the stories of the same name', () => {
    const entries = {
      ...entry(
        'behaviors-components-popover--overview',
        'lab/components/Popover',
        'Overview',
        'docs',
      ),
      ...entry('behaviors-components-popover--basic', 'lab/components/Popover', 'Basic'),
      ...entry('behaviors-components-popover--lab-only', 'lab/components/Popover', 'Lab Only'),
      ...entry('behaviors-components-radiogroup--card', 'lab/components/Radio', 'Card'),
      ...entry('behaviors-components-toolbar--basic', 'lab/components/Toolbar', 'Basic'),
      ...entry('overlay-popover--overview', 'components/Popover', 'Overview', 'docs'),
      ...entry('overlay-popover--basic', 'components/Popover', 'Basic'),
      ...entry('inputs-radio--card', 'components/Radio', 'Card'),
    };
    expect(storyPairs({ entries })).toEqual([
      {
        twin: 'Popover',
        story: 'Basic',
        lab: 'behaviors-components-popover--basic',
        ds: 'overlay-popover--basic',
      },
      {
        twin: 'Radio',
        story: 'Card',
        lab: 'behaviors-components-radiogroup--card',
        ds: 'inputs-radio--card',
      },
    ]);
  });

  it('pairs by story file name when the twin has several story files', () => {
    const story = (id: string, folder: string, file: string) =>
      entry(id, folder, 'Default', 'story', file);
    const entries = {
      ...story('lab-fi--default', 'lab/components/FilterInput/stories', 'FilterInput.stories.tsx'),
      ...story(
        'lab-chip--default',
        'lab/components/FilterInput/stories',
        'FilterInputChip.stories.tsx',
      ),
      ...story('ds-fi--default', 'components/FilterInput/stories', 'FilterInput.stories.tsx'),
      ...story('ds-chip--default', 'components/FilterInput/stories', 'FilterInputChip.stories.tsx'),
    };
    expect(storyPairs({ entries }).map(({ lab, ds }) => [lab, ds])).toEqual([
      ['lab-fi--default', 'ds-fi--default'],
      ['lab-chip--default', 'ds-chip--default'],
    ]);
  });
});
