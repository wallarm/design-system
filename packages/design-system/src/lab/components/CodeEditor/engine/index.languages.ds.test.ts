// The DS oracle: components/CodeEditor/engine/index.languages.test.ts, run on the lab twin; only imports change.
import { language as languageFacet } from '@codemirror/language';
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { loadLanguageExtension } from '../../../../components/CodeEditor/engine/languages';
import { mountEngine, unmountAllEngines } from './testEngine';

afterEach(unmountAllEngines);

/**
 * Lets every already-resolved dynamic import run its `.then` (Rstest has no
 * `dynamicImportSettled`). The tests warm the parser modules first, so the engine's
 * `import()` settles within a microtask and one macrotask turn drains it.
 */
const flushDynamicImports = () =>
  new Promise<void>(resolve => {
    setTimeout(resolve, 0);
  });

describe('lazy language reconfigure', () => {
  it('reconfigures the language compartment once the parser loads', async () => {
    const { handle } = mountEngine({ value: 'const a = 1;', language: 'javascript' });
    await rs.waitFor(() => expect(handle.view.state.facet(languageFacet)?.name).toBe('javascript'));
  });

  it('switches from json to python via update()', async () => {
    const { handle, rerender } = mountEngine({ value: '{}', language: 'json' });
    expect(handle.view.state.facet(languageFacet)?.name).toBe('json');
    rerender({ language: 'python', value: 'x = 1' });
    await rs.waitFor(() => expect(handle.view.state.facet(languageFacet)?.name).toBe('python'));
  });

  // The parser modules are warmed first, so the flush below always covers the engine's `.then`
  // (a cold import could still be pending, making the assertions pass without testing anything).
  it('applies a lazy load when the language did not change (positive control)', async () => {
    await loadLanguageExtension('python');
    const { handle } = mountEngine({ value: 'x', language: 'python' });
    await flushDynamicImports();
    await loadLanguageExtension('python');
    expect(handle.view.state.facet(languageFacet)?.name).toBe('python');
  });

  it('drops a lazy load when the language changed before it resolved', async () => {
    await loadLanguageExtension('python');
    const { handle, rerender } = mountEngine({ value: 'x', language: 'python' });
    rerender({ language: 'json' });
    await flushDynamicImports();
    await loadLanguageExtension('python');
    expect(handle.view.state.facet(languageFacet)?.name).toBe('json');
  });

  it('does not dispatch into a destroyed view', async () => {
    await loadLanguageExtension('typescript');
    const { handle } = mountEngine({ value: 'x', language: 'typescript' });
    const dispatch = rs.spyOn(handle.view, 'dispatch');
    handle.destroy();
    await flushDynamicImports();
    await loadLanguageExtension('typescript');
    expect(dispatch).not.toHaveBeenCalled();
  });
});
