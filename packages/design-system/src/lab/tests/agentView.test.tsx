// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// What an agent reads from a page is what it sends back: a label names its component, and a
// listed item is one it takes. Ours: every lab story is the page, and it logs no error meanwhile.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { type Agent, createAgent } from '@wallarm-org/behaviors/agent';

import { renderStory } from '../testing/labStory';
import { AGENT_VIEW_EXEMPTIONS } from './agentViewExemptions';

// jsdom has no 2D canvas (getContext returns null), matchMedia or document.fonts; the
// AnimatedBackground pixel engine (and UtilityPage on it) needs all three, TableOfContents fonts. Calls that do nothing,
// and reduced motion, so the engine draws one static frame.
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  configurable: true,
  writable: true,
  value: () => new Proxy({}, { get: () => () => undefined }),
});
window.matchMedia ??= (query: string): MediaQueryList => ({
  matches: true,
  media: query,
  onchange: null,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  // oxlint-disable-next-line typescript/no-deprecated -- MediaQueryList still declares the legacy pair, so the stub must have it
  addListener: () => undefined,
  // oxlint-disable-next-line typescript/no-deprecated -- MediaQueryList still declares the legacy pair, so the stub must have it
  removeListener: () => undefined,
  dispatchEvent: () => false,
});
if (!('fonts' in document)) {
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    // TableOfContents re-measures when the fonts are ready or done loading.
    value: {
      load: () => Promise.resolve([]),
      ready: Promise.resolve(),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    },
  });
}

interface Stories {
  default: { args?: object };
  [name: string]: { args?: object };
}

declare global {
  interface ImportMeta {
    webpackContext(
      directory: string,
      options: { recursive: boolean; regExp: RegExp },
    ): { (file: string): Stories; keys(): string[] };
  }
}

const files = import.meta.webpackContext('..', { recursive: true, regExp: /\.stories\.tsx$/ });

const stories = files.keys().flatMap(file => {
  const { default: meta, ...named } = files(file);
  return Object.entries(named).map(([name, story]) => ({
    key: `${file.slice('./'.length, -'.stories.tsx'.length)} ${name}`,
    story,
    args: { ...meta.args, ...story.args },
  }));
});

// The labelled components a step by name doesn't land on, with what the agent
// was told. A refusal that names the component did land: it's one of two the
// label fits, or holds a value the agent can't read.
const unreached = async (agent: Agent) => {
  const missed: { label: string; told: string }[] = [];
  for (const { ref, label, section, offPage } of agent.snapshot()) {
    if (!label || offPage) {
      continue;
    }
    const name = section ? `${section} > ${label}` : label;
    const outcome = await agent.act({
      steps: [{ ref: name, action: 'expect', args: [label] }],
    });
    const told = outcome.ok ? (outcome.steps[0]?.ref ?? '') : (outcome.error?.message ?? '');
    if (!new RegExp(`\\b${ref}\\b`).test(told)) {
      missed.push({ label: name, told });
    }
  }
  return missed;
};

// The listed items a component doesn't take by their label, with why. An item
// that is disabled now is refused as one.
const untaken = async (agent: Agent) => {
  const refused: { item: string; told: string }[] = [];
  for (const entry of agent.snapshot()) {
    if (entry.offPage || entry.disabled || !entry.actions.includes('setValue')) {
      continue;
    }
    for (const item of entry.items ?? []) {
      const outcome = await agent.act({
        steps: [{ ref: entry.ref, action: 'setValue', args: [item.label] }],
      });
      const told = outcome.error?.message ?? '';
      if (!outcome.ok && !told.endsWith('is disabled now.')) {
        refused.push({ item: `${item.label} in ${entry.label ?? entry.component}`, told });
      }
    }
  }
  return refused;
};

describe("The agent's view of every lab story", () => {
  let errors: ReturnType<typeof rs.spyOn>;
  beforeEach(() => {
    // Realm-global: what one story listed would be off the page in the next.
    const registry: unknown = Object.getOwnPropertyDescriptor(
      globalThis,
      Symbol.for('wds.agent.registry@1'),
    )?.value;
    const offPage =
      typeof registry === 'object' && registry && 'offPage' in registry ? registry.offPage : null;
    if (!(offPage instanceof Map)) throw new Error('No agent registry on the page');
    offPage.clear();
    errors = rs.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    errors.mockRestore();
    rs.unstubAllGlobals();
  });

  // One test holds both of upstream's rules, as each needs the story rendered.
  it.each(stories)(
    '$key: an agent reaches what it lists by name, and its listed items are taken',
    async ({ key, story, args }) => {
      const agent = createAgent();
      renderStory(story, args);
      // The agent is no user event: React renders what it does in its own time, as on a page.
      rs.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
      // It waits for frames, hundreds here, and nothing paints.
      rs.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) =>
        setTimeout(() => run(performance.now())),
      );
      rs.stubGlobal('cancelAnimationFrame', clearTimeout);
      const found = {
        unreached: await unreached(agent),
        untaken: await untaken(agent),
        errors: errors.mock.calls,
      };
      const none = { unreached: [], untaken: [], errors: [] };
      if (key in AGENT_VIEW_EXEMPTIONS) expect(found).not.toEqual(none);
      else expect(found).toEqual(none);
    },
    // A select opens for each of its items.
    60_000,
  );

  it('finds the lab stories', () => {
    // A moved context root would pass on no stories.
    expect(files.keys().length).toBeGreaterThanOrEqual(249);
  });

  it('every exemption names a story', () => {
    const keys = stories.map(({ key }) => key);
    expect(Object.keys(AGENT_VIEW_EXEMPTIONS).filter(key => !keys.includes(key))).toEqual([]);
  });
});
