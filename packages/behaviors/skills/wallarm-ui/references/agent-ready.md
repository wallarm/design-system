<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Make it agent-ready

An app built on `@wallarm-org/behaviors` can let an agent read its components and call their actions directly, through `createAgent` from `@wallarm-org/behaviors/agent`, instead of clicking through the page. An interface is agent-ready when an agent can find every control by name, call what it needs, and the app sees each change as the agent's and can refuse it.

The full page is [Agents](../../../docs/guides/agents.md) (`node_modules/@wallarm-org/behaviors/docs/guides/agents.md`).

**What the bridge sees.** Every component built on a behaviors primitive joins the bridge on its own: React parts, `mount`ed primitives, and plain inputs joined with `useNativeField`. DS components on Ark are invisible to it until DS moves onto behaviors: in an interface mixing both, only the behaviors parts are in `snapshot()`.

## The checklist

1. **Every control has a name.** The bridge's `label` is the accessible name: a label part, `FieldLabel`, or `aria-label`. Labels should be unique where they sit, because a step finds its component by label (`{ ref: 'Project name', … }`).
   - A label matches every label that holds its words, and an exact match doesn't win. "Tip" and "Custom tip" collide. Give each control in a row a verb of its own ("Open Water the plants"), so none is the bare title.
   - Items and tabs are named by their visible text.
   - A dialog with several triggers has no name while it's closed: keep its content mounted so its title names it. Give each row a menu trigger named for its row (`aria-label="Actions for Jane Doe"`). Many rows can share one menu, tooltip or hover card: give each trigger a `value` (the row's key) and a `payload`; the popup opens for the trigger pressed and reads `api.payload()`, and `onPayloadChange` hears another trigger take it over. While a modal is open, a name means what a person can reach: "Delete" names the dialog's Delete button, not each row's behind it, and a name only the page behind fits fails with what is open.
   - A component with no name, state or actions, like an unlabelled scroll area, is left out of `snapshot()`. So is one inside `inert` content within a component in reach, like a link in a menu trigger's inert value: it's that trigger's text. What an open modal made inert stays listed as out of reach, also around a modal opened in place inside a scroll area. A tooltip's text doesn't make its trigger's name ambiguous.
2. **Every control an agent should use is a behaviors part.** `snapshot()` lists only components on behaviors. A plain `<button>` or a bare `<input>` is invisible, so an agent can't press or fill it: render a text field as `InputRoot`, `TextareaRoot` or `PasswordInputRoot`, or join a plain one with `useNativeField`, and make the action that completes a step one of the parts too.
3. **State flows through change callbacks.** Keep app state in sync through `onValueChange` and the other `on<Key>Change` callbacks, not DOM listeners. Agent changes call the component's api, not keyboard or pointer handlers, so checks in `onKeyDown` or `onClick` never see them. In the callback, `details.source === 'agent'` tells an agent's change apart, and `details.cancel()` refuses it. What a popup shows comes from app state, not a trigger's `onClick`: an agent can open it with `setOpen`, which runs no click.
4. **Mark what needs a person.** Four attributes, and only these four; each covers its element and everything inside it:
   - `data-agent-confirm="<what it does>"` on anything an agent must not do alone, like delete, pay or send. The sentence is for the person who'll be asked: "Deletes the project and all its files". For a confirm dialog, put it on the confirming button, not the trigger or the content.
   - `data-agent-human` on what only a person may change, whatever `allow` answers. A confirm only a person may answer is `confirm({ requiresHuman: true })`.
   - `data-agent-secret` on a field an agent may fill but never read.
   - `data-agent-hidden` on a region an agent shouldn't see at all, like recovery codes.
5. **Your own primitives say what they do.** Every `definePrimitive` ends with an `agent` key:

   ```ts
   agent: { actions: { setValue: (api, value: number) => api.set(value) } },
   ```

   | Key | Use it when |
   | --- | --- |
   | `actions` | Always. The api methods an agent may call, each an adapter over `api`, `set<Key>` for a controlled key included. The bridge adds only `press`: to a component that is one button with no actions, and to a popup (`open` state, `setOpen`, no `setValue`) for the buttons inside it, by their text. Don't write an action for those. |
   | `read(state, api)` | It has state an agent should read beside the controlled keys. |
   | `items(api, state)` | Its items aren't in the state's `items`. Return `{ value, label }` objects. A step's `setValue` takes an item by its label and passes its `value`, each label of a list value too (one label is a list of one), so your action takes values and never maps labels itself. Offer `setValue` only when an item's value is one it takes. A value that is a whole structure, like a tree of nodes or a week of events, gets actions over one item instead (`move(id, target)`). Items that are parts come from an `api` method over `ctx.parts()` ([`Part`](../../../docs/behaviors/watchers.md)): `[...ctx.parts()].filter(part => part.slot === 'chip').map(part => ({ value: part.key, label: labelOf(part.el) }))`. An action that takes items (move, remove) takes their labels and resolves them through `items`: a step can't guess keys. |
   | `closed: true` | Its value is always one of its items, like a select's or a radio group's: the bridge refuses a name that isn't one. |
   | `reveals: true` | Its closed items hide other components, like tabs or accordion sections: a step can open one first. |
   | `shown(state)` | It only matters sometimes, like a field's error while it has one. |
   | `secret: true` | Its value must never reach a model, like a PIN. |
   | `commitsItself: true` | It fires its own commit, like an OTP input when its last cell fills. |

6. **An agent may propose what a person decides.** For a choice a person should see first, like a theme or a layout, give the primitive a `preview` action ([`createPreview`](../../../docs/behaviors/preview.md)): the agent shows an option on the real control, and the value changes only when the person keeps it.
7. **Unsaved work survives an agent.** An agent closing a dialog is a dismissal, so `dismissible={false}` refuses it and `onDismissAttempt` hears `source: 'agent'`.

## Connect the bridge

Create the bridge once, in the browser, before the page renders:

```ts
import { agentTools, createAgent, registerTools } from '@wallarm-org/behaviors/agent';

export const agent = createAgent({
  allow: step => (step.confirm ? askThePerson(step.confirm) : true),
});
export const tools = agentTools;

declare function askThePerson(question: string): Promise<boolean>;
```

- `agent.snapshot()` lists the components, their state and their `actions`. `agent.act({ steps })` runs steps in order. `agent.query({ text, within, kind })` finds components and list items.
- **Your own model:** `agentTools` has the three tools' names, descriptions and JSON Schemas. Route each tool call to the matching method on `agent` and return its result.
- **A browser agent (WebMCP):** `registerTools(agent, { allow })` returns the unregister. It does nothing in a browser without `document.modelContext`. Ask the person in one place: when the bridge's own `allow` already asks, pass `allow: () => true` here.
- `allow` returns `true`, `false`, or a `Promise<boolean>`. Without it, steps on `data-agent-confirm` fail.

## Generated UI

`@wallarm-org/gen-ui` lets an agent answer with components from a catalog. A component you built joins one as an entry (`defineComponent`: a name, a description, a zod schema and a `View`) after two checks, with sample props that cover each of its looks. The `View` is a convenience wrapper built from the component's exported parts (`<Rating><RatingStar …/></Rating>`), never a replacement for them:

- `checkEntry(entry, samples)` returns `[]`.
- `checkComponent` on `guarded(entry)` reports no `conventions` problem: tokens and recipes only, no raw color.

```tsx
const View = guarded(entry);

expect(checkEntry(entry, samples)).toEqual([]);
for (const props of samples) {
  const report = await checkComponent(
    () => {
      const el = render(<View props={props} />).container.firstElementChild;
      if (!el) throw new Error('Nothing rendered');
      return el;
    },
    { name: entry.name },
  );
  expect(report.problems.filter(problem => problem.check === 'conventions')).toEqual([]);
}
```

Give the surface `onAction={gateActions({ actions, onAction, allow })}` with the bridge's own `allow`: each generated action is then a step with `component: 'gen-ui'`, and an action declared with `confirm` asks the person as `data-agent-confirm` does.

## Analytics

Every `act` step dispatches `wds:agent-action` (`AGENT_ACTION_EVENT`) from the component's element, with `{ source: 'agent', component, action, reason, ok, canceled }` and never the step's values. A press the bridge makes is a real click, so document-level click capture skips it with `isAgentEvent(event)`; otherwise an agent's press counts as a person's. [Agents](../../../docs/guides/agents.md) has the listener.

## Prove it with a test

Write this test for every interface with behaviors parts. It runs in jsdom with Testing Library, after the [jsdom stubs](testing.md#jsdom). Swap `@rstest/core` for the project's runner:

```tsx
import { expect, test } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';
import { ProjectSettings } from './ProjectSettings';

test('an agent can find and change every setting', async () => {
  const agent = createAgent();
  render(<ProjectSettings />);

  const components = agent
    .snapshot()
    .filter(
      entry => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed',
    );
  for (const entry of components) {
    expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
  }
  const labels = components.map(entry => entry.label);
  for (const label of ['Project name', 'Visibility', 'Weekly digest']) {
    expect(labels, `${label} is missing from the snapshot`).toContain(label);
  }

  // `act` lets React finish each step's render, with no "not wrapped in act" warnings.
  const result = await act(() =>
    agent.act({
      steps: [
        { ref: 'Project name', action: 'setValue', args: ['Atlas'] },
        { ref: 'Weekly digest', action: 'setChecked', args: [true] },
      ],
    }),
  );
  expect(result.ok, result.error?.message).toBe(true);
  expect(screen.getByLabelText<HTMLInputElement>('Project name').value).toBe('Atlas');
});
```

- Create one bridge per test file, and unmount between tests: the bridge remembers components earlier tests removed as `offPage`.
- `more` and `closed` aren't controls: they end a list cut short, or one with closed tabs or sections (a primitive with `agent.reveals`). Don't filter anything else out of the label check. An unnamed entry is a control an agent can't find: name it or hide it.
- List every control the task names in the `labels` check, and add one `act` step for each, in the words a person would use. A failed step's `error.message` says why, like an ambiguous label with each match's ref.
- For a `data-agent-confirm` control, give the bridge an `allow` you can flip, and assert the step is refused, then runs:

  ```ts
  let approve = false;
  const agent = createAgent({ allow: step => !step.confirm || approve });
  const remove = { steps: [{ ref: 'Delete project', action: 'press', args: ['Delete forever'] }] };

  expect((await act(() => agent.act(remove))).ok).toBe(false);
  approve = true;
  expect((await act(() => agent.act(remove))).ok).toBe(true);
  ```

- A `set<Key>` step whose value stays as it was fails ("didn't take") after waiting about a second for a parent to take it, over 3 s in jsdom: give such a test a 10 s timeout. So an action refuses a bad argument, like a ninth star of five, by changing nothing; one whose value is an object or a list of objects also returns `false`, since the bridge can't compare those. Other actions can return `ok: true` for a change a callback cancelled: check the DOM or the callback too.
- For a primitive on its own, `mount(...).asAgent(run)` from `@wallarm-org/behaviors/testing` runs `run` as an agent: its changes report `source: 'agent'`.

Also look at the snapshot once by hand (`console.log(JSON.stringify(agent.snapshot(), null, 2))`): every entry should have a label a person would recognize, the actions you expect, and no `"actions": []` on a primitive of yours that should do something.
