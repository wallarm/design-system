import { describe, expect, it } from '@rstest/core';
import { storyPairs } from '../lab-a11y';

const entry = (id: string, folder: string, name: string, type = 'story') => ({
  [id]: { id, name, type, importPath: `./src/${folder}/Stories.stories.tsx` },
});

describe('storyPairs', () => {
  it('pairs the stories of the same name', () => {
    const entries = {
      ...entry('behaviors-lab-components-popover--overview', 'lab/Popover', 'Overview', 'docs'),
      ...entry('behaviors-lab-components-popover--basic', 'lab/Popover', 'Basic'),
      ...entry('behaviors-lab-components-popover--lab-only', 'lab/Popover', 'Lab Only'),
      ...entry('behaviors-lab-components-radiogroup--card', 'lab/RadioGroup', 'Card'),
      ...entry('behaviors-lab-components-toolbar--basic', 'lab/Toolbar', 'Basic'),
      ...entry('overlay-popover--overview', 'components/Popover', 'Overview', 'docs'),
      ...entry('overlay-popover--basic', 'components/Popover', 'Basic'),
      ...entry('inputs-radio--card', 'components/Radio', 'Card'),
    };
    expect(storyPairs({ entries })).toEqual([
      {
        twin: 'Popover',
        story: 'Basic',
        lab: 'behaviors-lab-components-popover--basic',
        ds: 'overlay-popover--basic',
      },
      {
        twin: 'RadioGroup',
        story: 'Card',
        lab: 'behaviors-lab-components-radiogroup--card',
        ds: 'inputs-radio--card',
      },
    ]);
  });
});
