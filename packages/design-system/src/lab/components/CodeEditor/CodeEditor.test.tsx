// Lab-only checks; the DS tests run on the twin as `*.ds.test.tsx`.
import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as DsStories from '../../../components/CodeEditor/CodeEditor.stories';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import * as LabStories from './CodeEditor.stories';

const { default: _meta, ...stories } = LabStories;
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

// The lab CodeSnippet's parity options (CodeSnippet.test.tsx): the chrome around the editor is its.
const CLIP = '[&:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip';
const area = scrollAreaParity();
const PARITY = {
  aliases: { 'tooltip-trigger': 'button', toggle: 'button', 'dialog-trigger': 'button' },
  classAliases: {
    ...area.classAliases,
    '[&_[data-part=viewport]:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip': '',
  },
  labOnlyClasses: {
    ...area.labOnlyClasses,
    'scroll-area-viewport': `${area.labOnlyClasses['scroll-area-viewport']} ${CLIP}`,
    'tabs-list': (el: Element) =>
      el.getAttribute('role') === 'tablist' ? '[&_[data-slot=tabs-indicator]]:bottom-0' : '',
    button: (el: Element) =>
      [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
  },
  ignoreAttrs: {
    'scroll-area-corner': ['data-state'],
    button: ['data-disabled', 'aria-disabled', 'aria-pressed'],
  },
};

/** Every editor on the page has its engine (no static fallback is left). */
const enginesLoaded = async () => {
  await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull(), {
    timeout: 5000,
  });
};

describe('Look parity with components/CodeEditor CodeEditor', () => {
  it.each(Object.keys(stories))('%s looks the same', async name => {
    const DsStory = (Ds as Record<string, FC>)[name] as FC;
    const lab = (stories as Record<string, unknown>)[name];
    expect(
      await lookParity(labStory(lab), <DsStory />, { ...PARITY, prepare: enginesLoaded }),
    ).toBe('');
  });

  it('the open find and replace panel looks the same', async () => {
    const openSearch = async () => {
      await enginesLoaded();
      await userEvent.click(screen.getByTestId('editing--editor'));
      await userEvent.keyboard('{Control>}f{/Control}');
      await screen.findByTestId('editing--search');
      await userEvent.keyboard('x');
      // The DS Button and ToggleButton have no data-slot of their own, which lookParity pairs by;
      // name them as the lab ones are (as Button.test.tsx passes `data-slot='button'` to both).
      for (const button of document.querySelectorAll(
        '[data-slot=code-editor-search] button:not([data-slot])',
      ))
        button.setAttribute('data-slot', 'button');
    };
    expect(
      await lookParity(labStory(stories.EditingWorkflow), <Ds.EditingWorkflow />, {
        ...PARITY,
        prepare: openSearch,
      }),
    ).toBe('');
  });
});

describe('Engine chunk boundary', () => {
  // components/CodeEditor/lib/engineBoundary.test.ts, for the twin's own main-chunk files.
  const STATIC_IMPORT = /^import\s+(?!type\b)[^;]*?from\s+'([^']+)'/gm;
  const FORBIDDEN = /(^|\/)engine(\/|$)|^@codemirror\/|^@lezer\/|^json-schema-library$/;

  it.each(['index.ts', 'CodeEditorRoot.tsx', 'CodeEditorContent.tsx'])(
    '%s has no static runtime import of the engine',
    file => {
      const source = readFileSync(join(__dirname, file), 'utf8');
      const imports = [...source.matchAll(STATIC_IMPORT)].map(match => match[1] ?? '');
      expect(imports.filter(specifier => FORBIDDEN.test(specifier))).toEqual([]);
    },
  );
});
