<!-- // Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified. -->
# Build an interface from DS components

DS ships the components, their props and examples, and guidelines for whole pages. This file says how to find them; the DS MCP gives the details, so props are never copied here.

## 1. Wire the DS MCP

The MCP server `@wallarm-org/mcp` answers from the installed DS version. If the project has no `.mcp.json` entry for it, add one (the key is `@wallarm-org/mcp`; consumer repos and their hooks call its tools by that name):

```json
{
  "mcpServers": {
    "@wallarm-org/mcp": {
      "command": "npx",
      "args": ["-y", "@wallarm-org/mcp"]
    }
  }
}
```

Restart the agent session after adding it. When MCP tools can't be loaded, read `node_modules/@wallarm-org/design-system/dist/guidelines/` instead: `rules.md` first, then `foundations/`, `patterns/` and `templates/`.

## 2. Find the components

- **A whole page** (a list page, a settings page, a detail drawer, an empty state): `list_guidelines({ kind: 'pattern' })` and `list_guidelines({ kind: 'template' })`, then `get_guideline` for the one that fits. Its example names the components and their composition.
- **One component**: `search_component({ query: '<what a person needs>' })`, then `get_component({ name })` for its import, props, variants and sub-components, and `get_example` for a story's code. `search_component` knows aliases, like `modal` for `Dialog`.
- **Tokens**: `search_token` and `get_token_category` for colors, spacing and type.

| A person needs to | Start with |
| --- | --- |
| Type text, a number, a password, a date | `Input`, `NumberInput`, `PasswordInput`, `DateInput`, inside `Field` |
| Pick one of a few options | `Radio`, `SegmentedControl`, `Select` |
| Pick from a long list | `Select`, `FilterDropdown` |
| Turn a setting on or off | `Switch`, `Checkbox` |
| Confirm or edit in an overlay | `Dialog`, `Drawer`, `Popover` |
| Run one of several actions | `DropdownMenu`, `SplitButton` |
| Read rows of data | `Table` (row actions in the master cell's menu, never an actions column) |
| Move between sections | `Tabs`, `SegmentedTabs`, `Stepper` |
| Be told something happened | `Toast`, `Alert`, `Banner` |

When `search_component` finds nothing that fits, that part is path 2: [create-component.md](create-component.md).

## 3. Put the parts together

- Nest the sub-components as `get_component` shows. `asChild` is the only way to change a part's element, like a menu item that's a link; there's no `as` prop.
- Placement of a popover, tooltip, menu or select goes in one `positioning` object.
- Overlays start closed. Open them from state (`open`, `onOpenChange`), not from a trigger's `onClick`.
- Forms: wrap each control in `Field` with its label, description and error. Pass `required`, `disabled` and `readOnly` like native ones.
- Give each part a `data-testid` from the root's cascade; tests find it by that.

## 4. State

Use the default prop to start (`defaultValue`, `defaultOpen`, `defaultChecked`). Control it only when the app needs the value, with the value prop and the change callback `get_component` lists. Read the callback's signature there: DS components on Ark pass Ark's details object, while parts built on behaviors pass `(value, details)` with `details.reason`, `details.source` (`'agent'` for an agent's change) and `details.cancel()`.

## 5. Test it

Test what you wired: names, values, callbacks, what submits, where focus goes when a dialog closes. DS components are tested already: don't run `checkPattern` on them. Then the agent test, [agent-ready.md](agent-ready.md#prove-it-with-a-test), for the components built on behaviors.
