# Lab EmptyState — API sketch

The DS `EmptyState` parts (`components/EmptyState`), re-exported: static markup with a `role="status"`
root and a type context, no Ark and no behavior for a behaviors primitive to own, so the twin is the
same code and 1:1 by construction. `EmptyStateLink` is the one copy: the DS part on the lab `Link`
(behaviors `button` primitive), so a disabled link no longer navigates (`link-api` #1). The lab
stories' buttons, field and select are the lab twins.

## Parts

| Part | Element | `data-slot` | Test id | Kernel part |
| --- | --- | --- | --- | --- |
| `EmptyState` | `div` `role="status"` | `empty-state` | the consumer's | none |
| `EmptyStateIllustration` | `div` | `empty-state-illustration` | `{id}--illustration` | none |
| `EmptyStateMessage` | `div` | `empty-state-message` | `{id}--message` | none |
| `EmptyStateTitle` | `p` | `empty-state-title` | `{id}--title` | none |
| `EmptyStateDescription` | `div` (`Text`) | `empty-state-description` | `{id}--description` | none |
| `EmptyStateActions` | `div` | `empty-state-actions` | `{id}--actions` | none |
| `EmptyStateLink` | `a` (lab `Link`) | `button` (the kernel's) | `{id}--link` | `button` root |

## Props

The DS props, unchanged; `EmptyStateLinkProps` is the lab `LinkProps` (`onClick` may return a
Promise, which makes the link pending).

## Migration from `components/EmptyState`

`MIGRATION.md` → `empty-state-api`: `EmptyStateLink`'s `data-slot` is `button`, not
`empty-state-link`; plus `link-api` for the link itself.
