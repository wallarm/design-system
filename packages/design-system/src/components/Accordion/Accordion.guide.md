---
examples: [Secondary, Section, SectionWithActions, Multiple, LongTitlePrimary, Disabled]
---

## About

Accordion stacks sections behind their own headers and opens each one on demand. It is for content the user needs only some of the time: advanced settings, per-item details, a long page that reads better folded. For a few main sections that people switch between often, `Tabs` is the closer fit.

By default one section is open at a time and the open one can be closed again. The look comes from `variant`, set once on the root.

| Option | What it gives |
| --- | --- |
| `variant='primary'` | A 40px row with the chevron before the title. The default |
| `variant='secondary'` | A compact, muted row for dense or nested groups |
| `variant='section'` | A bordered panel row with the chevron on the right and room for actions |
| `multiple` | Several sections open at once |
| `collapsible={false}` | One section always stays open |
| `disabled` | The whole accordion, or one `AccordionItem`, stops answering |

## Anatomy

| Element | Description |
| --- | --- |
| `AccordionItem` | Required. One section. Its `value` is the id used by `value` and `defaultValue`. |
| `AccordionTrigger` | Required. The header button with the title and the chevron. |
| `AccordionContent` | Required. The part that opens under the header. |
| `AccordionActions` | Optional. Buttons beside the trigger, in the `section` variant only. A click on them does not open the section. |

## Best practices

- Do: Use for secondary or lengthy content that most people skip most of the time.
- Do: Give every header a title that says what is inside. Folded content cannot be scanned.
- Do: Turn on `multiple` when people compare or come back to several sections.
- Do: Put header buttons in `AccordionActions`, never inside the trigger.
- Do: Nest one level at most, with the `secondary` variant inside. A deeper structure is a `TreeView`.
- Don't: Hide content that everyone reads top to bottom. Use `Heading` instead and leave it on the page.
- Don't: Use for a few primary sections switched between often. Use `Tabs` instead.
- Don't: Use for switching the view of the same content. Use `SegmentedControl` instead.
- Don't: Fold one or two short items. Show them inline.

### The title says what is inside

A folded section shows only its title, so the title does the whole job.

```dodont
do: SpecificTitles | Each title names its content, so the reader opens only what they need.
dont: VagueTitles | "More" and "Other" force a click on every section to find anything.
```

## Content

- Sentence case, no period at the end.
- Keep a title to a few words. It stays on one line and is cut with an ellipsis when it does not fit.
- A count next to the title is a `NumericBadge` inside the trigger.

## Accessibility

Accordion is fully usable from the keyboard: every header is a real button, and the arrow keys move between headers.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the next header or to a control inside an open section |
| [[Enter]] or [[Space]] | Opens or closes the section in focus |
| [[↓]] [[↑]] | Move focus to the next or the previous header |
| [[Home]] [[End]] | Move focus to the first or the last header |

### Focus

- Keyboard focus draws a 3px ring around the header.
- A disabled header is dimmed and does not open.
- Buttons in `AccordionActions` are separate stops after their header.

### Screen readers

- Each header is a button that reports whether its section is expanded.
- An open section is a region named by its header.
- The chevron is hidden from screen readers.

### Your part

- Do: Write titles that make sense alone: "Request headers", not "Details".
- Do: Give icon-only buttons in `AccordionActions` an `aria-label`.
- Don't: Put a button or a link inside `AccordionTrigger`. A button inside a button cannot be reached.
- Don't: Fold an error or anything the user must see to finish the task.

## Related

- `Tabs`: a few primary sections, one in view at a time.
- `SegmentedControl`: a compact switch between views of the same content.
- `Heading`: sections that stay open on the page.
