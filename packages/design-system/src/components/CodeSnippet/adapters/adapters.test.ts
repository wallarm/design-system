// @rstest-environment node
// These adapters don't need the DOM. Shiki decompresses its Wasm with Blob.stream(), missing in jsdom.

import { describe, expect, it, onTestFinished, rs } from '@rstest/core';

import { highlightJsAdapter } from './highlightjs';
import { plainAdapter } from './plain';
import { prismAdapter } from './prism';
import type { ShikiLanguage } from './types';

const LUA_CODE = 'local x = "s" -- c\nreturn 42';

const expectLuaTokens = (tokens: { content: string; type: string }[][]) => {
  expect(tokens).toHaveLength(2);
  const all = tokens.flat();
  const typeOf = (content: string) => all.find(t => t.content.trim() === content)?.type;
  expect(typeOf('local')).toBe('keyword');
  expect(typeOf('return')).toBe('keyword');
  expect(all.find(t => t.content.includes('"s"') || t.content === 's')?.type).toBe('string');
  expect(all.find(t => t.content.includes('-- c') || t.content.trim() === 'c')?.type).toBe(
    'comment',
  );
  expect(typeOf('42')).toBe('number');
  expect(all.map(t => t.content).join('')).toBe(LUA_CODE.replace('\n', ''));
};

describe('plainAdapter', () => {
  it('returns one plain token per line', async () => {
    const result = await plainAdapter.highlight('hello\nworld', 'text');

    expect(result.tokens).toHaveLength(2);
    expect(result.tokens[0]).toEqual([{ content: 'hello', type: 'plain' }]);
    expect(result.tokens[1]).toEqual([{ content: 'world', type: 'plain' }]);
  });

  it('splits code by newlines correctly', async () => {
    const code = 'line1\nline2\nline3\n';
    const result = await plainAdapter.highlight(code, 'plain');

    // "line1\nline2\nline3\n".split('\n') → ["line1", "line2", "line3", ""]
    expect(result.tokens).toHaveLength(4);
    expect(result.tokens[0]).toEqual([{ content: 'line1', type: 'plain' }]);
    expect(result.tokens[1]).toEqual([{ content: 'line2', type: 'plain' }]);
    expect(result.tokens[2]).toEqual([{ content: 'line3', type: 'plain' }]);
    expect(result.tokens[3]).toEqual([{ content: '', type: 'plain' }]);
  });
});

describe('prismAdapter', () => {
  it('highlights Lua with keyword, string, comment and number tokens', async () => {
    expectLuaTokens((await prismAdapter.highlight(LUA_CODE, 'lua')).tokens);
  });

  it('highlights known language with correct token types', async () => {
    const code = 'const x = 42;';
    const result = await prismAdapter.highlight(code, 'javascript');

    expect(result.tokens).toHaveLength(1);
    const line = result.tokens[0] ?? [];

    // Should contain at least keyword ("const"), plain/variable, operator, number, punctuation
    const types = line.map(t => t.type);
    expect(types).toContain('keyword');
    expect(types).toContain('operator');
    expect(types).toContain('number');
    expect(types).toContain('punctuation');

    // Reconstructed text should match original
    const text = line.map(t => t.content).join('');
    expect(text).toBe(code);
  });

  it('highlights HTTP request with correct token types', async () => {
    const code = 'GET /api/users HTTP/1.1\nHost: api.example.com';
    const result = await prismAdapter.highlight(code, 'http');

    expect(result.tokens).toHaveLength(2);

    // First line should contain function (HTTP method maps to function due to shared Prism type)
    const line1Types = result.tokens[0]?.map(t => t.type) ?? [];
    expect(line1Types).toContain('function');

    // Second line should contain attr-name (header name)
    const line2Types = result.tokens[1]?.map(t => t.type) ?? [];
    expect(line2Types).toContain('attr-name');

    // Reconstructed text should match original
    const text = result.tokens.map(line => line.map(t => t.content).join('')).join('\n');
    expect(text).toBe(code);
  });

  it('handles unknown language gracefully', async () => {
    const code = 'some code';
    // Cast to bypass type checking — simulates unsupported language at runtime
    const result = await prismAdapter.highlight(code, 'nonexistent-lang' as never);

    // Falls back to plain tokens
    expect(result.tokens).toHaveLength(1);
    expect(result.tokens[0]).toEqual([{ content: 'some code', type: 'plain' }]);
  });

  it('flattens nested tokens', async () => {
    // Template literals produce nested Prism tokens (template-string > interpolation)
    const code = '`hello ${name}`';
    const result = await prismAdapter.highlight(code, 'javascript');

    expect(result.tokens).toHaveLength(1);
    const line = result.tokens[0] ?? [];

    // All tokens should be flat (no nesting) and reconstructed text matches
    for (const token of line) {
      expect(typeof token.content).toBe('string');
      expect(typeof token.type).toBe('string');
    }
    const text = line.map(t => t.content).join('');
    expect(text).toBe(code);
  });
});

describe('shikiAdapter', () => {
  // Keep the real highlighter cached across languages. Only mock tests need fresh modules.
  const isolateShikiMock = () => {
    rs.resetModules();
    onTestFinished(() => {
      rs.doUnmock('shiki/core');
      rs.restoreAllMocks();
      rs.resetModules();
    });
  };

  const examples = {
    javascript: 'const x = 42;',
    typescript: 'const x: number = 42;',
    jsx: 'const x = <div title="hello" />;',
    tsx: 'const x: JSX.Element = <div title="hello" />;',
    bash: 'echo "hello"',
    shell: 'echo "hello"',
    json: '{"hello": 42}',
    html: '<style>p { color: red; }</style><script>const x = "hello";</script>',
    xml: '<hello value="42" />',
    css: 'p { color: red; }',
    python: 'def hello():\n    return 42',
    go: 'package main\nfunc main() { println("hello") }',
    sql: 'SELECT * FROM users WHERE id = 42;',
    yaml: 'hello: "world"',
    markdown: '# Hello\n```javascript\nconst x = 42;\n```',
    lua: LUA_CODE,
    rust: 'fn main() { let x = 42; }',
    java: 'public class Hello { int x = 42; }',
    c: 'int main() { return 42; }',
    cpp: 'int main() { return 42; }',
    http: 'GET /hello HTTP/1.1\nContent-Type: application/json\n\n{"hello": 42}',
  } satisfies Record<ShikiLanguage, string>;

  it.each(Object.entries(examples))(
    'preserves text and highlights supported language %s',
    async (language, code) => {
      const { shikiAdapter } = await import('./shiki');
      const { tokens } = await shikiAdapter.highlight(code, language as ShikiLanguage);
      expect(tokens.map(line => line.map(token => token.content).join('')).join('\n')).toBe(code);
      expect(tokens.flat().some(token => token.type !== 'plain')).toBe(true);
    },
  );

  it('advertises the tested languages, including the shell alias', async () => {
    const { shikiAdapter } = await import('./shiki');
    expect([...shikiAdapter.getSupportedLanguages()].sort()).toEqual(Object.keys(examples).sort());
    expect(await shikiAdapter.highlight(examples.shell, 'shell')).toEqual(
      await shikiAdapter.highlight(examples.bash, 'bash'),
    );
  });

  it('preserves full-bundle tokenization, including embedded languages', async () => {
    const { createHighlighter } = await import('shiki');
    const { createShikiHighlighter } = await import('./createShikiHighlighter');
    const [reference, scoped] = await Promise.all([
      createHighlighter({ themes: ['github-light'], langs: Object.keys(examples) }),
      createShikiHighlighter(),
    ]);
    try {
      for (const lang of Object.keys(examples) as ShikiLanguage[]) {
        const code = examples[lang];
        const options = { lang, theme: 'github-light', includeExplanation: true } as const;
        expect(scoped.codeToTokensBase(code, options)).toEqual(
          reference.codeToTokensBase(code, options),
        );
      }
    } finally {
      reference.dispose();
      scoped.dispose();
    }
  });

  it('highlights Lua with keyword, string, comment and number tokens', async () => {
    const { shikiAdapter } = await import('./shiki');
    expectLuaTokens((await shikiAdapter.highlight(LUA_CODE, 'lua')).tokens);
  });

  it('highlights code with correct token types', async () => {
    const { shikiAdapter } = await import('./shiki');
    const code = 'const x = 42;';
    const result = await shikiAdapter.highlight(code, 'javascript');

    expect(result.tokens).toHaveLength(1);
    const line = result.tokens[0] ?? [];

    // Should have typed tokens, not all plain
    const types = new Set(line.map(t => t.type));
    expect(types.size).toBeGreaterThan(1);

    // Reconstructed text should match original
    const text = line.map(t => t.content).join('');
    expect(text).toBe(code);
  });

  it('highlights HTTP with correct token types', async () => {
    const { shikiAdapter } = await import('./shiki');
    const code = 'GET /api/users HTTP/1.1';
    const result = await shikiAdapter.highlight(code, 'http');

    expect(result.tokens).toHaveLength(1);
    const line = result.tokens[0] ?? [];
    const types = new Set(line.map(t => t.type));
    expect(types.size).toBeGreaterThan(1);

    const text = line.map(t => t.content).join('');
    expect(text).toBe(code);
  });

  it('lazy-loads highlighter on first use', async () => {
    isolateShikiMock();

    const createHighlighterCore = rs.fn().mockResolvedValue({
      codeToTokensBase: () => [[{ content: 'test', explanation: [] }]],
    });
    rs.doMock('shiki/core', () => ({ createHighlighterCore }));

    const { shikiAdapter } = await import('./shiki');

    expect(createHighlighterCore).not.toHaveBeenCalled();
    await Promise.all([
      shikiAdapter.highlight('test', 'javascript'),
      shikiAdapter.highlight('test2', 'typescript'),
    ]);

    // Highlighter created only once despite two highlight calls
    expect(createHighlighterCore).toHaveBeenCalledTimes(1);
  });

  it('falls back to plain tokens on error', async () => {
    isolateShikiMock();

    rs.doMock('shiki/core', () => ({
      createHighlighterCore: rs.fn().mockRejectedValue(new Error('shiki load failed')),
    }));

    const { shikiAdapter } = await import('./shiki');
    const result = await shikiAdapter.highlight('hello\nworld', 'javascript');

    expect(result.tokens).toHaveLength(2);
    expect(result.tokens[0]).toEqual([{ content: 'hello', type: 'plain' }]);
    expect(result.tokens[1]).toEqual([{ content: 'world', type: 'plain' }]);
  });
});

describe('highlightJsAdapter', () => {
  it('highlights Lua with keyword, string, comment and number tokens', async () => {
    expectLuaTokens((await highlightJsAdapter.highlight(LUA_CODE, 'lua')).tokens);
  });

  it('highlights code with correct token types', async () => {
    const code = 'const x = 42;';
    const result = await highlightJsAdapter.highlight(code, 'javascript');

    expect(result.tokens).toHaveLength(1);
    const line = result.tokens[0] ?? [];

    // Should have typed tokens, not all plain
    const types = new Set(line.map(t => t.type));
    expect(types.size).toBeGreaterThan(1);

    // Reconstructed text should match original
    const text = line.map(t => t.content).join('');
    expect(text).toBe(code);
  });

  it('highlights HTTP with correct token types', async () => {
    const code = 'GET /api/users HTTP/1.1\nHost: api.example.com';
    const result = await highlightJsAdapter.highlight(code, 'http');

    expect(result.tokens).toHaveLength(2);
    const line1Types = result.tokens[0]?.map(t => t.type) ?? [];
    expect(line1Types).toContain('keyword'); // GET method

    const text = result.tokens.map(line => line.map(t => t.content).join('')).join('\n');
    expect(text).toBe(code);
  });

  it('decodes HTML entities correctly', async () => {
    // Comparison operators produce &lt; and &gt; in hljs HTML output
    const code = 'if (a < b && c > d) {}';
    const result = await highlightJsAdapter.highlight(code, 'javascript');

    // Reconstructed text must match original — entities decoded back to < > &
    const allText = result.tokens
      .flat()
      .map(t => t.content)
      .join('');
    expect(allText).toBe(code);
  });

  it('falls back to plain tokens on error', async () => {
    rs.resetModules();

    rs.doMock('highlight.js', () => ({
      default: {
        highlight: () => {
          throw new Error('hljs failed');
        },
      },
    }));

    const { highlightJsAdapter: adapter } = await import('./highlightjs');
    const result = await adapter.highlight('hello\nworld', 'javascript');

    expect(result.tokens).toHaveLength(2);
    expect(result.tokens[0]).toEqual([{ content: 'hello', type: 'plain' }]);
    expect(result.tokens[1]).toEqual([{ content: 'world', type: 'plain' }]);

    rs.restoreAllMocks();
  });
});
