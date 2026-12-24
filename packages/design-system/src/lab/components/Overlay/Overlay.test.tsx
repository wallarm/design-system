// The lab Overlay is the DS Overlay re-exported. DS Overlay has a recipe test (copied as
// classes.ds.test.ts) and a screenshot-only e2e, so this pins the twin to the DS: the same markup
// and look open and closed, the attribute surface on the div, and the same public API.
import type { ReactElement } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Overlay';
import { overlayClassNames } from '../../../components/Overlay/classes';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { Overlay } from './index';
import * as Stories from './Overlay.stories';

const markup = (tree: ReactElement): string => {
  const { container, unmount } = render(tree);
  const html = container.innerHTML;
  unmount();
  return html;
};

describe('look parity with components/Overlay', () => {
  // The scrim has no data-slot of its own; the test gives it one to pair by.
  it.each([undefined, 'open', 'closed'])('data-state %s', async state => {
    expect(
      await lookParity(
        <Overlay data-slot='overlay' data-state={state} />,
        <DsIndex.Overlay data-slot='overlay' data-state={state} />,
      ),
    ).toBe('');
    expect(markup(<Overlay data-state={state} />)).toBe(
      markup(<DsIndex.Overlay data-state={state} />),
    );
  });
});

describe('Overlay', () => {
  it('renders the scrim div with the DS recipe', () => {
    renderStory(Stories.Basic);
    const overlay = screen.getByTestId('overlay');
    expect(overlay.tagName).toBe('DIV');
    expect(overlay.className).toBe(overlayClassNames);
  });

  it('forwards arbitrary props to the div', () => {
    render(
      <Overlay
        data-testid='overlay'
        data-analytics-id='scrim'
        data-analytics-props='{"place":"dialog"}'
        aria-hidden
        id='o'
      />,
    );
    const overlay = screen.getByTestId('overlay');
    expect(overlay).toHaveAttribute('data-analytics-id', 'scrim');
    expect(overlay).toHaveAttribute('data-analytics-props', '{"place":"dialog"}');
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(overlay).toHaveAttribute('id', 'o');
  });
});

describe('Public API', () => {
  it('exports what the DS index exports, the same component', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(Overlay).toBe(DsIndex.Overlay);
  });
});
