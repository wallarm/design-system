// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// @rstest-environment node
// On a server, where client modules run too, the agent keeps nothing: a
// server renders each page once and never binds, so nothing would ever leave.
// Ours: an instance joins the watchers when it connects, so each one connects.
import { expect, it } from '@rstest/core';

import { watchers } from '../kernel/watchers';
import { checkbox } from '../primitives/checkbox/checkboxPrimitive';
import { createAgent } from './index';

it('an agent on a server hears no components', () => {
  const agent = createAgent();
  for (let index = 0; index < 50; index++) {
    checkbox.create({}, `terms-${index}`).connect();
  }
  expect(watchers.add).toBeUndefined();
  expect(agent.snapshot()).toEqual([]);
});
