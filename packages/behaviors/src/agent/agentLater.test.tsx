// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// An agent created after the page rendered, like one a chat panel loads on
// demand. Its own file, so nothing created an agent before the components.
// Ours: a React checkbox stands in for `bind`.
import { expect, it } from '@rstest/core';
import { render } from '@testing-library/react';

import { watchers } from '../kernel/watchers';
import { checkbox } from '../primitives/checkbox/checkboxPrimitive';
import * as Checkbox from '../react/parts/checkbox/Checkbox';
import { createAgent } from './index';

it('an agent created later finds the components already on the page', () => {
  expect(watchers.add).toBeUndefined();
  render(
    <Checkbox.Root>
      <Checkbox.Control />
      <Checkbox.Label>Subscribe</Checkbox.Label>
      <Checkbox.Input />
    </Checkbox.Root>,
  );
  // Made and never mounted or destroyed, like a render a framework threw away.
  checkbox.create({}, 'spare');
  const agent = createAgent();
  expect(agent.snapshot()).toEqual([
    expect.objectContaining({ component: 'checkbox', label: 'Subscribe' }),
  ]);
});
