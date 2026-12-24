import { afterEach, describe, expect, it, rstest } from '@rstest/core';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { A2uiSurfaces, createA2uiCatalog } from '../a2ui';
import { wallarmComponents } from '../components';
import { NO_RESULTS_SCENARIO } from '../fixtures/noResults';
import { openUiAnswer } from '../fixtures/openui';
import { toStreams } from '../fixtures/stream';
import { createJsonRenderCatalog, JsonRenderSurface, specFromLines } from '../json-render';
import { createOpenUiLibrary, OpenUiSurface } from '../openui';
import * as warnModule from '../render/warn';

afterEach(cleanup);

const scenario = NO_RESULTS_SCENARIO;
const streams = toStreams(scenario);

const surfaces = {
  A2UI: (onAction: () => unknown) => (
    <A2uiSurfaces
      catalog={createA2uiCatalog(wallarmComponents)}
      messages={streams.a2ui.map(l => l.line)}
      actions={scenario.actions}
      onAction={onAction}
    />
  ),
  'json-render': (onAction: () => unknown) => (
    <JsonRenderSurface
      catalog={createJsonRenderCatalog(wallarmComponents, scenario.actions)}
      spec={specFromLines(streams.jsonRender.map(l => l.line))}
      onAction={onAction}
    />
  ),
  OpenUI: (onAction: () => unknown) => {
    const { program, data } = openUiAnswer(streams.openui);
    return (
      <OpenUiSurface
        library={createOpenUiLibrary(wallarmComponents, scenario.actions)}
        program={program}
        data={data}
        onAction={onAction}
        onError={rstest.fn()}
      />
    );
  },
};

const failure = new Error('offline');
const handlers = {
  throws: () => {
    throw failure;
  },
  rejects: () => Promise.reject(failure),
};

describe("an app's onAction that fails", () => {
  for (const [format, surface] of Object.entries(surfaces)) {
    for (const [how, onAction] of Object.entries(handlers)) {
      it(`is reported, not left unhandled, when it ${how} in ${format}`, async () => {
        const unhandled = rstest.fn();
        process.on('unhandledRejection', unhandled);
        const warn = rstest.spyOn(warnModule, 'warn').mockImplementation(() => {});
        try {
          render(surface(onAction));
          const button = await screen.findByRole('button', { name: 'Search the last 30 days' });
          await userEvent.click(button);
          await waitFor(() =>
            expect(warn).toHaveBeenCalledWith('action "search_attacks" failed', failure),
          );
          // A rejection is reported unhandled after the microtask queue drains.
          await new Promise(resolve => setTimeout(resolve, 0));
          expect(unhandled).not.toHaveBeenCalled();
          // The surface is still there and still fires.
          await userEvent.click(screen.getByRole('button', { name: 'Search the last 30 days' }));
          await waitFor(() => expect(warn).toHaveBeenCalledTimes(2));
        } finally {
          process.off('unhandledRejection', unhandled);
          warn.mockRestore();
        }
      });
    }
  }
});
