<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Agents

`@wallarm-org/behaviors/agent` lets an AI agent operate the page the way a person does, through each component's own api: no screenshot, no page snapshot, no synthetic click. It sees every live behaviors component — React parts, `mount`ed ones, plain inputs joined with `useNativeField` — with its label and state, and every change it makes reports the source `'agent'`, so callbacks, history and analytics tell it apart from a person.

## The Bridge

`createAgent({ allow })` returns three methods that are also its tools:

- `snapshot()` lists what's on the page: `[{ ref: 'c1', component: 'checkbox', label: 'Send a weekly digest', checked: false, actions: ['setChecked'] }]`.
- `act({ steps })` runs steps through each component's `agent.actions`, in order, and resolves with what each did, what opened, what appeared and each field's value. A ref may be a `ref` from the snapshot or a label. A set already at its goal passes and says so (`Volume (c3) is already 50, so nothing changed.`); any other action that changed nothing fails. Text that is one item's value and another item's label chooses the value, and the step's `warning` names both.
- `query({ text, within, kind })` finds components and list items, like a select's options, without listing the whole page.

```ts title="assistant.ts"
import { agentTools, createAgent } from '@wallarm-org/behaviors/agent';

// Create it before the page renders: it hears components as they're made.
export const agent = createAgent({
  // A step on something marked `data-agent-confirm` waits for this answer.
  allow: step => (step.confirm ? window.confirm(step.confirm) : true),
});

/** The tools as JSON Schema, for a model API's `tools` parameter. */
export const tools = agentTools;

export async function subscribeToDigest() {
  const outcome = await agent.act({
    steps: [
      { ref: 'Send a weekly digest', action: 'setChecked', args: [true] },
      { ref: 'Save', action: 'press' },
    ],
  });
  if (!outcome.ok) throw new Error(outcome.error?.message);
}
```

Where an agent answers with generated UI (`@wallarm-org/gen-ui`), `gateActions({ actions, onAction, allow })` asks the same `allow` before an action reaches the app.

`registerTools(agent, { allow })` also registers the three tools with the browser's own agent through WebMCP (`document.modelContext`), where the browser has it; `allow` is required there, since that agent isn't one you wrote.

The page's keyboard shortcuts are known only at runtime, so no documentation or MCP server lists them. Pass `shortcuts.list()` to the model with the snapshot when it should name them to a person ("press ⌘K"): each entry has its `hint` and `description` — see [Platform](platform.md).

## What a Primitive Tells It

A primitive's `agent` key is the whole surface ([Define a Primitive](define-a-primitive.md#agents)):

- `actions` — what an agent may do, each an adapter over `api`: `setValue: (api, value: string) => api.selection.set([value])`. A controlled key needs its `set<Key>` here too; the option schema only checks its argument. The bridge adds only `press`: to a component that is one button with no actions, and to a popup (`open` state, `setOpen`, no `setValue`) for the buttons inside it, by their text.
- `read(state, api)` — extra state it may read; `items(api, state)` — the options of a list.
- `closed: true` — its value is always one of its items (a select, a radio group), so the bridge refuses a name that isn't one; `reveals: true` — its closed items hide other components (tabs, accordion sections), which a step can open first; `shown(state)` — whether it's showing now.
- `secret: true` — its value never reaches the model (a password); `commitsItself: true` — it fires its own commit, like an OTP input when its last cell fills.

The root's accessible name is the component's label, so name every component: an unnamed one is an agent's guess.

## Marks

The marks an app writes on its own elements decide what an agent may do alone. People see no difference: the marks change no behavior, style or ARIA. Each covers its element and everything inside it.

| Mark | Means |
| --- | --- |
| `data-agent-confirm="Send the invoice?"` | A step here waits for `allow`, which sees the text as `step.confirm` |
| `data-agent-human` | Only a person may change it, whatever `allow` answers |
| `data-agent-hidden` | Agents never see what's inside |
| `data-agent-secret` | Values inside read `"[redacted]"` |

```tsx title="Billing.tsx"
import { SwitchControl, SwitchInput, SwitchLabel, SwitchRoot } from '@wallarm-org/behaviors/react';

export function Billing() {
  return (
    <section aria-label='Billing' data-agent-confirm='Change how this account is billed?'>
      <SwitchRoot defaultChecked={false}>
        <SwitchInput />
        <SwitchControl />
        <SwitchLabel>Pay yearly</SwitchLabel>
      </SwitchRoot>
    </section>
  );
}
```

A misspelled mark warns `WDS-B050` in development. A confirm that only a person may answer is `confirm({ requiresHuman: true })` — see [Controllers](controllers.md#ask-a-question).

## Provenance and Analytics

Every change an agent makes carries `details.source === 'agent'` into `on<Key>Change`, `on<Key>Commit`, controllers and `observe`. Agent changes are announced politely, and a popup an agent opens doesn't take the person's focus. An agent closing a dialog counts as dismissing it: `dismissible={false}` [refuses it](customize-a-behavior.md#refuse-a-dismissal).

For analytics, every `act` step dispatches `wds:agent-action` (`AGENT_ACTION_EVENT`) from the component's element, bubbling and composed. Its detail is `{ source: 'agent', component, action, reason, ok, canceled }` — never the step's arguments or values — and `event.target.closest('[data-analytics-id]')` finds the app's own analytics attributes. A press the bridge makes is a real click, so document-level click capture must skip it with `isAgentEvent(event)`; otherwise an agent's press counts as a person's:

```ts title="analytics.ts"
import { AGENT_ACTION_EVENT, isAgentEvent } from '@wallarm-org/behaviors/agent';

const analyticsTarget = (event: Event) =>
  event.target instanceof Element ? event.target.closest('[data-analytics-id]') : null;

export function trackClicks(send: (name: string, data: Record<string, unknown>) => void) {
  const onClick = (event: MouseEvent) => {
    if (isAgentEvent(event)) return;
    const target = analyticsTarget(event);
    if (target) send('click', { id: target.getAttribute('data-analytics-id') });
  };
  const onAgentAction = (event: Event) => {
    // An `AgentActionDetail`: read as `unknown`, it is an object.
    const detail: unknown = event instanceof CustomEvent ? event.detail : null;
    const id = analyticsTarget(event)?.getAttribute('data-analytics-id');
    send('agent-action', { id, ...(typeof detail === 'object' ? detail : null) });
  };
  document.addEventListener('click', onClick, true);
  document.addEventListener(AGENT_ACTION_EVENT, onAgentAction);
  return () => {
    document.removeEventListener('click', onClick, true);
    document.removeEventListener(AGENT_ACTION_EVENT, onAgentAction);
  };
}
```

## Watch, Undo, Preview

- `observe(listener, { within, live })` hears every change to a component, from a person or an agent, with its name, reason, source and the value before. A change made in steps and then committed (a slider's drag) comes once, at the commit, unless `live: true`.
- `elementOf(ref)` is a component's element, for a highlight around what an agent just changed.
- `createHistory(agent)` records changes and puts the page back: `seek(n)`, and `undoSource('agent')` for only what the agent did. Pass `{ by: 'person' }` from a person's Undo button: the changes report `'programmatic'`, with no `wds:agent-action` and no announcement, and what an agent may not change still stays. `describeEntry(entry)` says one in words: "Agent set Region to Frankfurt".
- `stageChanges(agent, changes)` shows an agent's suggestion on the real controls and returns `revert()`, which puts back what each control had.

## An Agent Proposes, a Person Decides

`createPreview` keeps an option being tried in its own state key beside the value: the page renders `preview ?? value`. Give the primitive a `preview` action, and an agent shows an option on the real control without choosing it. The form keeps the committed value and the history records nothing, until a person clicks an option or presses Enter on it. Escape, or focus leaving the group, puts the page back.

```ts title="density.ts"
import { createChange, createPreview, definePrimitive, slotProps } from '@wallarm-org/behaviors';

interface DensityState {
  value: string;
  preview: string | null;
}

export const density = definePrimitive({
  name: 'density',
  // `preview` is controlled too, so a change to it is heard: `onPreviewChange`, `observe`, the agent's step.
  controlled: ['value', 'preview'],
  state: (): DensityState => ({ value: 'default', preview: null }),
  api: ctx => {
    const change = createChange(ctx);
    return createPreview<DensityState>(ctx, {
      key: 'preview',
      slot: 'option',
      value: () => ctx.store.get().value,
      set: (value, details) => change('preview', value, details),
      choose: (key, details) => change('value', key, details),
    });
  },
  agent: { actions: { preview: (api, value: string | null) => api.show(value) } },
  slots: {
    root: {
      role: 'group',
      on: {
        focusout: (event, { el, api }) => {
          if (
            api.dragging() ||
            (event.relatedTarget instanceof Node && el.contains(event.relatedTarget))
          )
            return;
          api.clear({ reason: 'focus-out', event });
        },
      },
    },
    option: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { key }) => ({
        type: 'button',
        'aria-pressed': state.value === key,
        'data-previewing': state.preview === key ? '' : undefined,
      }),
      // A screen reader's click has no pointer behind it.
      press: ({ api, key }, event) => {
        if (event?.detail === 0) api.choose(String(key), { event });
      },
      on: {
        keydown: (event, { api, key }) => api.keydown(event, String(key)),
        pointerdown: (event, { el, api, key }) =>
          api.pointerdown(event, String(key), el.parentElement ?? el),
      },
    },
  },
});
```

An agent can still press the option itself. Where only a person may choose, refuse that step in `allow`; `data-agent-human` would refuse the preview too.

## Test It

`mount(...).asAgent(run)` and `createAgent()` work in jsdom: render the page, `await act(() => agent.act(...))` with React's `act`, and assert the outcome and the sources the callbacks saw. A component that passes `checkComponent` is named, so the bridge can find it.
