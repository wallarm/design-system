// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// A file input's files are what it holds, so a secret one names none of them.
// Ours: `FileInput` parts stand in for the web file input, which lists no items
// (its files aren't parts), and a keyed stand-in reaches the listed-items path.
import { afterEach, expect, it } from '@rstest/core';
import { cleanup, render } from '@testing-library/react';

import { definePrimitive } from '../kernel/definePrimitive';
import { createParts } from '../react/createParts';
import { HiddenInput, Root, Trigger } from '../react/parts/fileInput/FileInput';
import { createAgent } from './agent';

afterEach(() => {
  // Ours: the registry is realm-global, so one test's components would reach the next.
  cleanup();
});

const files = () => [new File(['a'], 'passport.pdf'), new File(['b'], 'tax.pdf')];

it('a secret file input lists its files without their names', async () => {
  render(
    <div data-agent-secret=''>
      <Root value={files()} maxFiles={2} aria-label='Documents' data-testid='files'>
        <Trigger>Browse Files</Trigger>
        <HiddenInput />
      </Root>
    </div>,
  );
  const agent = createAgent();
  const [entry] = agent.snapshot();
  expect(entry?.value).toBe('[redacted]');
  // Ours: no item parts, so no items at all, where upstream's read `[redacted]`.
  expect(entry?.items).toBeUndefined();
  expect(JSON.stringify(agent.snapshot())).not.toContain('passport');
  expect(await agent.query({ text: 'passport' })).toEqual([]);
});

// Ours: a file list whose files are keyed parts, the way an agent-facing one would list them.
const fileList = definePrimitive({
  name: 'file-upload',
  state: () => ({ value: ['passport', 'tax'] }),
  api: ({ store }) => ({ setValue: (value: string[]) => store.set({ value }) }),
  slots: { root: {}, item: {} },
});
const FileList = createParts(fileList, { root: 'div', item: 'span' });

it("a secret file input's listed files read [redacted]", async () => {
  render(
    <div data-agent-secret=''>
      <FileList.Root aria-label='Documents'>
        <FileList.Item value='passport'>passport.pdf</FileList.Item>
        <FileList.Item value='tax'>tax.pdf</FileList.Item>
      </FileList.Root>
    </div>,
  );
  const agent = createAgent();
  const [entry] = agent.snapshot();
  expect(entry?.items?.map(item => item.label)).toEqual(['[redacted]', '[redacted]']);
  expect(JSON.stringify(agent.snapshot())).not.toContain('passport.pdf');
  expect(JSON.stringify(await agent.query({ text: 'passport' }))).not.toContain('passport.pdf');
});
