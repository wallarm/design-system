import { type FC, type ReactNode, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/CodeEditor/CodeEditor.stories';
import {
  EDITING_REQUEST,
  type TabId as FixtureTabId,
  httpFolds,
  isTabId as isFixtureTabId,
  LONG_DOCUMENT,
  RULE_SCHEMA,
  TAB_DOCUMENTS,
} from '../../../components/CodeEditor/story-content/_storyFixtures';
import { VStack } from '../../../components/Stack';
import { Info, Skull, TriangleAlert } from '../../../icons';
import { Button } from '../Button';
import {
  CodeSnippetActions,
  CodeSnippetAdapterProvider,
  CodeSnippetCode,
  CodeSnippetContent,
  CodeSnippetCopyButton,
  CodeSnippetFullscreenButton,
  CodeSnippetHeader,
  CodeSnippetLineNumbers,
  CodeSnippetRoot,
  CodeSnippetShowMoreButton,
  type CodeSnippetSize,
  CodeSnippetTab,
  CodeSnippetTabs,
  CodeSnippetTitle,
  CodeSnippetWrapButton,
  type FoldRegion,
  getHttpFolds,
  type LineConfig,
  loadPrismAdapter,
  loadShikiAdapter,
} from '../CodeSnippet';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '../Drawer';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import {
  CODE_EDITOR_KEYBOARD_HINT,
  CodeEditorContent,
  type CodeEditorDiagnostic,
  type CodeEditorLanguage,
  CodeEditorRoot,
} from './index';

const DESCRIPTION = [
  'The lab CodeEditor above, today’s `CodeEditor` below, in the same state: the DS editor on the lab CodeSnippetFrame (a behaviors layer and focus trap for fullscreen), the lab CodeSnippet chrome, and the find and replace panel on the lab Input, ToggleButton and Button.',
  'Look and behavior are meant to be the same: typing, undo, multi-cursor, find and replace, folds, show more, wrap, copy, fullscreen (Escape and a drawer around it), tabs with their own history, read-only, diagnostics, completions and diff. The CodeMirror engine, its gutters, folds, diagnostics and completions are the DS modules, unchanged.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/CodeEditor',
  component: CodeEditorRoot,
  parameters: { layout: 'padded', docs: { description: { component: DESCRIPTION } } },
} satisfies Meta<typeof CodeEditorRoot>;

export default meta;

type Story = StoryFn<typeof meta>;

const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;
const label = 'text-xs text-text-secondary mb-8';

const side = (lab: ReactNode, ds: ReactNode) => (
  <VStack gap={32} align='stretch'>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      {lab}
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      {ds}
    </div>
  </VStack>
);

// --- Sample documents ---

const jsonCode = `{
    "name": "@wallarm-org/sdk",
    "version": "1.0.0",
    "dependencies": {
        "react": "^19.0.0",
        "typescript": "^5.0.0"
    }
}`;

const sampleCode = `const greeting = "Hello, World!";
console.log(greeting);

function add(a, b) {
    return a + b;
}

export default add;`;

const colorsCode = `Line 1: Default (no color)
Line 2: Danger color
Line 3: Warning color
Line 4: Info color
Line 5: Success color
Line 6: Brand color
Line 7: AI color
Line 8: Neutral color`;

const diffCode = `const greeting = "Hello";
console.log("old message");
console.log("new message");
console.log("another new line");

export default greeting;`;

const annotatedHeadersCode = `Host: inventory.example.com
User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)
AppleWebKit/537.36
Accept: application/json, text/plain, */*
Accept-Language: en-US,en;q=0.9
Connection: keep-alive
Cache-Control: no-cache`;

const rangesCode = `GET /api/v2/users HTTP/1.1
Host: inventory.example.com
User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)
Accept: application/json, text/plain, */*
Accept-Language: en-US,en;q=0.9
Connection: keep-alive
X-Forwarded-For: 192.168.1.100
Cache-Control: no-cache`;

const httpRequestCode = `POST /api/v2/rules HTTP/1.1
Host: api.wallarm.com
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9
Content-Type: application/json
Accept: application/json

{
  "action": "block",
  "point": ["header", "X-Forwarded-For"],
  "enabled": true
}`;

const httpResponseCode = `HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
X-Request-Id: abc-123-def-456
Cache-Control: no-store

{
    "users": [
        { "id": 1, "name": "Alice" },
        { "id": 2, "name": "Bob" }
    ],
    "total": 42
}`;

const foldableRequestCode = `GET /api/v2/users HTTP/1.1
Host: api.example.com
Accept: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9
X-Request-ID: abc-123
Content-Type: application/json
Cache-Control: no-cache

{
  "filter": {
    "status": "active",
    "role": "admin"
  },
  "pagination": {
    "page": 1,
    "limit": 50
  }
}`;

const foldableResponseCode = `HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
X-Request-ID: abc-123
X-RateLimit-Remaining: 98
Cache-Control: private, max-age=0

{
  "data": [
    { "id": 1, "name": "Alice", "role": "admin" },
    { "id": 2, "name": "Bob", "role": "admin" }
  ],
  "meta": {
    "total": 2,
    "page": 1,
    "limit": 50
  }
}`;

const showMoreCode = `Host: inventory.example.com
User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)
Referer: https://app.example.com/dashboard
Accept: application/json, text/plain, */*
Accept-Language: en-US,en;q=0.9
Connection: keep-alive
Cache-Control: no-cache
Referer: https://app.example.com/dashboard
Accept: application/json, text/plain, */*
Accept-Language: en-US,en;q=0.9
Connection: keep-alive
Cache-Control: no-cache`;

const showMoreThresholdCode = `Host: inventory.example.com
User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)
Referer: https://app.example.com/dashboard
Accept: application/json, text/plain, */*
Accept-Language: en-US,en;q=0.9
Connection: keep-alive
Cache-Control: no-cache
Authorization: Bearer token123
X-Request-ID: abc-def-ghi`;

const longCode = `const veryLongVariableName = "This is a very long string that will demonstrate line wrapping behavior when the content exceeds the container width";
console.log(veryLongVariableName);`;

const bashCode = `npm install @wallarm-org/sdk
npm run build
npm run test`;

const tabDocuments = {
  request: httpRequestCode,
  response: `HTTP/1.1 201 Created
Content-Type: application/json
Location: /api/v2/rules/42

{
  "id": 42,
  "action": "block"
}`,
} satisfies Record<string, string>;

type TabId = keyof typeof tabDocuments;

const isTabId = (value: string): value is TabId => value === 'request' || value === 'response';

// --- Shared line configs and fold functions ---

const tooltipPrefix = (icon: ReactNode, text: string): ReactNode => (
  <Tooltip>
    <TooltipTrigger>{icon}</TooltipTrigger>
    <TooltipContent>{text}</TooltipContent>
  </Tooltip>
);

const colorLines: Record<number, LineConfig> = {
  2: { color: 'danger' },
  3: { color: 'warning' },
  4: { color: 'info' },
  5: { color: 'success' },
  6: { color: 'brand' },
  7: { color: 'ai' },
  8: { color: 'neutral' },
};

const diffLines: Record<number, LineConfig> = {
  2: { color: 'danger', prefix: '-' },
  3: { color: 'success', prefix: '+' },
  4: { color: 'success', prefix: '+' },
};

const iconLines: Record<number, LineConfig> = {
  3: { color: 'danger', prefix: tooltipPrefix(<Skull />, 'Malicious user agent') },
  5: { color: 'warning', prefix: tooltipPrefix(<TriangleAlert />, 'Unusual language list') },
  7: { color: 'info', prefix: tooltipPrefix(<Info />, 'Caching disabled') },
};

const rangeLines: Record<number, LineConfig> = {
  4: { color: 'danger', ranges: [{ start: 8, end: 24 }] },
  7: { color: 'info', ranges: [{ start: 17, end: 30 }] },
};

const wrapDiffLines: Record<number, LineConfig> = {
  1: { color: 'danger', prefix: '-' },
  2: { color: 'success', prefix: '+' },
};

const parityColorLines: Record<number, LineConfig> = {
  ...colorLines,
  1: { prefix: tooltipPrefix(<Info />, 'Untouched line') },
  2: { color: 'danger', prefix: '-' },
  5: { color: 'success', prefix: '+' },
};

/** Module-level so the function identity is stable across renders. */
const foldRequestHeadersCollapsed = (
  value: string,
  { startingLineNumber }: { startingLineNumber: number },
): FoldRegion[] => getHttpFolds(value, { startingLineNumber, headers: { defaultCollapsed: true } });

const foldHttp = (
  value: string,
  { startingLineNumber }: { startingLineNumber: number },
): FoldRegion[] => getHttpFolds(value, { startingLineNumber });

const parityCollapsedFolds = getHttpFolds(foldableRequestCode, {
  headers: { defaultCollapsed: true },
});

// --- Core stories ---

/**
 * A controlled editor: `value` plus `onChange`, like any input. With no adapter in scope the
 * text is plain, exactly as `CodeSnippet` renders it without a provider.
 */
export const Default: Story = () => {
  const [value, setValue] = useState(jsonCode);

  return side(
    <div style={{ width: '600px' }}>
      <CodeEditorRoot
        value={value}
        onChange={setValue}
        language='json'
        data-testid='code-editor-default'
      >
        <CodeEditorContent lineNumbers aria-label='Package manifest' />
      </CodeEditorRoot>
    </div>,
    <Ds.Default />,
  );
};

/**
 * The `CodeSnippet` header works unchanged: a title and the copy, wrap and fullscreen buttons.
 * Copy puts the edited value on the clipboard, and fullscreen keeps the undo history.
 */
export const WithHeader: Story = () => {
  const [value, setValue] = useState(jsonCode);

  return side(
    <div style={{ width: '600px' }}>
      <CodeEditorRoot
        value={value}
        onChange={setValue}
        language='json'
        data-testid='code-editor-with-header'
      >
        <CodeSnippetHeader>
          <CodeSnippetTitle>rule.json</CodeSnippetTitle>
          <CodeSnippetActions>
            <CodeSnippetCopyButton />
            <CodeSnippetWrapButton />
            <CodeSnippetFullscreenButton />
          </CodeSnippetActions>
        </CodeSnippetHeader>
        <CodeEditorContent lineNumbers aria-label='Rule JSON' />
      </CodeEditorRoot>
    </div>,
    <Ds.WithHeader />,
  );
};

/**
 * Without a header, `CodeSnippetActions` as a direct child floats over the top-right of the
 * editor, as it does over a snippet.
 */
export const FloatingActions: Story = () => {
  const [value, setValue] = useState(sampleCode);

  return side(
    <div style={{ width: '320px' }}>
      <CodeEditorRoot
        value={value}
        onChange={setValue}
        language='text'
        data-testid='code-editor-floating-actions'
      >
        <CodeSnippetActions>
          <CodeSnippetWrapButton />
          <CodeSnippetCopyButton />
        </CodeSnippetActions>
        <CodeEditorContent lineNumbers aria-label='Sample code' />
      </CodeEditorRoot>
    </div>,
    <Ds.FloatingActions />,
  );
};

/**
 * `lineNumbers` on `CodeEditorContent` is the equivalent of `CodeSnippetLineNumbers`, and
 * `startingLineNumber` renumbers the gutter for a fragment taken from a longer file.
 */
export const LineNumbersAndStartingLine: Story = () =>
  side(
    <VStack gap={16}>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>lineNumbers</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={sampleCode}
            language='text'
            data-testid='code-editor-line-numbers'
          >
            <CodeEditorContent lineNumbers aria-label='Sample code' />
          </CodeEditorRoot>
        </div>
      </VStack>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>startingLineNumber = 97</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={sampleCode}
            language='text'
            startingLineNumber={97}
            data-testid='code-editor-starting-line'
          >
            <CodeEditorContent lineNumbers aria-label='Sample code from line 97' />
          </CodeEditorRoot>
        </div>
      </VStack>
    </VStack>,
    <Ds.LineNumbersAndStartingLine />,
  );

/**
 * `lines` uses the same `LineConfig` as CodeSnippet: seven semantic colours, text prefixes for a
 * hand-made diff, and ReactNode prefixes such as a tooltipped icon (the lab Tooltip here).
 */
export const LineColorsAndPrefixes: Story = () =>
  side(
    <VStack gap={16}>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>colours</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={colorsCode}
            language='text'
            lines={colorLines}
            data-testid='code-editor-line-colors'
          >
            <CodeEditorContent lineNumbers aria-label='Line colours' />
          </CodeEditorRoot>
        </div>
      </VStack>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>text prefixes</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={diffCode}
            language='text'
            lines={diffLines}
            data-testid='code-editor-line-diff'
          >
            <CodeEditorContent lineNumbers aria-label='Diff prefixes' />
          </CodeEditorRoot>
        </div>
      </VStack>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>ReactNode prefixes with tooltips</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={annotatedHeadersCode}
            language='text'
            lines={iconLines}
            data-testid='code-editor-line-icons'
          >
            <CodeEditorContent lineNumbers aria-label='Annotated headers' />
          </CodeEditorRoot>
        </div>
      </VStack>
    </VStack>,
    <Ds.LineColorsAndPrefixes />,
  );

/**
 * `ranges` colours character offsets inside a line (start inclusive, end exclusive). The line
 * keeps its background, and only the range gets the colour.
 */
export const Ranges: Story = () =>
  side(
    <div style={{ width: '600px' }}>
      <CodeEditorRoot
        defaultValue={rangesCode}
        language='text'
        lines={rangeLines}
        data-testid='code-editor-ranges'
      >
        <CodeEditorContent lineNumbers aria-label='Request with ranges' />
      </CodeEditorRoot>
    </div>,
    <Ds.Ranges />,
  );

/**
 * `language='http'` under Prism. The colours come from the adapter and the structure (start
 * line, headers, JSON body) comes from the editor's own HTTP grammar.
 */
export const HttpRequestWithPrism: Story = () => {
  const [value, setValue] = useState(httpRequestCode);

  return side(
    <CodeSnippetAdapterProvider adapter={loadPrismAdapter}>
      <div style={{ width: '600px' }}>
        <CodeEditorRoot
          value={value}
          onChange={setValue}
          language='http'
          data-testid='code-editor-http-request'
        >
          <CodeEditorContent lineNumbers aria-label='HTTP request' />
        </CodeEditorRoot>
      </div>
    </CodeSnippetAdapterProvider>,
    <Ds.HttpRequestWithPrism />,
  );
};

/**
 * The response side under Shiki. After an edit, highlighting is repainted in the background,
 * so for a moment you may see the previous colours mapped through your change.
 */
export const HttpResponseWithShiki: Story = () => {
  const [value, setValue] = useState(httpResponseCode);

  return side(
    <CodeSnippetAdapterProvider adapter={loadShikiAdapter}>
      <div style={{ width: '600px' }}>
        <CodeEditorRoot
          value={value}
          onChange={setValue}
          language='http'
          data-testid='code-editor-http-response'
        >
          <CodeEditorContent lineNumbers aria-label='HTTP response' />
        </CodeEditorRoot>
      </div>
    </CodeSnippetAdapterProvider>,
    <Ds.HttpResponseWithShiki />,
  );
};

/**
 * `folds` as a function of the value: `getHttpFolds` runs again after edits, so adding a header
 * grows the headers fold. Collapsed state is kept by fold `id`. The second editor starts at
 * line 100, and the fold function gets the same offset.
 */
export const HttpFolds: Story = () => {
  const [request, setRequest] = useState(foldableRequestCode);
  const [response, setResponse] = useState(foldableResponseCode);

  return side(
    <VStack gap={16}>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>headers collapsed by default</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            value={request}
            onChange={setRequest}
            language='http'
            folds={foldRequestHeadersCollapsed}
            data-testid='code-editor-http-folds-request'
          >
            <CodeEditorContent lineNumbers aria-label='Foldable HTTP request' />
          </CodeEditorRoot>
        </div>
      </VStack>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>startingLineNumber = 100</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            value={response}
            onChange={setResponse}
            language='http'
            startingLineNumber={100}
            folds={foldHttp}
            data-testid='code-editor-http-folds-response'
          >
            <CodeEditorContent lineNumbers aria-label='Foldable HTTP response' />
          </CodeEditorRoot>
        </div>
      </VStack>
    </VStack>,
    <Ds.HttpFolds />,
  );
};

/**
 * `maxLines` limits the height, and the editor scrolls inside it (no rows are removed). The
 * button appears on its own when at least three lines are hidden. Render
 * `CodeSnippetShowMoreButton` yourself only to pass props to the real button.
 */
export const ShowMore: Story = () =>
  side(
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '500px' }}>
      <div>
        <p className='sb-annotation mb-8'>12 lines, clamped at 7 — 5 hidden</p>
        <CodeEditorRoot
          defaultValue={showMoreCode}
          language='text'
          maxLines={7}
          data-testid='code-editor-show-more'
        >
          <CodeEditorContent aria-label='Request headers' />
        </CodeEditorRoot>
      </div>
      <div>
        <p className='sb-annotation mb-8'>9 lines, clamped at 7 — 2 hidden, no button</p>
        <CodeEditorRoot
          defaultValue={showMoreThresholdCode}
          language='text'
          maxLines={7}
          data-testid='code-editor-show-more-threshold'
        >
          <CodeEditorContent aria-label='Request headers' />
        </CodeEditorRoot>
      </div>
      <div>
        <p className='sb-annotation mb-8'>the button rendered by hand</p>
        <CodeEditorRoot
          defaultValue={showMoreCode}
          language='text'
          maxLines={7}
          data-testid='code-editor-show-more-manual'
        >
          <CodeEditorContent aria-label='Request headers' />
          <CodeSnippetShowMoreButton data-analytics-id='CODE_EDITOR_SHOW_MORE' />
        </CodeEditorRoot>
      </div>
    </div>,
    <Ds.ShowMore />,
  );

/**
 * Wrapping can be uncontrolled (`defaultWrapLines`, driven by the wrap button) or controlled
 * (`wrapLines` plus `onWrapLinesChange`). Colour sticks and prefixes stay on the first visual row.
 */
export const Wrap: Story = () => {
  const [wrap, setWrap] = useState(true);

  return side(
    <VStack gap={16}>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>no wrapping</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={longCode}
            language='text'
            lines={wrapDiffLines}
            data-testid='code-editor-wrap-off'
          >
            <CodeEditorContent lineNumbers aria-label='Long lines' />
          </CodeEditorRoot>
        </div>
      </VStack>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>defaultWrapLines + wrap button</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={longCode}
            language='text'
            defaultWrapLines
            lines={wrapDiffLines}
            data-testid='code-editor-wrap-uncontrolled'
          >
            <CodeSnippetActions>
              <CodeSnippetWrapButton />
            </CodeSnippetActions>
            <CodeEditorContent lineNumbers aria-label='Long lines, wrapped' />
          </CodeEditorRoot>
        </div>
      </VStack>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>controlled — wrapLines = {String(wrap)}</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={longCode}
            language='text'
            wrapLines={wrap}
            onWrapLinesChange={setWrap}
            data-testid='code-editor-wrap-controlled'
          >
            <CodeSnippetActions>
              <CodeSnippetWrapButton />
            </CodeSnippetActions>
            <CodeEditorContent lineNumbers aria-label='Long lines, controlled wrap' />
          </CodeEditorRoot>
        </div>
      </VStack>
    </VStack>,
    <Ds.Wrap />,
  );
};

/**
 * The same three sizes as CodeSnippet: `sm` (12px, default), `md` (14px) and `lg` (16px), each
 * on 20px rows.
 */
export const Sizes: Story = () =>
  side(
    <VStack gap={16}>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>sm (default)</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={bashCode}
            language='bash'
            size='sm'
            data-testid='code-editor-size-sm'
          >
            <CodeEditorContent lineNumbers aria-label='Install commands, small' />
          </CodeEditorRoot>
        </div>
      </VStack>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>md</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={bashCode}
            language='bash'
            size='md'
            data-testid='code-editor-size-md'
          >
            <CodeEditorContent lineNumbers aria-label='Install commands, medium' />
          </CodeEditorRoot>
        </div>
      </VStack>
      <VStack align='start' gap={4}>
        <span className='sb-annotation'>lg</span>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={bashCode}
            language='bash'
            size='lg'
            data-testid='code-editor-size-lg'
          >
            <CodeEditorContent lineNumbers aria-label='Install commands, large' />
          </CodeEditorRoot>
        </div>
      </VStack>
    </VStack>,
    <Ds.Sizes />,
  );

/**
 * `readOnly` lets you select, search and copy without focusing the code or showing a caret. Use
 * it when the value can change elsewhere but not here. If it never changes, use `CodeSnippet`.
 */
export const ReadOnly: Story = () =>
  side(
    <div style={{ width: '600px' }}>
      <CodeEditorRoot
        value={httpResponseCode}
        language='http'
        readOnly
        data-testid='code-editor-read-only'
      >
        <CodeSnippetHeader>
          <CodeSnippetTitle>Response</CodeSnippetTitle>
          <CodeSnippetActions>
            <CodeSnippetCopyButton />
          </CodeSnippetActions>
        </CodeSnippetHeader>
        <CodeEditorContent lineNumbers aria-label='HTTP response, read only' />
      </CodeEditorRoot>
    </div>,
    <Ds.ReadOnly />,
  );

/**
 * Tabs swap `value`, and `documentId` swaps the editor's whole state with it, so each tab keeps
 * its own undo history, selection and collapsed folds.
 */
export const Tabs: Story = () => {
  const [tab, setTab] = useState<TabId>('request');
  const [docs, setDocs] = useState<Record<TabId, string>>(tabDocuments);
  const handleChange = (value: string) => setDocs(prev => ({ ...prev, [tab]: value }));
  const handleTabChange = (value: string) => {
    if (isTabId(value)) setTab(value);
  };

  return side(
    <div style={{ width: '600px' }}>
      <CodeEditorRoot
        documentId={tab}
        value={docs[tab]}
        onChange={handleChange}
        language='http'
        data-testid='code-editor-tabs'
      >
        <CodeSnippetHeader>
          <CodeSnippetTabs value={tab} onValueChange={handleTabChange}>
            <CodeSnippetTab value='request' data-testid='code-editor-tabs--tab-request'>
              Request
            </CodeSnippetTab>
            <CodeSnippetTab value='response' data-testid='code-editor-tabs--tab-response'>
              Response
            </CodeSnippetTab>
          </CodeSnippetTabs>
          <CodeSnippetActions>
            <CodeSnippetCopyButton />
          </CodeSnippetActions>
        </CodeSnippetHeader>
        <CodeEditorContent lineNumbers aria-label='HTTP message' />
      </CodeEditorRoot>
    </div>,
    <Ds.Tabs />,
  );
};

// --- Parity stories: CodeSnippet above, read-only CodeEditor below, identical props ---

interface ParityPairProps {
  testId: string;
  code: string;
  language: CodeEditorLanguage;
  lines?: Record<number, LineConfig>;
  folds?: FoldRegion[];
  /** Initial wrapping for both (the wrap button toggles each one) */
  wrapLines?: boolean;
  size?: CodeSnippetSize;
  maxLines?: number;
  /** Shared chrome (header, tabs, actions), rendered before the content in both roots */
  children?: ReactNode;
}

/** DS `ParityPair` as a plain function (no state), on the lab parts. */
const parityPair = ({
  testId,
  code,
  language,
  lines,
  folds,
  wrapLines,
  size,
  maxLines,
  children,
}: ParityPairProps) => (
  <VStack gap={16}>
    <VStack align='start' gap={4}>
      <span className='sb-annotation'>CodeSnippet</span>
      <div style={{ width: '600px' }}>
        <CodeSnippetRoot
          code={code}
          language={language}
          lines={lines}
          folds={folds}
          wrapLines={wrapLines}
          size={size}
          maxLines={maxLines}
          data-testid={`${testId}-snippet`}
        >
          {children}
          <CodeSnippetContent>
            <CodeSnippetLineNumbers />
            <CodeSnippetCode />
          </CodeSnippetContent>
        </CodeSnippetRoot>
      </div>
    </VStack>
    <VStack align='start' gap={4}>
      <span className='sb-annotation'>CodeEditor (readOnly)</span>
      <div style={{ width: '600px' }}>
        <CodeEditorRoot
          value={code}
          language={language}
          lines={lines}
          folds={folds}
          defaultWrapLines={wrapLines}
          size={size}
          maxLines={maxLines}
          readOnly
          data-testid={`${testId}-editor`}
        >
          {children}
          <CodeEditorContent lineNumbers aria-label='Parity editor' />
        </CodeEditorRoot>
      </div>
    </VStack>
  </VStack>
);

/** Header with tabs, a title-less tab strip and header actions — the same element in both roots. */
const PARITY_HEADER_FRAME = (
  <CodeSnippetHeader>
    <CodeSnippetTabs defaultValue='request'>
      <CodeSnippetTab value='request'>Request</CodeSnippetTab>
      <CodeSnippetTab value='response'>Response</CodeSnippetTab>
    </CodeSnippetTabs>
    <CodeSnippetActions>
      <CodeSnippetWrapButton />
      <CodeSnippetCopyButton />
      <CodeSnippetFullscreenButton />
    </CodeSnippetActions>
  </CodeSnippetHeader>
);

/** Floating actions (no header) — the same element in both roots. */
const PARITY_FLOATING_FRAME = (
  <CodeSnippetActions>
    <CodeSnippetWrapButton />
    <CodeSnippetCopyButton />
  </CodeSnippetActions>
);

/**
 * Parity check: the same code and props in CodeSnippet and in a read-only CodeEditor should look
 * identical. Accepted differences: a native thin scrollbar, and CodeMirror's caret and selection
 * layer (shown only while focused).
 */
export const ParityDefault: Story = () =>
  side(
    parityPair({ testId: 'parity-default', code: sampleCode, language: 'text' }),
    <Ds.ParityDefault />,
  );

/**
 * Parity check with line colours, text prefixes and a tooltipped icon prefix: same stick, same
 * tint, same prefix column.
 */
export const ParityLineColors: Story = () =>
  side(
    parityPair({
      testId: 'parity-line-colors',
      code: colorsCode,
      language: 'text',
      lines: parityColorLines,
    }),
    <Ds.ParityLineColors />,
  );

/**
 * Parity check with the headers fold collapsed: same chevrons and the same summary row in place
 * of the hidden lines.
 */
export const ParityFoldsCollapsed: Story = () =>
  side(
    parityPair({
      testId: 'parity-folds-collapsed',
      code: foldableRequestCode,
      language: 'text',
      folds: parityCollapsedFolds,
    }),
    <Ds.ParityFoldsCollapsed />,
  );

/**
 * Parity check for an HTTP request with a JSON body, both under the same Prism provider: token
 * colours come from the same adapter.
 */
export const ParityHttpPrism: Story = () =>
  side(
    <CodeSnippetAdapterProvider adapter={loadPrismAdapter}>
      {parityPair({ testId: 'parity-http-prism', code: httpRequestCode, language: 'http' })}
    </CodeSnippetAdapterProvider>,
    <Ds.ParityHttpPrism />,
  );

/** Parity check for `ranges`: the same bold, coloured spans inside the same tinted lines. */
export const ParityRanges: Story = () =>
  side(
    parityPair({
      testId: 'parity-ranges',
      code: rangesCode,
      language: 'text',
      lines: rangeLines,
    }),
    <Ds.ParityRanges />,
  );

/**
 * Parity check for wrapped lines: long lines break at the same points and line numbers stay on
 * the first row of each wrapped line.
 */
export const ParityWrap: Story = () =>
  side(
    parityPair({ testId: 'parity-wrap', code: longCode, language: 'text', wrapLines: true }),
    <Ds.ParityWrap />,
  );

/** Parity check for the three sizes: the same font size, line height and gutter padding per size. */
export const ParitySizes: Story = () =>
  side(
    <VStack gap={24}>
      {parityPair({ testId: 'parity-size-sm', code: bashCode, language: 'bash', size: 'sm' })}
      {parityPair({ testId: 'parity-size-md', code: bashCode, language: 'bash', size: 'md' })}
      {parityPair({ testId: 'parity-size-lg', code: bashCode, language: 'bash', size: 'lg' })}
    </VStack>,
    <Ds.ParitySizes />,
  );

/**
 * Parity check for the shared frame: a header with tabs and actions, and floating actions
 * without a header, sit in the same place with the same spacing.
 */
export const ParityFrame: Story = () =>
  side(
    <VStack gap={24}>
      {parityPair({
        testId: 'parity-frame-header',
        code: sampleCode,
        language: 'text',
        children: PARITY_HEADER_FRAME,
      })}
      {parityPair({
        testId: 'parity-frame-floating',
        code: sampleCode,
        language: 'text',
        children: PARITY_FLOATING_FRAME,
      })}
    </VStack>,
    <Ds.ParityFrame />,
  );

/** Parity check for `maxLines`: the same clamped height and the same "Show N more lines" button. */
export const ParityShowMore: Story = () =>
  side(
    parityPair({ testId: 'parity-show-more', code: showMoreCode, language: 'text', maxLines: 7 }),
    <Ds.ParityShowMore />,
  );

// --- Languages ---

const PYTHON_SAMPLE = `from dataclasses import dataclass


@dataclass
class Rule:
    action: str
    point: list[str]
    enabled: bool = True


def active(rules: list[Rule]) -> list[Rule]:
    return [r for r in rules if r.enabled]
`;
const LUA_SAMPLE = `local cjson = require("cjson")

local BLOCKED = { "10.0.0.1", "10.0.0.2" }

local function check(ctx)
  local ip = ngx.var.remote_addr
  for _, blocked in pairs(BLOCKED) do
    if ip ~= blocked then goto continue end
    ngx.log(ngx.WARN, "blocked ", ip)
    ngx.exit(403)
    ::continue::
  end
  ngx.say(cjson.encode({ ok = true, count = #BLOCKED }))
end

return { check = check }
`;
const JSON_SAMPLE = `{
  "action": "block",
  "point": ["header", "X-Forwarded-For"],
  "enabled": true,
  "threshold": 42
}
`;
const JAVASCRIPT_SAMPLE = `export async function fetchRules(client, { limit = 50 } = {}) {
  const res = await client.get('/api/v2/rules', { params: { limit } });
  return res.data.filter(rule => rule.enabled);
}
`;
const TYPESCRIPT_SAMPLE = `interface Rule {
  action: 'block' | 'monitor';
  point: string[];
  enabled: boolean;
}

export const activeRules = (rules: readonly Rule[]): Rule[] =>
  rules.filter((rule): rule is Rule => rule.enabled);
`;
const YAML_SAMPLE = `rules:
  - action: block
    point: [header, X-Forwarded-For]
    enabled: true
  - action: monitor
    point: [query, id]
    enabled: false
`;

interface LanguageSample {
  id: string;
  label: string;
  language: CodeEditorLanguage;
  value: string;
}

const LANGUAGE_SAMPLES = [
  { id: 'python', label: 'Python', language: 'python', value: PYTHON_SAMPLE },
  { id: 'json', label: 'JSON', language: 'json', value: JSON_SAMPLE },
  { id: 'javascript', label: 'JavaScript', language: 'javascript', value: JAVASCRIPT_SAMPLE },
  { id: 'typescript', label: 'TypeScript', language: 'typescript', value: TYPESCRIPT_SAMPLE },
  { id: 'yaml', label: 'YAML', language: 'yaml', value: YAML_SAMPLE },
  { id: 'lua', label: 'Lua', language: 'lua', value: LUA_SAMPLE },
] as const satisfies readonly LanguageSample[];

/**
 * Colours come from the adapter (Shiki here); JavaScript, TypeScript, Python and Lua parsers load
 * on first use. Each editor is uncontrolled here (DS: a controlled one per sample, same behavior).
 */
export const Languages: Story = () =>
  side(
    <CodeSnippetAdapterProvider adapter={loadShikiAdapter}>
      <VStack gap={16}>
        {LANGUAGE_SAMPLES.map(sample => (
          <VStack key={sample.id} align='start' gap={4}>
            <span className='sb-annotation'>{sample.label}</span>
            <div style={{ width: '600px' }}>
              <CodeEditorRoot
                defaultValue={sample.value}
                language={sample.language}
                data-testid={`lang-${sample.id}`}
              >
                <CodeSnippetHeader>
                  <CodeSnippetTitle>{sample.label}</CodeSnippetTitle>
                  <CodeSnippetActions>
                    <CodeSnippetCopyButton />
                  </CodeSnippetActions>
                </CodeSnippetHeader>
                <CodeEditorContent lineNumbers aria-label={`${sample.label} example`} />
              </CodeEditorRoot>
            </div>
          </VStack>
        ))}
      </VStack>
    </CodeSnippetAdapterProvider>,
    <Ds.Languages />,
  );

// --- Syntax errors ---

interface SyntaxErrorSample {
  language: CodeEditorLanguage;
  label: string;
  value: string;
}

/** One intentionally broken sample per language with a structure parser. */
const SYNTAX_ERROR_SAMPLES = [
  { language: 'json', label: 'JSON', value: '{\n  "action": "block"\n  "enabled": true\n}\n' },
  { language: 'yaml', label: 'YAML', value: 'rules:\n  - action: block\n    point: [header, id\n' },
  {
    language: 'javascript',
    label: 'JavaScript',
    value: 'function fetchRules( {\n  return client.get("/api/v2/rules");\n}\n',
  },
  { language: 'typescript', label: 'TypeScript', value: 'let limit: = 50;\n' },
  { language: 'python', label: 'Python', value: 'def active(:\n    pass\n' },
  { language: 'lua', label: 'Lua', value: 'local limit = = 50\nreturn limit\n' },
  {
    language: 'http',
    label: 'HTTP',
    value: 'POST /rules HTTP/1.1\nContent-Type: application/json\n\n{\n  "action": "block",\n}\n',
  },
] as const satisfies readonly SyntaxErrorSample[];

const countLabel = (count: number) => (count === 1 ? '1 diagnostic' : `${count} diagnostics`);

/**
 * Syntax errors for every language with a structure parser: JSON and an HTTP JSON body use the
 * precise `JSON.parse` message, JavaScript and TypeScript use Babel, Lua uses luaparse (first
 * error only), YAML and Python report Lezer error nodes. Hover an underline to read the message;
 * the count below each editor comes from `onDiagnosticsChange`. Bash and plain text have no
 * syntax diagnostics.
 */
export const SyntaxErrors: Story = () => {
  const [counts, setCounts] = useState<Partial<Record<CodeEditorLanguage, number>>>({});
  const countHandlers = Object.fromEntries(
    SYNTAX_ERROR_SAMPLES.map(({ language }) => [
      language,
      (diagnostics: CodeEditorDiagnostic[]) =>
        setCounts(prev => ({ ...prev, [language]: diagnostics.length })),
    ]),
  );

  return side(
    <CodeSnippetAdapterProvider adapter={loadShikiAdapter}>
      <VStack gap={16}>
        {SYNTAX_ERROR_SAMPLES.map(sample => (
          <VStack key={sample.language} align='start' gap={4}>
            <span className='sb-annotation'>{sample.label}</span>
            <div style={{ width: '600px' }}>
              <CodeEditorRoot
                defaultValue={sample.value}
                language={sample.language}
                onDiagnosticsChange={countHandlers[sample.language]}
                data-testid={`syntax-${sample.language}`}
              >
                <CodeEditorContent lineNumbers aria-label={`Broken ${sample.label} example`} />
              </CodeEditorRoot>
            </div>
            <span className='sb-annotation' data-testid={`syntax-${sample.language}--count`}>
              {countLabel(counts[sample.language] ?? 0)}
            </span>
          </VStack>
        ))}
      </VStack>
    </CodeSnippetAdapterProvider>,
    <Ds.SyntaxErrors />,
  );
};

const DIFF_ORIGINAL = `POST /api/v2/users HTTP/1.1
Host: api.wallarm.com
Content-Type: application/json
X-Request-Id: 42

{
  "name": "Ann",
  "role": "viewer"
}`;

const DIFF_MODIFIED = `POST /api/v2/users HTTP/1.1
Host: api.wallarm.com
Content-Type: application/json
Authorization: Bearer <token>

{
  "name": "Ann",
  "role": "admin"
}`;

const DIFF_WRAP_ORIGINAL = `GET /api/v2/rules HTTP/1.1
Host: api.wallarm.com
X-Debug-Trace: gateway=eu-central-1;route=/api/v2/rules;upstream=rules-service;sampled=true;span=9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
Accept: application/json`;

const DIFF_WRAP_MODIFIED = `GET /api/v2/rules HTTP/1.1
Host: api.wallarm.com
Accept: application/json`;

const analyticsRequest = `POST /api/v1/rules HTTP/1.1
Host: api.example.com
Content-Type: application/json
Authorization: Bearer token123

{
  "action": "block"
}`;

const analyticsFolds: FoldRegion[] = [
  {
    id: 'headers',
    startLine: 2,
    endLine: 4,
    label: 'Headers',
    toggleProps: { 'data-analytics-id': 'CODE_EDITOR_FOLD_HEADERS' },
    summaryProps: { 'data-analytics-id': 'CODE_EDITOR_EXPAND_HEADERS' },
  },
];

/**
 * `original` turns on diff mode: added and changed lines read as `success` lines with a `+`,
 * removed lines as `danger` rows with a `-` and no line number. The rows stay editable, and the
 * diff updates as you type.
 */
export const Diff: Story = () => {
  const [value, setValue] = useState(DIFF_MODIFIED);

  return side(
    <CodeEditorRoot
      data-testid='code-editor-diff'
      language='http'
      original={DIFF_ORIGINAL}
      value={value}
      onChange={setValue}
    >
      <CodeEditorContent aria-label='Request draft compared with the stored request' lineNumbers />
    </CodeEditorRoot>,
    <Ds.Diff />,
  );
};

/**
 * With wrapping on, a removed line longer than the frame wraps inside its `danger` row and its
 * `-` marker stays on the first visual row, beside where the line starts.
 */
export const DiffWrapLines: Story = () => {
  const [value, setValue] = useState(DIFF_WRAP_MODIFIED);

  return side(
    <div className='w-480'>
      <CodeEditorRoot
        data-testid='code-editor-diff-wrap'
        language='http'
        original={DIFF_WRAP_ORIGINAL}
        value={value}
        onChange={setValue}
        defaultWrapLines
      >
        <CodeEditorContent aria-label='Request without the debug header' lineNumbers />
      </CodeEditorRoot>
    </div>,
    <Ds.DiffWrapLines />,
  );
};

/**
 * Where analytics attributes land. `data-*` / `aria-*` / `id` on `CodeEditorContent` reach the
 * typing surface (`role="textbox"`), chrome buttons take them directly, and fold buttons take
 * them through `toggleProps` / `summaryProps`. Popups drawn by the editor (autocomplete,
 * tooltips, search panel) are not attributable — see `CodeEditor/ANALYTICS_GAPS.md`.
 */
export const AnalyticsAttributes: Story = () =>
  side(
    <CodeEditorRoot
      data-testid='analytics-editor'
      language='http'
      defaultValue={analyticsRequest}
      folds={analyticsFolds}
    >
      <CodeSnippetHeader>
        <CodeSnippetTitle>Request</CodeSnippetTitle>
        <CodeSnippetActions>
          <CodeSnippetCopyButton data-analytics-id='CODE_EDITOR_COPY' />
          <CodeSnippetWrapButton data-analytics-id='CODE_EDITOR_WRAP' />
          <CodeSnippetFullscreenButton data-analytics-id='CODE_EDITOR_FULLSCREEN' />
        </CodeSnippetActions>
      </CodeSnippetHeader>
      <CodeEditorContent
        aria-label='HTTP request'
        lineNumbers
        data-analytics-id='CODE_EDITOR_REQUEST'
        data-analytics-props='{"surface":"rule-editor"}'
      />
    </CodeEditorRoot>,
    <Ds.AnalyticsAttributes />,
  );

/** Its own id: the DS half below renders `code-editor-editing-workflow-hint`. */
const HINT_ID = 'lab-code-editor-editing-workflow-hint';

/**
 * A controlled HTTP request with header and body folds and a JSON Schema on the body —
 * `retries` breaks the schema's maximum on purpose, so the underline and its hover message
 * are part of the example. The editor's description points at `CODE_EDITOR_KEYBOARD_HINT`.
 */
export const EditingWorkflow: Story = () => {
  const [value, setValue] = useState(EDITING_REQUEST);

  return side(
    <div className='w-640'>
      <CodeEditorRoot
        value={value}
        onChange={setValue}
        language='http'
        folds={httpFolds}
        schema={RULE_SCHEMA}
        data-testid='editing'
      >
        <CodeSnippetHeader>
          <CodeSnippetTitle>Request</CodeSnippetTitle>
          <CodeSnippetActions>
            <CodeSnippetFullscreenButton />
            <CodeSnippetWrapButton />
            <CodeSnippetCopyButton />
          </CodeSnippetActions>
        </CodeSnippetHeader>
        <CodeEditorContent lineNumbers aria-label='HTTP request' aria-describedby={HINT_ID} />
      </CodeEditorRoot>
      <span id={HINT_ID} className='sr-only'>
        {CODE_EDITOR_KEYBOARD_HINT}
      </span>
    </div>,
    <Ds.EditingWorkflow />,
  );
};

/**
 * Each tab passes its own `documentId`, so switching swaps in that document's undo history,
 * selection and collapsed folds instead of replacing the text of one shared document.
 */
export const TabsKeepHistory: Story = () => {
  const [tab, setTab] = useState<FixtureTabId>('request');
  const [documents, setDocuments] = useState<Record<FixtureTabId, string>>(TAB_DOCUMENTS);
  const handleChange = (value: string) => setDocuments(previous => ({ ...previous, [tab]: value }));
  const handleTabChange = (next: string) => {
    if (isFixtureTabId(next)) setTab(next);
  };

  return side(
    <div className='w-480'>
      <CodeEditorRoot
        documentId={tab}
        value={documents[tab]}
        onChange={handleChange}
        language='json'
        data-testid='tabs-editor'
      >
        <CodeSnippetHeader>
          <CodeSnippetTabs value={tab} onValueChange={handleTabChange}>
            <CodeSnippetTab value='request' data-testid='tabs-editor--tab-request'>
              Request
            </CodeSnippetTab>
            <CodeSnippetTab value='response' data-testid='tabs-editor--tab-response'>
              Response
            </CodeSnippetTab>
          </CodeSnippetTabs>
        </CodeSnippetHeader>
        <CodeEditorContent lineNumbers aria-label='Rule check payload' />
      </CodeEditorRoot>
    </div>,
    <Ds.TabsKeepHistory />,
  );
};

/**
 * 2 000 read-only lines clamped by `maxLines` — the top of the envelope the colour painter is
 * built for, where `readOnly` still lets the text be selected, searched and copied.
 */
export const LongDocument: Story = () =>
  side(
    <div className='w-640'>
      <CodeEditorRoot
        defaultValue={LONG_DOCUMENT}
        readOnly
        language='json'
        maxLines={12}
        data-testid='long-document'
      >
        <CodeEditorContent lineNumbers aria-label='Access log' />
      </CodeEditorRoot>
    </div>,
    <Ds.LongDocument />,
  );

/**
 * Fullscreen opened from a modal `Drawer` (the lab one) stacks above it as a nested layer: the
 * editor and its buttons take pointer and keyboard input, and Escape leaves fullscreen while the
 * drawer stays open.
 */
export const FullscreenInsideDrawer: Story = () => {
  const [value, setValue] = useState(jsonCode);

  return side(
    <Drawer>
      <DrawerTrigger asChild>
        <Button variant='outline' color='neutral'>
          Open Drawer
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Rule</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <CodeEditorRoot value={value} onChange={setValue} language='json'>
            <CodeSnippetHeader>
              <CodeSnippetTitle>rule.json</CodeSnippetTitle>
              <CodeSnippetActions>
                <CodeSnippetFullscreenButton />
                <CodeSnippetCopyButton />
              </CodeSnippetActions>
            </CodeSnippetHeader>
            <CodeEditorContent lineNumbers aria-label='Rule JSON' />
          </CodeEditorRoot>
        </DrawerBody>
      </DrawerContent>
    </Drawer>,
    <Ds.FullscreenInsideDrawer />,
  );
};
