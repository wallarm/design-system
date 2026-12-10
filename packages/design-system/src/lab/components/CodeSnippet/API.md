# Lab CodeSnippet — API sketch

The DS `CodeSnippet` (block) and `InlineCodeSnippet`, with the same exports, API and look. No Ark /
Zag type or import. Only the parts that reached Ark are twinned; the rest are the DS files,
re-exported (`index.ts`).

## Sketch

```tsx
<CodeSnippetAdapterProvider adapter={loadShikiAdapter}>
  <CodeSnippetRoot code={code} language='json' maxLines={20} data-testid='payload'>
    <CodeSnippetHeader>
      <CodeSnippetTabs value={tab} onValueChange={setTab}>
        <CodeSnippetTab value='request'>Request</CodeSnippetTab>
        <CodeSnippetTab value='response'>Response</CodeSnippetTab>
      </CodeSnippetTabs>
      <CodeSnippetActions>
        <CodeSnippetFullscreenButton />
        <CodeSnippetWrapButton />
        <CodeSnippetCopyButton />
      </CodeSnippetActions>
    </CodeSnippetHeader>
    <CodeSnippetContent>
      <CodeSnippetLineNumbers />
      <CodeSnippetCode />
    </CodeSnippetContent>
  </CodeSnippetRoot>
</CodeSnippetAdapterProvider>
```

## Parts

| Part | Source | Built on | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `CodeSnippetRoot` | lab (`CodeSnippetRoot.tsx`, the DS file with the lab frame) | `internal/CodeSnippetFrame.tsx`: kernel `pushLayer` + `trapFocus` | `code-snippet` (in `code-snippet-frame`) | the consumer's; backdrop `--backdrop` |
| `CodeSnippetTabs` | lab | lab `Tabs` / `TabsList` (`small`, `grayscale`) | the lab Tabs' | `--tabs` |
| `CodeSnippetTab` | lab | lab `TabsTrigger` | the lab Tabs' | `--tab` |
| `CodeSnippetContent` | lab (the DS file on the lab ScrollArea) | lab `ScrollArea` | `code-snippet-content` | `--content` |
| `CodeSnippetCopyButton` | lab (the DS file) | lab `Button` + `Copyable` (tooltip) | — | `--copy-button` |
| `CodeSnippetWrapButton` | lab (the DS file) | lab `ToggleButton` + `Tooltip` | — | `--wrap-button` |
| `CodeSnippetFullscreenButton` | lab (the DS file) | lab `Button` + `Tooltip` | — | `--fullscreen-button` |
| `InlineCodeSnippet` | lab | behaviors `Slot` + lab `Copyable` | `inline-code-snippet` | the consumer's |
| `CodeSnippetHeader`, `CodeSnippetTitle`, `CodeSnippetActions`, `CodeSnippetCode`, `CodeSnippetLineNumbers`, `CodeSnippetShowMoreButton` (DS `Button`), `CodeSnippetAdapterProvider`, the adapters, hooks, contexts and fold helpers | DS, re-exported | no Ark | DS | DS |

Syntax highlighting is the DS adapters (`plainAdapter`, `loadShikiAdapter`, `loadPrismAdapter`,
`loadHighlightJsAdapter`): none reaches Ark.

## Fullscreen

The DS frame (one persistent host moved between its inline placeholder and `<body>`, never
remounting) with Zag swapped out. While fullscreen the host is a `dialog` layer whose logical parent
is the overlay around the snippet (`useLayerParent`), so a lab Drawer / Dialog keeps it out of its
inert outside and stays open; outside presses and focus never exit. Escape reaches the layer after
the content's own handlers (an inner `preventDefault()` keeps fullscreen), the backdrop exits, and
the parent closing exits. Focus is trapped in the host and returns on exit to what had it on entry;
overlays opened inside nest under the layer, so Escape closes them first.

## Props

The DS's, unchanged, except where a part inherits a lab twin's props: `CodeSnippetTab` takes the lab
`TabsTriggerProps`, `CodeSnippetCopyButton` / `CodeSnippetFullscreenButton` the lab `ButtonProps`
(no `as`; `onClick(event, details)`), `CodeSnippetWrapButton` the DS `ToggleButtonProps`.

## Differences from DS

`MIGRATION.md` → `code-snippet-api`.
