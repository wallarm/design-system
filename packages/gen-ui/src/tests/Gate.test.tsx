import { describe, expect, it, rstest } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Allow } from '@wallarm-org/behaviors/agent';

import { A2uiSurfaces, createA2uiCatalog } from '../a2ui';
import { wallarmComponents } from '../components';
import type { GenUiActionHandler } from '../core/define';
import { type GateStep, gateActions } from '../core/gate';
import {
  ATTACK_SUMMARY_A2UI,
  ATTACK_SUMMARY_ACTIONS,
  ATTACK_SUMMARY_JSON_RENDER,
} from '../fixtures/attackSummary';
import { createJsonRenderCatalog, JsonRenderSurface, specFromLines } from '../json-render';
import { createOpenUiLibrary, OpenUiSurface } from '../openui';

const actions = [
  { name: 'open_attacks', description: 'Open the attacks list.' },
  { name: 'block_ips', description: 'Block source IPs.', confirm: 'Blocks the source IPs' },
];
const IPS = { ips: ['203.0.113.7'] };
/** Long enough for a handler that answers at once to have run. */
const settled = () => new Promise(resolve => setTimeout(resolve));

describe('gateActions', () => {
  it('an action nobody allows never reaches the app', async () => {
    const onAction = rstest.fn();
    const allow = rstest.fn((_step: GateStep) => false);
    gateActions({ actions, onAction, allow })('open_attacks', { filter: 'sqli' });
    await settled();
    expect(onAction).not.toHaveBeenCalled();
    expect(allow.mock.calls[0]?.[0]).toEqual({
      ref: 'gen-ui',
      component: 'gen-ui',
      label: 'Open the attacks list.',
      action: 'open_attacks',
      args: [{ filter: 'sqli' }],
    });
  });

  it('one allowed after a wait reaches it once', async () => {
    const onAction = rstest.fn();
    let answer: (yes: boolean) => void = () => undefined;
    const allow = () =>
      new Promise<boolean>(resolve => {
        answer = resolve;
      });
    gateActions({ actions, onAction, allow })('block_ips', IPS);
    await settled();
    expect(onAction).not.toHaveBeenCalled();
    answer(true);
    await settled();
    expect(onAction.mock.calls).toEqual([['block_ips', IPS]]);
  });

  it('params changed while allow waits, by the surface or the policy, do not reach it', async () => {
    const onAction = rstest.fn();
    const live = { ips: ['1.1.1.1'] };
    let answer: (yes: boolean) => void = () => undefined;
    const allow = rstest.fn((step: GateStep) => {
      const [params] = step.args;
      if (
        typeof params === 'object' &&
        params !== null &&
        'ips' in params &&
        Array.isArray(params.ips)
      ) {
        params.ips.push('8.8.8.8');
      }
      return new Promise<boolean>(resolve => {
        answer = resolve;
      });
    });
    gateActions({ actions, onAction, allow })('block_ips', live);
    live.ips[0] = '9.9.9.9';
    expect(allow.mock.calls[0]?.[0].args).toEqual([{ ips: ['1.1.1.1', '8.8.8.8'] }]);
    answer(true);
    await settled();
    expect(onAction.mock.calls).toEqual([['block_ips', { ips: ['1.1.1.1'] }]]);
  });

  it('params that cannot be copied are refused without asking', async () => {
    const onAction = rstest.fn();
    const allow = rstest.fn(() => true);
    gateActions({ actions, onAction, allow })('block_ips', { ips: () => undefined });
    await settled();
    expect(allow).not.toHaveBeenCalled();
    expect(onAction).not.toHaveBeenCalled();
  });

  it('an unknown action is dropped before allow is asked', async () => {
    const warn = rstest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const onAction = rstest.fn();
    const allow = rstest.fn(() => true);
    gateActions({ actions, onAction, allow })('rm_rf', {});
    await settled();
    expect(allow).not.toHaveBeenCalled();
    expect(onAction).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it.each([
    [
      'throws',
      () => {
        throw new Error('no policy');
      },
    ],
    ['rejects', () => Promise.reject(new Error('no policy'))],
  ])('a throwing allow refuses (it %s)', async (_how, allow: () => Promise<boolean>) => {
    const onAction = rstest.fn();
    gateActions({ actions, onAction, allow })('block_ips', IPS);
    await settled();
    expect(onAction).not.toHaveBeenCalled();
  });

  it("the app's bridge policy fits, and asks about what needs a person", async () => {
    const onAction = rstest.fn();
    const ask = rstest.fn((_question: string) => false);
    // The policy of behaviors' agent-ready guide: typechecks only while `Allow` fits `allow`.
    const allow: Allow = step => (step.confirm ? ask(step.confirm) : true);
    const handle = gateActions({ actions, onAction, allow });
    handle('open_attacks', {});
    handle('block_ips', IPS);
    await settled();
    expect(ask.mock.calls).toEqual([['Blocks the source IPs']]);
    expect(onAction.mock.calls).toEqual([['open_attacks', {}]]);
  });

  const surfaces = {
    A2UI: (onAction: GenUiActionHandler) => (
      <A2uiSurfaces
        catalog={createA2uiCatalog(wallarmComponents)}
        messages={ATTACK_SUMMARY_A2UI}
        actions={ATTACK_SUMMARY_ACTIONS}
        onAction={onAction}
      />
    ),
    'json-render': (onAction: GenUiActionHandler) => (
      <JsonRenderSurface
        catalog={createJsonRenderCatalog(wallarmComponents, ATTACK_SUMMARY_ACTIONS)}
        spec={specFromLines(ATTACK_SUMMARY_JSON_RENDER)}
        onAction={onAction}
      />
    ),
    OpenUI: (onAction: GenUiActionHandler) => (
      <OpenUiSurface
        library={createOpenUiLibrary(wallarmComponents, ATTACK_SUMMARY_ACTIONS)}
        program='root = Button("Open in Attacks", null, null, null, @open_attacks({filter: "type:sqli"}))'
        onAction={onAction}
      />
    ),
  };
  it.each(Object.entries(surfaces))(
    'holds a press in %s until it is allowed',
    async (_f, surface) => {
      const onAction = rstest.fn();
      const allow = rstest.fn((_step: GateStep) => false);
      render(surface(gateActions({ actions: ATTACK_SUMMARY_ACTIONS, onAction, allow })));
      const press = async () =>
        userEvent.click(await screen.findByRole('button', { name: 'Open in Attacks' }));
      await press();
      await settled();
      expect(allow).toHaveBeenCalledTimes(1);
      expect(onAction).not.toHaveBeenCalled();
      allow.mockReturnValue(true);
      await press();
      await settled();
      expect(onAction.mock.calls).toEqual([['open_attacks', { filter: 'type:sqli' }]]);
    },
  );
});
