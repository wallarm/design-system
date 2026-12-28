// The DS oracle: components/CodeEditor/index.exports.test.ts, run on the lab twin; only imports change.
import { describe, expect, it } from '@rstest/core';

import { httpCompletions } from '../../../components/CodeEditor/lib/httpCompletions';
import * as CodeEditor from './index';

describe('CodeEditor public exports', () => {
  it('exports the built-in HTTP completion source', () => {
    expect(CodeEditor.httpCompletions).toBe(httpCompletions);
  });
});
