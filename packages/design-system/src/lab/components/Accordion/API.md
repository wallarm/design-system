# Lab Accordion — API sketch

Accordion on the behaviors `accordion` primitive (APG `accordion`, open items through the
`createDisclosure` behavior), styled 1:1 like `components/Accordion`. No Ark/Zag type or import;
flat named exports only.

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `Accordion` | `div` | — | `accordion` | `{id}` |
| `AccordionItem` | `div` | — | `accordion-item` | `{id}--item-{value}` |
| `AccordionTrigger` | `button` (inside a `div` heading, internal) | `button` in `heading` | `accordion-trigger` (heading: `accordion-heading`) | `{id}--item-{value}--trigger` (heading `…--heading`, chevron `…--indicator`, both new) |
| `AccordionActions` | `div` | — | `accordion-actions` | `{id}--item-{value}--actions` |
| `AccordionContent` | `div` | `region` | `accordion-content` | `{id}--item-{value}--content` |

`AccordionTrigger` renders the chevron (`data-slot='accordion-indicator'`, internal, not exported)
exactly as today. The heading wrapper is new: APG requires each header button inside a heading,
and Ark renders none.

## Props

```ts
type AccordionValueChangeReason = DisclosureReason;   // 'trigger-press' | 'list-navigation' | 'find-in-page' | 'imperative'
type AccordionValueChangeDetails = ChangeDetails<AccordionValueChangeReason>; // reason, event, cancel()

interface AccordionBaseProps
  extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>, TestableProps {
  variant?: 'primary' | 'secondary' | 'section'; // default 'primary'
  disabled?: boolean;                            // disables every item
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;           // aria-level of each header, default 3
  asChild?: boolean;
}
interface AccordionSingleProps extends AccordionBaseProps {
  multiple?: false;
  value?: string | null;         // the open item; null = none
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: AccordionValueChangeDetails) => void;
  collapsible?: boolean;         // default true: the open item can be closed
}
interface AccordionMultipleProps extends AccordionBaseProps {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: AccordionValueChangeDetails) => void;
  collapsible?: undefined;       // multiple items always close
}
type AccordionProps = AccordionSingleProps | AccordionMultipleProps;

interface AccordionItemProps extends Omit<ComponentPropsWithRef<'div'>, 'value'> {
  value: string; disabled?: boolean; asChild?: boolean;
}
interface AccordionTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'disabled' | 'value'>, TestableProps {
  asChild?: boolean; // the item's value and disabled reach the button from AccordionItem
}
interface AccordionContentProps extends ComponentPropsWithRef<'div'>, TestableProps {
  asChild?: boolean;
}
interface AccordionActionsProps extends HTMLAttributes<HTMLDivElement> { ref?; children } // as today
```

Rules (spec §5.6): one triad `value`/`defaultValue`/`onValueChange` for the open items (1);
`(value, details)` with `cancel()` (2); `string | null` without `multiple`, `string[]` with it — a
discriminated union (3); only DS/behaviors and DOM types (4); `Accordion*` flat part names,
`disabled` on `Accordion` and `AccordionItem` (5); `ref` and consumer props on the `button` and the
`region`, the item and root on their `div` (6); `asChild`, `className`, `style` on every kernel part
(7); styling keys on `data-slot`, `data-state`, `data-disabled`, `data-orientation`, `:disabled` (8);
`variant`, `multiple`, `collapsible`, `headingLevel` are props (9); test ids cascade as today, plus
`--heading` and `--indicator` (10).

## Usage

```tsx
const [open, setOpen] = useState<string | null>('general');

const handleValueChange = (next: string | null, details: AccordionValueChangeDetails) => {
  if (hasUnsavedChanges) details.cancel(); // keep the section open
  else setOpen(next);
};

<Accordion value={open} onValueChange={handleValueChange} data-testid='settings'>
  <AccordionItem value='general'>
    <AccordionTrigger>General</AccordionTrigger>
    <AccordionContent>…</AccordionContent>
  </AccordionItem>
  <AccordionItem value='advanced' disabled>
    <AccordionTrigger>Advanced</AccordionTrigger>
    <AccordionContent>…</AccordionContent>
  </AccordionItem>
</Accordion>
```

## Migration (`MIGRATION.md` → `accordion-api`)

| Today | Lab |
| --- | --- |
| `Accordion` | `Accordion` |
| `value`, `defaultValue` as `string[]` | `string \| null` (single, the default); `string[]` with `multiple` |
| `onValueChange({ value })` (Ark `ValueChangeDetails`) | `onValueChange(value, details)` — `details.cancel()` vetoes |
| `AccordionValueChangeDetails` type (Ark `{ value: string[] }`) | `AccordionValueChangeDetails` (`{ reason, event?, cancel(), canceled }`; the value is the first argument) |
| `variant`, `multiple`, `collapsible` (default `true`), `disabled`, `className`, `data-testid` | same; `collapsible` only without `multiple` (multiple items always close) |
| — | `headingLevel`, `ref`, `asChild`, any `div` prop on the root (new) |
| `AccordionItem` `value`, `disabled`, `className`, `ref`, `div` props | same; `asChild` new |
| `AccordionTrigger` `children`, `className`, `ref`, button props | same, minus `disabled`/`value` (set them on `AccordionItem`); the button now sits in a `role="heading"` element (`aria-level` from `headingLevel`); `asChild` new |
| `AccordionContent` `children`, `className`, `ref`, `div` props | same |
| `AccordionActions` | same component |
| `AccordionVariant` type | same |
| test ids `{id}`, `--item-{value}`, `--trigger`, `--actions`, `--content` | same; `--heading` and `--indicator` new |
| `data-scope`/`data-part`, Zag ids | gone; style on `data-slot` and state attributes |
| the open header that can't collapse: no ARIA hint | `aria-disabled` on it (ARIA only: the click still does nothing, as in Ark) |

Behavior is Ark's: Enter/Space toggle, ArrowUp/ArrowDown wrap and Home/End move between enabled
headers, every enabled header is a tab stop, and a closing panel stays shown until its close
animation ends.
