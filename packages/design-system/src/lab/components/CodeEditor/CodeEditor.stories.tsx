import { type ReactNode, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DSCodeEditor from '../../../components/CodeEditor';
import {
  EDITING_REQUEST,
  type TabId as FixtureTabId,
  httpFolds,
  isTabId as isFixtureTabId,
  LONG_DOCUMENT,
  RULE_SCHEMA,
  TAB_DOCUMENTS,
} from '../../../components/CodeEditor/story-content/_storyFixtures';
import * as DSCodeSnippet from '../../../components/CodeSnippet';
import { VStack } from '../../../components/Stack';
import { Info, Skull, TriangleAlert } from '../../../icons';
import * as DS from '../../../index';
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
const label = 'text-xs text-text-secondary mb-8';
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
  3: {
    color: 'danger',
    prefix: (
      <Tooltip>
        <TooltipTrigger>
          <Skull />
        </TooltipTrigger>
        <TooltipContent>Malicious user agent</TooltipContent>
      </Tooltip>
    ),
  },
  5: {
    color: 'warning',
    prefix: (
      <Tooltip>
        <TooltipTrigger>
          <TriangleAlert />
        </TooltipTrigger>
        <TooltipContent>Unusual language list</TooltipContent>
      </Tooltip>
    ),
  },
  7: {
    color: 'info',
    prefix: (
      <Tooltip>
        <TooltipTrigger>
          <Info />
        </TooltipTrigger>
        <TooltipContent>Caching disabled</TooltipContent>
      </Tooltip>
    ),
  },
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
  1: {
    prefix: (
      <Tooltip>
        <TooltipTrigger>
          <Info />
        </TooltipTrigger>
        <TooltipContent>Untouched line</TooltipContent>
      </Tooltip>
    ),
  },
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
  // DS: Default (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsValue, setDsValue] = useState(jsonCode);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            value={value}
            onChange={setValue}
            language='json'
            data-testid='code-editor-default'
          >
            <CodeEditorContent lineNumbers aria-label='Package manifest' />
          </CodeEditorRoot>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div style={{ width: '600px' }}>
          <DSCodeEditor.CodeEditorRoot
            value={dsValue}
            onChange={setDsValue}
            language='json'
            data-testid='code-editor-default'
          >
            <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Package manifest' />
          </DSCodeEditor.CodeEditorRoot>
        </div>
      </div>
    </VStack>
  );
};

/**
 * The `CodeSnippet` header works unchanged: a title and the copy, wrap and fullscreen buttons.
 * Copy puts the edited value on the clipboard, and fullscreen keeps the undo history.
 */
export const WithHeader: Story = () => {
  const [value, setValue] = useState(jsonCode);
  // DS: WithHeader (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsValue, setDsValue] = useState(jsonCode);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div style={{ width: '600px' }}>
          <DSCodeEditor.CodeEditorRoot
            value={dsValue}
            onChange={setDsValue}
            language='json'
            data-testid='code-editor-with-header'
          >
            <DSCodeSnippet.CodeSnippetHeader>
              <DSCodeSnippet.CodeSnippetTitle>rule.json</DSCodeSnippet.CodeSnippetTitle>
              <DSCodeSnippet.CodeSnippetActions>
                <DSCodeSnippet.CodeSnippetCopyButton />
                <DSCodeSnippet.CodeSnippetWrapButton />
                <DSCodeSnippet.CodeSnippetFullscreenButton />
              </DSCodeSnippet.CodeSnippetActions>
            </DSCodeSnippet.CodeSnippetHeader>
            <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Rule JSON' />
          </DSCodeEditor.CodeEditorRoot>
        </div>
      </div>
    </VStack>
  );
};

/**
 * Without a header, `CodeSnippetActions` as a direct child floats over the top-right of the
 * editor, as it does over a snippet.
 */
export const FloatingActions: Story = () => {
  const [value, setValue] = useState(sampleCode);
  // DS: FloatingActions (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsValue, setDsValue] = useState(sampleCode);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div style={{ width: '320px' }}>
          <DSCodeEditor.CodeEditorRoot
            value={dsValue}
            onChange={setDsValue}
            language='text'
            data-testid='code-editor-floating-actions'
          >
            <DSCodeSnippet.CodeSnippetActions>
              <DSCodeSnippet.CodeSnippetWrapButton />
              <DSCodeSnippet.CodeSnippetCopyButton />
            </DSCodeSnippet.CodeSnippetActions>
            <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Sample code' />
          </DSCodeEditor.CodeEditorRoot>
        </div>
      </div>
    </VStack>
  );
};

/**
 * `lineNumbers` on `CodeEditorContent` is the equivalent of `CodeSnippetLineNumbers`, and
 * `startingLineNumber` renumbers the gutter for a fragment taken from a longer file.
 */
export const LineNumbersAndStartingLine: Story = () => {
  // DS: LineNumbersAndStartingLine (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>lineNumbers</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={sampleCode}
                language='text'
                data-testid='code-editor-line-numbers'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Sample code' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>startingLineNumber = 97</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={sampleCode}
                language='text'
                startingLineNumber={97}
                data-testid='code-editor-starting-line'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Sample code from line 97' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

const dsColorLines: Record<number, DSCodeSnippet.LineConfig> = {
  2: { color: 'danger' },
  3: { color: 'warning' },
  4: { color: 'info' },
  5: { color: 'success' },
  6: { color: 'brand' },
  7: { color: 'ai' },
  8: { color: 'neutral' },
};

const dsDiffLines: Record<number, DSCodeSnippet.LineConfig> = {
  2: { color: 'danger', prefix: '-' },
  3: { color: 'success', prefix: '+' },
  4: { color: 'success', prefix: '+' },
};

const dsIconLines: Record<number, DSCodeSnippet.LineConfig> = {
  3: {
    color: 'danger',
    prefix: (
      <DS.Tooltip>
        <DS.TooltipTrigger>
          <Skull />
        </DS.TooltipTrigger>
        <DS.TooltipContent>Malicious user agent</DS.TooltipContent>
      </DS.Tooltip>
    ),
  },
  5: {
    color: 'warning',
    prefix: (
      <DS.Tooltip>
        <DS.TooltipTrigger>
          <TriangleAlert />
        </DS.TooltipTrigger>
        <DS.TooltipContent>Unusual language list</DS.TooltipContent>
      </DS.Tooltip>
    ),
  },
  7: {
    color: 'info',
    prefix: (
      <DS.Tooltip>
        <DS.TooltipTrigger>
          <Info />
        </DS.TooltipTrigger>
        <DS.TooltipContent>Caching disabled</DS.TooltipContent>
      </DS.Tooltip>
    ),
  },
};

/**
 * `lines` uses the same `LineConfig` as CodeSnippet: seven semantic colours, text prefixes for a
 * hand-made diff, and ReactNode prefixes such as a tooltipped icon (the lab Tooltip here).
 */
export const LineColorsAndPrefixes: Story = () => {
  // DS: LineColorsAndPrefixes (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>colours</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={colorsCode}
                language='text'
                lines={dsColorLines}
                data-testid='code-editor-line-colors'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Line colours' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>text prefixes</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={diffCode}
                language='text'
                lines={dsDiffLines}
                data-testid='code-editor-line-diff'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Diff prefixes' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>ReactNode prefixes with tooltips</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={annotatedHeadersCode}
                language='text'
                lines={dsIconLines}
                data-testid='code-editor-line-icons'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Annotated headers' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

const dsRangeLines: Record<number, DSCodeSnippet.LineConfig> = {
  4: { color: 'danger', ranges: [{ start: 8, end: 24 }] },
  7: { color: 'info', ranges: [{ start: 17, end: 30 }] },
};

/**
 * `ranges` colours character offsets inside a line (start inclusive, end exclusive). The line
 * keeps its background, and only the range gets the colour.
 */
export const Ranges: Story = () => {
  // DS: Ranges (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <div style={{ width: '600px' }}>
          <CodeEditorRoot
            defaultValue={rangesCode}
            language='text'
            lines={rangeLines}
            data-testid='code-editor-ranges'
          >
            <CodeEditorContent lineNumbers aria-label='Request with ranges' />
          </CodeEditorRoot>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div style={{ width: '600px' }}>
          <DSCodeEditor.CodeEditorRoot
            defaultValue={rangesCode}
            language='text'
            lines={dsRangeLines}
            data-testid='code-editor-ranges'
          >
            <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Request with ranges' />
          </DSCodeEditor.CodeEditorRoot>
        </div>
      </div>
    </VStack>
  );
};

/**
 * `language='http'` under Prism. The colours come from the adapter and the structure (start
 * line, headers, JSON body) comes from the editor's own HTTP grammar.
 */
export const HttpRequestWithPrism: Story = () => {
  const [value, setValue] = useState(httpRequestCode);
  // DS: HttpRequestWithPrism (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsValue, setDsValue] = useState(httpRequestCode);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </CodeSnippetAdapterProvider>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DSCodeSnippet.CodeSnippetAdapterProvider adapter={DSCodeSnippet.loadPrismAdapter}>
          <div style={{ width: '600px' }}>
            <DSCodeEditor.CodeEditorRoot
              value={dsValue}
              onChange={setDsValue}
              language='http'
              data-testid='code-editor-http-request'
            >
              <DSCodeEditor.CodeEditorContent lineNumbers aria-label='HTTP request' />
            </DSCodeEditor.CodeEditorRoot>
          </div>
        </DSCodeSnippet.CodeSnippetAdapterProvider>
      </div>
    </VStack>
  );
};

/**
 * The response side under Shiki. After an edit, highlighting is repainted in the background,
 * so for a moment you may see the previous colours mapped through your change.
 */
export const HttpResponseWithShiki: Story = () => {
  const [value, setValue] = useState(httpResponseCode);
  // DS: HttpResponseWithShiki (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsValue, setDsValue] = useState(httpResponseCode);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </CodeSnippetAdapterProvider>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DSCodeSnippet.CodeSnippetAdapterProvider adapter={DSCodeSnippet.loadShikiAdapter}>
          <div style={{ width: '600px' }}>
            <DSCodeEditor.CodeEditorRoot
              value={dsValue}
              onChange={setDsValue}
              language='http'
              data-testid='code-editor-http-response'
            >
              <DSCodeEditor.CodeEditorContent lineNumbers aria-label='HTTP response' />
            </DSCodeEditor.CodeEditorRoot>
          </div>
        </DSCodeSnippet.CodeSnippetAdapterProvider>
      </div>
    </VStack>
  );
};

const dsFoldRequestHeadersCollapsed = (
  value: string,
  { startingLineNumber }: { startingLineNumber: number },
): DSCodeSnippet.FoldRegion[] =>
  DSCodeSnippet.getHttpFolds(value, { startingLineNumber, headers: { defaultCollapsed: true } });

const dsFoldHttp = (
  value: string,
  { startingLineNumber }: { startingLineNumber: number },
): DSCodeSnippet.FoldRegion[] => DSCodeSnippet.getHttpFolds(value, { startingLineNumber });

/**
 * `folds` as a function of the value: `getHttpFolds` runs again after edits, so adding a header
 * grows the headers fold. Collapsed state is kept by fold `id`. The second editor starts at
 * line 100, and the fold function gets the same offset.
 */
export const HttpFolds: Story = () => {
  const [request, setRequest] = useState(foldableRequestCode);
  const [response, setResponse] = useState(foldableResponseCode);
  // DS: HttpFolds (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsRequest, setDsRequest] = useState(foldableRequestCode);
  const [dsResponse, setDsResponse] = useState(foldableResponseCode);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>headers collapsed by default</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                value={dsRequest}
                onChange={setDsRequest}
                language='http'
                folds={dsFoldRequestHeadersCollapsed}
                data-testid='code-editor-http-folds-request'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Foldable HTTP request' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>startingLineNumber = 100</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                value={dsResponse}
                onChange={setDsResponse}
                language='http'
                startingLineNumber={100}
                folds={dsFoldHttp}
                data-testid='code-editor-http-folds-response'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Foldable HTTP response' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

/**
 * `maxLines` limits the height, and the editor scrolls inside it (no rows are removed). The
 * button appears on its own when at least three lines are hidden. Render
 * `CodeSnippetShowMoreButton` yourself only to pass props to the real button.
 */
export const ShowMore: Story = () => {
  // DS: ShowMore (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '500px' }}>
          <div>
            <p className='sb-annotation mb-8'>12 lines, clamped at 7 — 5 hidden</p>
            <DSCodeEditor.CodeEditorRoot
              defaultValue={showMoreCode}
              language='text'
              maxLines={7}
              data-testid='code-editor-show-more'
            >
              <DSCodeEditor.CodeEditorContent aria-label='Request headers' />
            </DSCodeEditor.CodeEditorRoot>
          </div>
          <div>
            <p className='sb-annotation mb-8'>9 lines, clamped at 7 — 2 hidden, no button</p>
            <DSCodeEditor.CodeEditorRoot
              defaultValue={showMoreThresholdCode}
              language='text'
              maxLines={7}
              data-testid='code-editor-show-more-threshold'
            >
              <DSCodeEditor.CodeEditorContent aria-label='Request headers' />
            </DSCodeEditor.CodeEditorRoot>
          </div>
          <div>
            <p className='sb-annotation mb-8'>the button rendered by hand</p>
            <DSCodeEditor.CodeEditorRoot
              defaultValue={showMoreCode}
              language='text'
              maxLines={7}
              data-testid='code-editor-show-more-manual'
            >
              <DSCodeEditor.CodeEditorContent aria-label='Request headers' />
              <DSCodeSnippet.CodeSnippetShowMoreButton data-analytics-id='CODE_EDITOR_SHOW_MORE' />
            </DSCodeEditor.CodeEditorRoot>
          </div>
        </div>
      </div>
    </VStack>
  );
};

const dsWrapDiffLines: Record<number, DSCodeSnippet.LineConfig> = {
  1: { color: 'danger', prefix: '-' },
  2: { color: 'success', prefix: '+' },
};

/**
 * Wrapping can be uncontrolled (`defaultWrapLines`, driven by the wrap button) or controlled
 * (`wrapLines` plus `onWrapLinesChange`). Colour sticks and prefixes stay on the first visual row.
 */
export const Wrap: Story = () => {
  const [wrap, setWrap] = useState(true);
  // DS: Wrap (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsWrap, setDsWrap] = useState(true);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>no wrapping</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={longCode}
                language='text'
                lines={dsWrapDiffLines}
                data-testid='code-editor-wrap-off'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Long lines' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>defaultWrapLines + wrap button</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={longCode}
                language='text'
                defaultWrapLines
                lines={dsWrapDiffLines}
                data-testid='code-editor-wrap-uncontrolled'
              >
                <DSCodeSnippet.CodeSnippetActions>
                  <DSCodeSnippet.CodeSnippetWrapButton />
                </DSCodeSnippet.CodeSnippetActions>
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Long lines, wrapped' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>controlled — wrapLines = {String(dsWrap)}</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={longCode}
                language='text'
                wrapLines={dsWrap}
                onWrapLinesChange={setDsWrap}
                data-testid='code-editor-wrap-controlled'
              >
                <DSCodeSnippet.CodeSnippetActions>
                  <DSCodeSnippet.CodeSnippetWrapButton />
                </DSCodeSnippet.CodeSnippetActions>
                <DSCodeEditor.CodeEditorContent
                  lineNumbers
                  aria-label='Long lines, controlled wrap'
                />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

/**
 * The same three sizes as CodeSnippet: `sm` (12px, default), `md` (14px) and `lg` (16px), each
 * on 20px rows.
 */
export const Sizes: Story = () => {
  // DS: Sizes (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>sm (default)</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={bashCode}
                language='bash'
                size='sm'
                data-testid='code-editor-size-sm'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Install commands, small' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>md</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={bashCode}
                language='bash'
                size='md'
                data-testid='code-editor-size-md'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Install commands, medium' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>lg</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                defaultValue={bashCode}
                language='bash'
                size='lg'
                data-testid='code-editor-size-lg'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Install commands, large' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

/**
 * `readOnly` lets you select, search and copy without focusing the code or showing a caret. Use
 * it when the value can change elsewhere but not here. If it never changes, use `CodeSnippet`.
 */
export const ReadOnly: Story = () => {
  // DS: ReadOnly (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div style={{ width: '600px' }}>
          <DSCodeEditor.CodeEditorRoot
            value={httpResponseCode}
            language='http'
            readOnly
            data-testid='code-editor-read-only'
          >
            <DSCodeSnippet.CodeSnippetHeader>
              <DSCodeSnippet.CodeSnippetTitle>Response</DSCodeSnippet.CodeSnippetTitle>
              <DSCodeSnippet.CodeSnippetActions>
                <DSCodeSnippet.CodeSnippetCopyButton />
              </DSCodeSnippet.CodeSnippetActions>
            </DSCodeSnippet.CodeSnippetHeader>
            <DSCodeEditor.CodeEditorContent lineNumbers aria-label='HTTP response, read only' />
          </DSCodeEditor.CodeEditorRoot>
        </div>
      </div>
    </VStack>
  );
};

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
  // DS: Tabs (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsTab, setDsTab] = useState<TabId>('request');
  const [dsDocs, setDsDocs] = useState<Record<TabId, string>>(tabDocuments);
  const handleDsChange = (value: string) => {
    setDsDocs(prev => ({ ...prev, [dsTab]: value }));
  };
  const handleDsTabChange = (value: string) => {
    if (isTabId(value)) setDsTab(value);
  };

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div style={{ width: '600px' }}>
          <DSCodeEditor.CodeEditorRoot
            documentId={dsTab}
            value={dsDocs[dsTab]}
            onChange={handleDsChange}
            language='http'
            data-testid='code-editor-tabs'
          >
            <DSCodeSnippet.CodeSnippetHeader>
              <DSCodeSnippet.CodeSnippetTabs value={dsTab} onValueChange={handleDsTabChange}>
                <DSCodeSnippet.CodeSnippetTab
                  value='request'
                  data-testid='code-editor-tabs--tab-request'
                >
                  Request
                </DSCodeSnippet.CodeSnippetTab>
                <DSCodeSnippet.CodeSnippetTab
                  value='response'
                  data-testid='code-editor-tabs--tab-response'
                >
                  Response
                </DSCodeSnippet.CodeSnippetTab>
              </DSCodeSnippet.CodeSnippetTabs>
              <DSCodeSnippet.CodeSnippetActions>
                <DSCodeSnippet.CodeSnippetCopyButton />
              </DSCodeSnippet.CodeSnippetActions>
            </DSCodeSnippet.CodeSnippetHeader>
            <DSCodeEditor.CodeEditorContent lineNumbers aria-label='HTTP message' />
          </DSCodeEditor.CodeEditorRoot>
        </div>
      </div>
    </VStack>
  );
};

// --- Parity stories: CodeSnippet above, read-only CodeEditor below, identical props ---

/**
 * Parity check: the same code and props in CodeSnippet and in a read-only CodeEditor should look
 * identical. Accepted differences: a native thin scrollbar, and CodeMirror's caret and selection
 * layer (shown only while focused).
 */
export const ParityDefault: Story = () => {
  // DS: ParityDefault (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={16}>
          <VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <CodeSnippetRoot
                code={sampleCode}
                language='text'
                data-testid='parity-default-snippet'
              >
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
                value={sampleCode}
                language='text'
                readOnly
                data-testid='parity-default-editor'
              >
                <CodeEditorContent lineNumbers aria-label='Parity editor' />
              </CodeEditorRoot>
            </div>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <DSCodeSnippet.CodeSnippetRoot
                code={sampleCode}
                language='text'
                data-testid='parity-default-snippet'
              >
                <DSCodeSnippet.CodeSnippetContent>
                  <DSCodeSnippet.CodeSnippetLineNumbers />
                  <DSCodeSnippet.CodeSnippetCode />
                </DSCodeSnippet.CodeSnippetContent>
              </DSCodeSnippet.CodeSnippetRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeEditor (readOnly)</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                value={sampleCode}
                language='text'
                readOnly
                data-testid='parity-default-editor'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

const dsParityColorLines: Record<number, DSCodeSnippet.LineConfig> = {
  ...dsColorLines,
  1: {
    prefix: (
      <DS.Tooltip>
        <DS.TooltipTrigger>
          <Info />
        </DS.TooltipTrigger>
        <DS.TooltipContent>Untouched line</DS.TooltipContent>
      </DS.Tooltip>
    ),
  },
  2: { color: 'danger', prefix: '-' },
  5: { color: 'success', prefix: '+' },
};

/**
 * Parity check with line colours, text prefixes and a tooltipped icon prefix: same stick, same
 * tint, same prefix column.
 */
export const ParityLineColors: Story = () => {
  // DS: ParityLineColors (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={16}>
          <VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <CodeSnippetRoot
                code={colorsCode}
                language='text'
                lines={parityColorLines}
                data-testid='parity-line-colors-snippet'
              >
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
                value={colorsCode}
                language='text'
                lines={parityColorLines}
                readOnly
                data-testid='parity-line-colors-editor'
              >
                <CodeEditorContent lineNumbers aria-label='Parity editor' />
              </CodeEditorRoot>
            </div>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <DSCodeSnippet.CodeSnippetRoot
                code={colorsCode}
                language='text'
                lines={dsParityColorLines}
                data-testid='parity-line-colors-snippet'
              >
                <DSCodeSnippet.CodeSnippetContent>
                  <DSCodeSnippet.CodeSnippetLineNumbers />
                  <DSCodeSnippet.CodeSnippetCode />
                </DSCodeSnippet.CodeSnippetContent>
              </DSCodeSnippet.CodeSnippetRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeEditor (readOnly)</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                value={colorsCode}
                language='text'
                lines={dsParityColorLines}
                readOnly
                data-testid='parity-line-colors-editor'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

const dsParityCollapsedFolds = DSCodeSnippet.getHttpFolds(foldableRequestCode, {
  headers: { defaultCollapsed: true },
});

/**
 * Parity check with the headers fold collapsed: same chevrons and the same summary row in place
 * of the hidden lines.
 */
export const ParityFoldsCollapsed: Story = () => {
  // DS: ParityFoldsCollapsed (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={16}>
          <VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <CodeSnippetRoot
                code={foldableRequestCode}
                language='text'
                folds={parityCollapsedFolds}
                data-testid='parity-folds-collapsed-snippet'
              >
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
                value={foldableRequestCode}
                language='text'
                folds={parityCollapsedFolds}
                readOnly
                data-testid='parity-folds-collapsed-editor'
              >
                <CodeEditorContent lineNumbers aria-label='Parity editor' />
              </CodeEditorRoot>
            </div>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <DSCodeSnippet.CodeSnippetRoot
                code={foldableRequestCode}
                language='text'
                folds={dsParityCollapsedFolds}
                data-testid='parity-folds-collapsed-snippet'
              >
                <DSCodeSnippet.CodeSnippetContent>
                  <DSCodeSnippet.CodeSnippetLineNumbers />
                  <DSCodeSnippet.CodeSnippetCode />
                </DSCodeSnippet.CodeSnippetContent>
              </DSCodeSnippet.CodeSnippetRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeEditor (readOnly)</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                value={foldableRequestCode}
                language='text'
                folds={dsParityCollapsedFolds}
                readOnly
                data-testid='parity-folds-collapsed-editor'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

/**
 * Parity check for an HTTP request with a JSON body, both under the same Prism provider: token
 * colours come from the same adapter.
 */
export const ParityHttpPrism: Story = () => {
  // DS: ParityHttpPrism (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <CodeSnippetAdapterProvider adapter={loadPrismAdapter}>
          <VStack gap={16}>
            <VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <CodeSnippetRoot
                  code={httpRequestCode}
                  language='http'
                  data-testid='parity-http-prism-snippet'
                >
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
                  value={httpRequestCode}
                  language='http'
                  readOnly
                  data-testid='parity-http-prism-editor'
                >
                  <CodeEditorContent lineNumbers aria-label='Parity editor' />
                </CodeEditorRoot>
              </div>
            </VStack>
          </VStack>
        </CodeSnippetAdapterProvider>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DSCodeSnippet.CodeSnippetAdapterProvider adapter={DSCodeSnippet.loadPrismAdapter}>
          <DS.VStack gap={16}>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <DSCodeSnippet.CodeSnippetRoot
                  code={httpRequestCode}
                  language='http'
                  data-testid='parity-http-prism-snippet'
                >
                  <DSCodeSnippet.CodeSnippetContent>
                    <DSCodeSnippet.CodeSnippetLineNumbers />
                    <DSCodeSnippet.CodeSnippetCode />
                  </DSCodeSnippet.CodeSnippetContent>
                </DSCodeSnippet.CodeSnippetRoot>
              </div>
            </DS.VStack>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeEditor (readOnly)</span>
              <div style={{ width: '600px' }}>
                <DSCodeEditor.CodeEditorRoot
                  value={httpRequestCode}
                  language='http'
                  readOnly
                  data-testid='parity-http-prism-editor'
                >
                  <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
                </DSCodeEditor.CodeEditorRoot>
              </div>
            </DS.VStack>
          </DS.VStack>
        </DSCodeSnippet.CodeSnippetAdapterProvider>
      </div>
    </VStack>
  );
};

/** Parity check for `ranges`: the same bold, coloured spans inside the same tinted lines. */
export const ParityRanges: Story = () => {
  // DS: ParityRanges (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={16}>
          <VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <CodeSnippetRoot
                code={rangesCode}
                language='text'
                lines={rangeLines}
                data-testid='parity-ranges-snippet'
              >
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
                value={rangesCode}
                language='text'
                lines={rangeLines}
                readOnly
                data-testid='parity-ranges-editor'
              >
                <CodeEditorContent lineNumbers aria-label='Parity editor' />
              </CodeEditorRoot>
            </div>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <DSCodeSnippet.CodeSnippetRoot
                code={rangesCode}
                language='text'
                lines={dsRangeLines}
                data-testid='parity-ranges-snippet'
              >
                <DSCodeSnippet.CodeSnippetContent>
                  <DSCodeSnippet.CodeSnippetLineNumbers />
                  <DSCodeSnippet.CodeSnippetCode />
                </DSCodeSnippet.CodeSnippetContent>
              </DSCodeSnippet.CodeSnippetRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeEditor (readOnly)</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                value={rangesCode}
                language='text'
                lines={dsRangeLines}
                readOnly
                data-testid='parity-ranges-editor'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

/**
 * Parity check for wrapped lines: long lines break at the same points and line numbers stay on
 * the first row of each wrapped line.
 */
export const ParityWrap: Story = () => {
  // DS: ParityWrap (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={16}>
          <VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <CodeSnippetRoot
                code={longCode}
                language='text'
                wrapLines
                data-testid='parity-wrap-snippet'
              >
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
                value={longCode}
                language='text'
                defaultWrapLines
                readOnly
                data-testid='parity-wrap-editor'
              >
                <CodeEditorContent lineNumbers aria-label='Parity editor' />
              </CodeEditorRoot>
            </div>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <DSCodeSnippet.CodeSnippetRoot
                code={longCode}
                language='text'
                wrapLines
                data-testid='parity-wrap-snippet'
              >
                <DSCodeSnippet.CodeSnippetContent>
                  <DSCodeSnippet.CodeSnippetLineNumbers />
                  <DSCodeSnippet.CodeSnippetCode />
                </DSCodeSnippet.CodeSnippetContent>
              </DSCodeSnippet.CodeSnippetRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeEditor (readOnly)</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                value={longCode}
                language='text'
                defaultWrapLines
                readOnly
                data-testid='parity-wrap-editor'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

/** Parity check for the three sizes: the same font size, line height and gutter padding per size. */
export const ParitySizes: Story = () => {
  // DS: ParitySizes (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={24}>
          <VStack gap={16}>
            <VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <CodeSnippetRoot
                  code={bashCode}
                  language='bash'
                  size='sm'
                  data-testid='parity-size-sm-snippet'
                >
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
                  value={bashCode}
                  language='bash'
                  size='sm'
                  readOnly
                  data-testid='parity-size-sm-editor'
                >
                  <CodeEditorContent lineNumbers aria-label='Parity editor' />
                </CodeEditorRoot>
              </div>
            </VStack>
          </VStack>
          <VStack gap={16}>
            <VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <CodeSnippetRoot
                  code={bashCode}
                  language='bash'
                  size='md'
                  data-testid='parity-size-md-snippet'
                >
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
                  value={bashCode}
                  language='bash'
                  size='md'
                  readOnly
                  data-testid='parity-size-md-editor'
                >
                  <CodeEditorContent lineNumbers aria-label='Parity editor' />
                </CodeEditorRoot>
              </div>
            </VStack>
          </VStack>
          <VStack gap={16}>
            <VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <CodeSnippetRoot
                  code={bashCode}
                  language='bash'
                  size='lg'
                  data-testid='parity-size-lg-snippet'
                >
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
                  value={bashCode}
                  language='bash'
                  size='lg'
                  readOnly
                  data-testid='parity-size-lg-editor'
                >
                  <CodeEditorContent lineNumbers aria-label='Parity editor' />
                </CodeEditorRoot>
              </div>
            </VStack>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={24}>
          <DS.VStack gap={16}>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <DSCodeSnippet.CodeSnippetRoot
                  code={bashCode}
                  language='bash'
                  size='sm'
                  data-testid='parity-size-sm-snippet'
                >
                  <DSCodeSnippet.CodeSnippetContent>
                    <DSCodeSnippet.CodeSnippetLineNumbers />
                    <DSCodeSnippet.CodeSnippetCode />
                  </DSCodeSnippet.CodeSnippetContent>
                </DSCodeSnippet.CodeSnippetRoot>
              </div>
            </DS.VStack>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeEditor (readOnly)</span>
              <div style={{ width: '600px' }}>
                <DSCodeEditor.CodeEditorRoot
                  value={bashCode}
                  language='bash'
                  size='sm'
                  readOnly
                  data-testid='parity-size-sm-editor'
                >
                  <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
                </DSCodeEditor.CodeEditorRoot>
              </div>
            </DS.VStack>
          </DS.VStack>
          <DS.VStack gap={16}>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <DSCodeSnippet.CodeSnippetRoot
                  code={bashCode}
                  language='bash'
                  size='md'
                  data-testid='parity-size-md-snippet'
                >
                  <DSCodeSnippet.CodeSnippetContent>
                    <DSCodeSnippet.CodeSnippetLineNumbers />
                    <DSCodeSnippet.CodeSnippetCode />
                  </DSCodeSnippet.CodeSnippetContent>
                </DSCodeSnippet.CodeSnippetRoot>
              </div>
            </DS.VStack>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeEditor (readOnly)</span>
              <div style={{ width: '600px' }}>
                <DSCodeEditor.CodeEditorRoot
                  value={bashCode}
                  language='bash'
                  size='md'
                  readOnly
                  data-testid='parity-size-md-editor'
                >
                  <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
                </DSCodeEditor.CodeEditorRoot>
              </div>
            </DS.VStack>
          </DS.VStack>
          <DS.VStack gap={16}>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <DSCodeSnippet.CodeSnippetRoot
                  code={bashCode}
                  language='bash'
                  size='lg'
                  data-testid='parity-size-lg-snippet'
                >
                  <DSCodeSnippet.CodeSnippetContent>
                    <DSCodeSnippet.CodeSnippetLineNumbers />
                    <DSCodeSnippet.CodeSnippetCode />
                  </DSCodeSnippet.CodeSnippetContent>
                </DSCodeSnippet.CodeSnippetRoot>
              </div>
            </DS.VStack>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeEditor (readOnly)</span>
              <div style={{ width: '600px' }}>
                <DSCodeEditor.CodeEditorRoot
                  value={bashCode}
                  language='bash'
                  size='lg'
                  readOnly
                  data-testid='parity-size-lg-editor'
                >
                  <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
                </DSCodeEditor.CodeEditorRoot>
              </div>
            </DS.VStack>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};
/**
 * Parity check for the shared frame: a header with tabs and actions, and floating actions
 * without a header, sit in the same place with the same spacing.
 */
export const ParityFrame: Story = () => {
  // DS: ParityFrame (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={24}>
          <VStack gap={16}>
            <VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <CodeSnippetRoot
                  code={sampleCode}
                  language='text'
                  data-testid='parity-frame-header-snippet'
                >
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
                  value={sampleCode}
                  language='text'
                  readOnly
                  data-testid='parity-frame-header-editor'
                >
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
                  <CodeEditorContent lineNumbers aria-label='Parity editor' />
                </CodeEditorRoot>
              </div>
            </VStack>
          </VStack>
          <VStack gap={16}>
            <VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <CodeSnippetRoot
                  code={sampleCode}
                  language='text'
                  data-testid='parity-frame-floating-snippet'
                >
                  <CodeSnippetActions>
                    <CodeSnippetWrapButton />
                    <CodeSnippetCopyButton />
                  </CodeSnippetActions>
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
                  value={sampleCode}
                  language='text'
                  readOnly
                  data-testid='parity-frame-floating-editor'
                >
                  <CodeSnippetActions>
                    <CodeSnippetWrapButton />
                    <CodeSnippetCopyButton />
                  </CodeSnippetActions>
                  <CodeEditorContent lineNumbers aria-label='Parity editor' />
                </CodeEditorRoot>
              </div>
            </VStack>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={24}>
          <DS.VStack gap={16}>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <DSCodeSnippet.CodeSnippetRoot
                  code={sampleCode}
                  language='text'
                  data-testid='parity-frame-header-snippet'
                >
                  <DSCodeSnippet.CodeSnippetHeader>
                    <DSCodeSnippet.CodeSnippetTabs defaultValue='request'>
                      <DSCodeSnippet.CodeSnippetTab value='request'>
                        Request
                      </DSCodeSnippet.CodeSnippetTab>
                      <DSCodeSnippet.CodeSnippetTab value='response'>
                        Response
                      </DSCodeSnippet.CodeSnippetTab>
                    </DSCodeSnippet.CodeSnippetTabs>
                    <DSCodeSnippet.CodeSnippetActions>
                      <DSCodeSnippet.CodeSnippetWrapButton />
                      <DSCodeSnippet.CodeSnippetCopyButton />
                      <DSCodeSnippet.CodeSnippetFullscreenButton />
                    </DSCodeSnippet.CodeSnippetActions>
                  </DSCodeSnippet.CodeSnippetHeader>
                  <DSCodeSnippet.CodeSnippetContent>
                    <DSCodeSnippet.CodeSnippetLineNumbers />
                    <DSCodeSnippet.CodeSnippetCode />
                  </DSCodeSnippet.CodeSnippetContent>
                </DSCodeSnippet.CodeSnippetRoot>
              </div>
            </DS.VStack>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeEditor (readOnly)</span>
              <div style={{ width: '600px' }}>
                <DSCodeEditor.CodeEditorRoot
                  value={sampleCode}
                  language='text'
                  readOnly
                  data-testid='parity-frame-header-editor'
                >
                  <DSCodeSnippet.CodeSnippetHeader>
                    <DSCodeSnippet.CodeSnippetTabs defaultValue='request'>
                      <DSCodeSnippet.CodeSnippetTab value='request'>
                        Request
                      </DSCodeSnippet.CodeSnippetTab>
                      <DSCodeSnippet.CodeSnippetTab value='response'>
                        Response
                      </DSCodeSnippet.CodeSnippetTab>
                    </DSCodeSnippet.CodeSnippetTabs>
                    <DSCodeSnippet.CodeSnippetActions>
                      <DSCodeSnippet.CodeSnippetWrapButton />
                      <DSCodeSnippet.CodeSnippetCopyButton />
                      <DSCodeSnippet.CodeSnippetFullscreenButton />
                    </DSCodeSnippet.CodeSnippetActions>
                  </DSCodeSnippet.CodeSnippetHeader>
                  <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
                </DSCodeEditor.CodeEditorRoot>
              </div>
            </DS.VStack>
          </DS.VStack>
          <DS.VStack gap={16}>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeSnippet</span>
              <div style={{ width: '600px' }}>
                <DSCodeSnippet.CodeSnippetRoot
                  code={sampleCode}
                  language='text'
                  data-testid='parity-frame-floating-snippet'
                >
                  <DSCodeSnippet.CodeSnippetActions>
                    <DSCodeSnippet.CodeSnippetWrapButton />
                    <DSCodeSnippet.CodeSnippetCopyButton />
                  </DSCodeSnippet.CodeSnippetActions>
                  <DSCodeSnippet.CodeSnippetContent>
                    <DSCodeSnippet.CodeSnippetLineNumbers />
                    <DSCodeSnippet.CodeSnippetCode />
                  </DSCodeSnippet.CodeSnippetContent>
                </DSCodeSnippet.CodeSnippetRoot>
              </div>
            </DS.VStack>
            <DS.VStack align='start' gap={4}>
              <span className='sb-annotation'>CodeEditor (readOnly)</span>
              <div style={{ width: '600px' }}>
                <DSCodeEditor.CodeEditorRoot
                  value={sampleCode}
                  language='text'
                  readOnly
                  data-testid='parity-frame-floating-editor'
                >
                  <DSCodeSnippet.CodeSnippetActions>
                    <DSCodeSnippet.CodeSnippetWrapButton />
                    <DSCodeSnippet.CodeSnippetCopyButton />
                  </DSCodeSnippet.CodeSnippetActions>
                  <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
                </DSCodeEditor.CodeEditorRoot>
              </div>
            </DS.VStack>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

/** Parity check for `maxLines`: the same clamped height and the same "Show N more lines" button. */
export const ParityShowMore: Story = () => {
  // DS: ParityShowMore (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <VStack gap={16}>
          <VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <CodeSnippetRoot
                code={showMoreCode}
                language='text'
                maxLines={7}
                data-testid='parity-show-more-snippet'
              >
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
                value={showMoreCode}
                language='text'
                maxLines={7}
                readOnly
                data-testid='parity-show-more-editor'
              >
                <CodeEditorContent lineNumbers aria-label='Parity editor' />
              </CodeEditorRoot>
            </div>
          </VStack>
        </VStack>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.VStack gap={16}>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeSnippet</span>
            <div style={{ width: '600px' }}>
              <DSCodeSnippet.CodeSnippetRoot
                code={showMoreCode}
                language='text'
                maxLines={7}
                data-testid='parity-show-more-snippet'
              >
                <DSCodeSnippet.CodeSnippetContent>
                  <DSCodeSnippet.CodeSnippetLineNumbers />
                  <DSCodeSnippet.CodeSnippetCode />
                </DSCodeSnippet.CodeSnippetContent>
              </DSCodeSnippet.CodeSnippetRoot>
            </div>
          </DS.VStack>
          <DS.VStack align='start' gap={4}>
            <span className='sb-annotation'>CodeEditor (readOnly)</span>
            <div style={{ width: '600px' }}>
              <DSCodeEditor.CodeEditorRoot
                value={showMoreCode}
                language='text'
                maxLines={7}
                readOnly
                data-testid='parity-show-more-editor'
              >
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Parity editor' />
              </DSCodeEditor.CodeEditorRoot>
            </div>
          </DS.VStack>
        </DS.VStack>
      </div>
    </VStack>
  );
};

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

interface DsLanguageSample {
  id: string;
  label: string;
  language: DSCodeEditor.CodeEditorLanguage;
  value: string;
}

const DS_LANGUAGE_SAMPLES = [
  { id: 'python', label: 'Python', language: 'python', value: PYTHON_SAMPLE },
  { id: 'json', label: 'JSON', language: 'json', value: JSON_SAMPLE },
  { id: 'javascript', label: 'JavaScript', language: 'javascript', value: JAVASCRIPT_SAMPLE },
  { id: 'typescript', label: 'TypeScript', language: 'typescript', value: TYPESCRIPT_SAMPLE },
  { id: 'yaml', label: 'YAML', language: 'yaml', value: YAML_SAMPLE },
  { id: 'lua', label: 'Lua', language: 'lua', value: LUA_SAMPLE },
] as const satisfies readonly DsLanguageSample[];
/**
 * Colours come from the adapter (Shiki here); JavaScript, TypeScript, Python and Lua parsers load
 * on first use. Each editor is uncontrolled here (DS: a controlled one per sample, same behavior).
 */
export const Languages: Story = () => {
  // DS: Languages (from components/CodeEditor/CodeEditor.stories.tsx)
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(DS_LANGUAGE_SAMPLES.map(sample => [sample.id, sample.value])),
  );
  const handleChange = (id: string) => (next: string) => {
    setValues(previous => ({ ...previous, [id]: next }));
  };

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </CodeSnippetAdapterProvider>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DSCodeSnippet.CodeSnippetAdapterProvider adapter={DSCodeSnippet.loadShikiAdapter}>
          <DS.VStack gap={16}>
            {DS_LANGUAGE_SAMPLES.map(sample => (
              <DS.VStack key={sample.id} align='start' gap={4}>
                <span className='sb-annotation'>{sample.label}</span>
                <div style={{ width: '600px' }}>
                  <DSCodeEditor.CodeEditorRoot
                    value={values[sample.id]}
                    onChange={handleChange(sample.id)}
                    language={sample.language}
                    data-testid={`lang-${sample.id}`}
                  >
                    <DSCodeSnippet.CodeSnippetHeader>
                      <DSCodeSnippet.CodeSnippetTitle>
                        {sample.label}
                      </DSCodeSnippet.CodeSnippetTitle>
                      <DSCodeSnippet.CodeSnippetActions>
                        <DSCodeSnippet.CodeSnippetCopyButton />
                      </DSCodeSnippet.CodeSnippetActions>
                    </DSCodeSnippet.CodeSnippetHeader>
                    <DSCodeEditor.CodeEditorContent
                      lineNumbers
                      aria-label={`${sample.label} example`}
                    />
                  </DSCodeEditor.CodeEditorRoot>
                </div>
              </DS.VStack>
            ))}
          </DS.VStack>
        </DSCodeSnippet.CodeSnippetAdapterProvider>
      </div>
    </VStack>
  );
};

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

interface DsSyntaxErrorSample {
  language: DSCodeEditor.CodeEditorLanguage;
  label: string;
  value: string;
}

const DS_SYNTAX_ERROR_SAMPLES = [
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
] as const satisfies readonly DsSyntaxErrorSample[];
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
  // DS: SyntaxErrors (from components/CodeEditor/CodeEditor.stories.tsx)
  const [values, setValues] = useState<Partial<Record<DSCodeEditor.CodeEditorLanguage, string>>>(
    () =>
      Object.fromEntries(DS_SYNTAX_ERROR_SAMPLES.map(sample => [sample.language, sample.value])),
  );
  const [diagnostics, setDiagnostics] = useState<
    Partial<Record<DSCodeEditor.CodeEditorLanguage, DSCodeEditor.CodeEditorDiagnostic[]>>
  >({});
  const handleChange = (language: DSCodeEditor.CodeEditorLanguage) => (next: string) => {
    setValues(previous => ({ ...previous, [language]: next }));
  };
  const handleDiagnosticsChange =
    (language: DSCodeEditor.CodeEditorLanguage) => (next: DSCodeEditor.CodeEditorDiagnostic[]) => {
      setDiagnostics(previous => ({ ...previous, [language]: next }));
    };

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </CodeSnippetAdapterProvider>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DSCodeSnippet.CodeSnippetAdapterProvider adapter={DSCodeSnippet.loadShikiAdapter}>
          <DS.VStack gap={16}>
            {DS_SYNTAX_ERROR_SAMPLES.map(sample => {
              const count = diagnostics[sample.language]?.length ?? 0;
              return (
                <DS.VStack key={sample.language} align='start' gap={4}>
                  <span className='sb-annotation'>{sample.label}</span>
                  <div style={{ width: '600px' }}>
                    <DSCodeEditor.CodeEditorRoot
                      value={values[sample.language]}
                      onChange={handleChange(sample.language)}
                      language={sample.language}
                      onDiagnosticsChange={handleDiagnosticsChange(sample.language)}
                      data-testid={`syntax-${sample.language}`}
                    >
                      <DSCodeEditor.CodeEditorContent
                        lineNumbers
                        aria-label={`Broken ${sample.label} example`}
                      />
                    </DSCodeEditor.CodeEditorRoot>
                  </div>
                  <span className='sb-annotation' data-testid={`syntax-${sample.language}--count`}>
                    {count === 1 ? '1 diagnostic' : `${count} diagnostics`}
                  </span>
                </DS.VStack>
              );
            })}
          </DS.VStack>
        </DSCodeSnippet.CodeSnippetAdapterProvider>
      </div>
    </VStack>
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
  // DS: Diff (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsValue, setDsValue] = useState(DIFF_MODIFIED);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <CodeEditorRoot
          data-testid='code-editor-diff'
          language='http'
          original={DIFF_ORIGINAL}
          value={value}
          onChange={setValue}
        >
          <CodeEditorContent
            aria-label='Request draft compared with the stored request'
            lineNumbers
          />
        </CodeEditorRoot>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DSCodeEditor.CodeEditorRoot
          data-testid='code-editor-diff'
          language='http'
          original={DIFF_ORIGINAL}
          value={dsValue}
          onChange={setDsValue}
        >
          <DSCodeEditor.CodeEditorContent
            aria-label='Request draft compared with the stored request'
            lineNumbers
          />
        </DSCodeEditor.CodeEditorRoot>
      </div>
    </VStack>
  );
};

/**
 * With wrapping on, a removed line longer than the frame wraps inside its `danger` row and its
 * `-` marker stays on the first visual row, beside where the line starts.
 */
export const DiffWrapLines: Story = () => {
  const [value, setValue] = useState(DIFF_WRAP_MODIFIED);
  // DS: DiffWrapLines (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsValue, setDsValue] = useState(DIFF_WRAP_MODIFIED);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-480'>
          <DSCodeEditor.CodeEditorRoot
            data-testid='code-editor-diff-wrap'
            language='http'
            original={DIFF_WRAP_ORIGINAL}
            value={dsValue}
            onChange={setDsValue}
            defaultWrapLines
          >
            <DSCodeEditor.CodeEditorContent
              aria-label='Request without the debug header'
              lineNumbers
            />
          </DSCodeEditor.CodeEditorRoot>
        </div>
      </div>
    </VStack>
  );
};

const dsAnalyticsFolds: DSCodeSnippet.FoldRegion[] = [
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
 * Where analytics attributes land. `data-*` / `aria-*` / `id` on `CodeEditorContent` reach the
 * typing surface (`role="textbox"`), chrome buttons take them directly, and fold buttons take
 * them through `toggleProps` / `summaryProps`. Popups drawn by the editor (autocomplete,
 * tooltips, search panel) are not attributable — see `CodeEditor/ANALYTICS_GAPS.md`.
 */
export const AnalyticsAttributes: Story = () => {
  // DS: AnalyticsAttributes (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </CodeEditorRoot>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DSCodeEditor.CodeEditorRoot
          data-testid='analytics-editor'
          language='http'
          defaultValue={analyticsRequest}
          folds={dsAnalyticsFolds}
        >
          <DSCodeSnippet.CodeSnippetHeader>
            <DSCodeSnippet.CodeSnippetTitle>Request</DSCodeSnippet.CodeSnippetTitle>
            <DSCodeSnippet.CodeSnippetActions>
              <DSCodeSnippet.CodeSnippetCopyButton data-analytics-id='CODE_EDITOR_COPY' />
              <DSCodeSnippet.CodeSnippetWrapButton data-analytics-id='CODE_EDITOR_WRAP' />
              <DSCodeSnippet.CodeSnippetFullscreenButton data-analytics-id='CODE_EDITOR_FULLSCREEN' />
            </DSCodeSnippet.CodeSnippetActions>
          </DSCodeSnippet.CodeSnippetHeader>
          <DSCodeEditor.CodeEditorContent
            aria-label='HTTP request'
            lineNumbers
            data-analytics-id='CODE_EDITOR_REQUEST'
            data-analytics-props='{"surface":"rule-editor"}'
          />
        </DSCodeEditor.CodeEditorRoot>
      </div>
    </VStack>
  );
};

/** Its own id: the DS half below renders `code-editor-editing-workflow-hint`. */
const HINT_ID = 'lab-code-editor-editing-workflow-hint';

/**
 * A controlled HTTP request with header and body folds and a JSON Schema on the body —
 * `retries` breaks the schema's maximum on purpose, so the underline and its hover message
 * are part of the example. The editor's description points at `CODE_EDITOR_KEYBOARD_HINT`.
 */
export const EditingWorkflow: Story = () => {
  const [value, setValue] = useState(EDITING_REQUEST);
  // DS: EditingWorkflow (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsValue, setDsValue] = useState(EDITING_REQUEST);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-640'>
          <DSCodeEditor.CodeEditorRoot
            value={dsValue}
            onChange={setDsValue}
            language='http'
            folds={httpFolds}
            schema={RULE_SCHEMA}
            data-testid='editing'
          >
            <DSCodeSnippet.CodeSnippetHeader>
              <DSCodeSnippet.CodeSnippetTitle>Request</DSCodeSnippet.CodeSnippetTitle>
              <DSCodeSnippet.CodeSnippetActions>
                <DSCodeSnippet.CodeSnippetFullscreenButton />
                <DSCodeSnippet.CodeSnippetWrapButton />
                <DSCodeSnippet.CodeSnippetCopyButton />
              </DSCodeSnippet.CodeSnippetActions>
            </DSCodeSnippet.CodeSnippetHeader>
            <DSCodeEditor.CodeEditorContent
              lineNumbers
              aria-label='HTTP request'
              aria-describedby='code-editor-editing-workflow-hint'
            />
          </DSCodeEditor.CodeEditorRoot>
          <span id='code-editor-editing-workflow-hint' className='sr-only'>
            {DSCodeEditor.CODE_EDITOR_KEYBOARD_HINT}
          </span>
        </div>
      </div>
    </VStack>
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
  // DS: TabsKeepHistory (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsTab, setDsTab] = useState<TabId>('request');
  const [dsDocuments, setDsDocuments] = useState<Record<TabId, string>>(TAB_DOCUMENTS);
  const handleDsChange = (value: string) => {
    setDsDocuments(previous => ({ ...previous, [dsTab]: value }));
  };
  const handleDsTabChange = (next: string) => {
    if (isTabId(next)) setDsTab(next);
  };

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-480'>
          <DSCodeEditor.CodeEditorRoot
            documentId={dsTab}
            value={dsDocuments[dsTab]}
            onChange={handleDsChange}
            language='json'
            data-testid='tabs-editor'
          >
            <DSCodeSnippet.CodeSnippetHeader>
              <DSCodeSnippet.CodeSnippetTabs value={dsTab} onValueChange={handleDsTabChange}>
                <DSCodeSnippet.CodeSnippetTab
                  value='request'
                  data-testid='tabs-editor--tab-request'
                >
                  Request
                </DSCodeSnippet.CodeSnippetTab>
                <DSCodeSnippet.CodeSnippetTab
                  value='response'
                  data-testid='tabs-editor--tab-response'
                >
                  Response
                </DSCodeSnippet.CodeSnippetTab>
              </DSCodeSnippet.CodeSnippetTabs>
            </DSCodeSnippet.CodeSnippetHeader>
            <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Rule check payload' />
          </DSCodeEditor.CodeEditorRoot>
        </div>
      </div>
    </VStack>
  );
};

/**
 * 2 000 read-only lines clamped by `maxLines` — the top of the envelope the colour painter is
 * built for, where `readOnly` still lets the text be selected, searched and copied.
 */
export const LongDocument: Story = () => {
  // DS: LongDocument (from components/CodeEditor/CodeEditor.stories.tsx)

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </div>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <div className='w-640'>
          <DSCodeEditor.CodeEditorRoot
            defaultValue={LONG_DOCUMENT}
            readOnly
            language='json'
            maxLines={12}
            data-testid='long-document'
          >
            <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Access log' />
          </DSCodeEditor.CodeEditorRoot>
        </div>
      </div>
    </VStack>
  );
};

/**
 * Fullscreen opened from a modal `Drawer` (the lab one) stacks above it as a nested layer: the
 * editor and its buttons take pointer and keyboard input, and Escape leaves fullscreen while the
 * drawer stays open.
 */
export const FullscreenInsideDrawer: Story = () => {
  const [value, setValue] = useState(jsonCode);
  // DS: FullscreenInsideDrawer (from components/CodeEditor/CodeEditor.stories.tsx)
  const [dsValue, setDsValue] = useState(jsonCode);

  return (
    <VStack gap={32} align='stretch'>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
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
        </Drawer>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <DS.Drawer>
          <DS.DrawerTrigger asChild>
            <DS.Button variant='outline' color='neutral'>
              Open Drawer
            </DS.Button>
          </DS.DrawerTrigger>
          <DS.DrawerContent>
            <DS.DrawerHeader>
              <DS.DrawerTitle>Rule</DS.DrawerTitle>
            </DS.DrawerHeader>
            <DS.DrawerBody>
              <DSCodeEditor.CodeEditorRoot value={dsValue} onChange={setDsValue} language='json'>
                <DSCodeSnippet.CodeSnippetHeader>
                  <DSCodeSnippet.CodeSnippetTitle>rule.json</DSCodeSnippet.CodeSnippetTitle>
                  <DSCodeSnippet.CodeSnippetActions>
                    <DSCodeSnippet.CodeSnippetFullscreenButton />
                    <DSCodeSnippet.CodeSnippetCopyButton />
                  </DSCodeSnippet.CodeSnippetActions>
                </DSCodeSnippet.CodeSnippetHeader>
                <DSCodeEditor.CodeEditorContent lineNumbers aria-label='Rule JSON' />
              </DSCodeEditor.CodeEditorRoot>
            </DS.DrawerBody>
          </DS.DrawerContent>
        </DS.Drawer>
      </div>
    </VStack>
  );
};
