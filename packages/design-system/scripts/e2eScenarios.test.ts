// @rstest-environment node
import { describe, expect, it } from '@rstest/core';
import { dsScenarios } from './e2eScenarios';

describe('dsScenarios', () => {
  it('reads the titles of the DS e2e tests', () => {
    expect(dsScenarios('Popover')).toContain('Should close popover via Escape key');
    expect(dsScenarios('RadioGroup')).not.toEqual([]);
    expect(dsScenarios('Toolbar')).toEqual([]);
  });

  it('leaves out the visual tests', () => {
    expect(dsScenarios('Popover')).not.toContain('Should render basic popover correctly');
    // Its helper takes the screenshot.
    expect(dsScenarios('Toast')).not.toContain('Success toast');
    expect(dsScenarios('Select')).not.toContain('Should open dropdown when trigger is clicked');
  });

  it('reads an interpolation as *', () => {
    expect(dsScenarios('HoverCard')).toContain(
      'Should be announced via the trigger name with no popup role in * card',
    );
  });

  it('reads a title on its own line whole', () => {
    expect(dsScenarios('Popover')).toContain(
      'Should show tooltip when a combined tooltip+popover trigger is hovered',
    );
  });
});
