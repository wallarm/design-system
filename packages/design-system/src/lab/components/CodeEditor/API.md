# Lab CodeEditor — API sketch

The DS `CodeEditor`, with the same exports, API and look. No Ark / Zag type or import. Only the
files that reached Ark are twinned; the rest are the DS files, re-exported (`index.ts`). The chrome
around the editor (header, tabs, copy / wrap / fullscreen / show more) is the lab CodeSnippet's.

## Sketch

```tsx
<CodeSnippetAdapterProvider adapter={loadPrismAdapter}>
  <CodeEditorRoot value={value} onChange={setValue} language='http' folds={getHttpFolds}>
    <CodeSnippetHeader>
      <CodeSnippetTitle>Request</CodeSnippetTitle>
      <CodeSnippetActions>
        <CodeSnippetFullscreenButton />
        <CodeSnippetWrapButton />
        <CodeSnippetCopyButton />
      </CodeSnippetActions>
    </CodeSnippetHeader>
    <CodeEditorContent lineNumbers aria-label='HTTP request' />
  </CodeEditorRoot>
</CodeSnippetAdapterProvider>
```

## Parts

| Part | Source | Built on | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `CodeEditorRoot` | lab (`CodeEditorRoot.tsx`, the DS file with the lab frame) | lab `CodeSnippet/internal/CodeSnippetFrame` (kernel `pushLayer` + `trapFocus`) | `code-editor` (in `code-snippet-frame`) | the consumer's; backdrop `--backdrop` |
| `CodeEditorContent` | lab (the DS file, loading the lab engine) | `lib/loadEngine.ts` → `engine/index.ts` | `code-editor-content` | `--content`, `--editor`, `--fallback` |
| engine (`engine/index.ts`) | lab (the DS file with the lab search extension) | CodeMirror 6; every other engine module is DS | — | DS |
| find and replace (`engine/search.ts`, `engine/SearchPanel.tsx`) | lab (the DS files) | lab `Input`, `ToggleButton`, `Button` | `code-editor-search` | `--search`, `--search-input`, `--replace-input`, `--search-*`, `--replace-*` |
| `useCodeEditor`, `httpCompletions`, `CODE_EDITOR_KEYBOARD_HINT`, the types, the context and the other engine modules (gutters, folds, diagnostics, completion, diff, languages, schema, theme) | DS, re-exported or imported | no Ark | DS | DS |

The engine stays a lazy chunk: `index.ts`, `CodeEditorRoot.tsx` and `CodeEditorContent.tsx` reach it
only through `lib/loadEngine.ts`'s `import('../../engine')` (`CodeEditor.test.tsx`).

## Why the engine is copied

The DS engine's `search.ts` renders the DS `SearchPanel`, which reaches Ark through the DS `Input`
(Ark Field context). The engine takes no panel from outside, so the lab copies `engine/index.ts`
(only its `./search` import differs), `search.ts` and `SearchPanel.tsx`. At the swap, a seam in the
DS engine (the panel component passed in, or the DS `Input` on the lab one) removes the copy.

## Props

The DS's, unchanged. Inside the search panel the find field's danger look is the lab `Input`'s
`invalid` (DS `error`); the rendered markup is the same, plus the lab parts' data attributes no DS
class reads (`data-filled` and friends on the input, `data-slot` on the buttons).

## Migration

None for consumers beyond what the parts it is built on carry: `code-snippet-api` (#1–#3: lab
Tabs / Button props on the chrome, Ark markup gone, fullscreen in a modal Drawer makes the page
`inert` instead of `pointer-events: none` on `<body>`), `button-api` and `escape-routing` #1
(Escape inside the editor, closing autocomplete, now wins over the Drawer around it).
