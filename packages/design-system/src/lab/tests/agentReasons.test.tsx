// An agent's action reaches the twin's change callback: a controlled twin must follow it. Each
// twin forwards the kernel's details as they are, `imperative` included. (A closed Tour renders
// nothing an agent lists, so its `started` has no case here.)

import type { ReactElement } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render } from '@testing-library/react';
import { createAgent } from '@wallarm-org/behaviors/agent';

import { HoverCard, HoverCardContent, HoverCardTrigger } from '../components/HoverCard';
import {
  ImageCropper,
  ImageCropperImage,
  ImageCropperSelection,
  ImageCropperViewport,
} from '../components/ImageCropper';
import { Slider, SliderControl, SliderThumb } from '../components/Slider';
import { Stepper, StepperItem, StepperList, StepperTrigger } from '../components/Stepper';
import { Tooltip, TooltipContent, TooltipTrigger } from '../components/Tooltip';
import { TreeView, TreeViewItem } from '../components/TreeView';
import { defined } from '../testing/dom';

type Seen = { reason?: unknown; status?: unknown };

async function run(
  ui: (spy: (value: unknown, details: Seen) => void) => ReactElement,
  component: string,
  action: string,
  args: unknown[],
) {
  const spy = rs.fn<(value: unknown, details: Seen) => void>();
  render(ui(spy));
  const agent = createAgent();
  const entry = defined(
    agent.snapshot().find(item => item.component === component),
    component,
  );
  await act(() => agent.act({ steps: [{ ref: entry.ref, action, args }] }));
  return defined(spy.mock.lastCall, `${component}'s change`)[1];
}

describe("an agent's action reaches the lab twin's callback", () => {
  it('Slider setValue → onValueChange, imperative', async () => {
    const details = await run(
      spy => (
        <Slider aria-label='Volume' onValueChange={spy}>
          <SliderControl>
            <SliderThumb />
          </SliderControl>
        </Slider>
      ),
      'slider',
      'setValue',
      [30],
    );
    expect(details.reason).toBe('imperative');
  });

  it('Stepper setStep → onStepChange, imperative', async () => {
    const details = await run(
      spy => (
        <Stepper count={2} defaultStep={0} onStepChange={spy}>
          <StepperList aria-label='Steps'>
            <StepperItem index={0}>
              <StepperTrigger>One</StepperTrigger>
            </StepperItem>
            <StepperItem index={1}>
              <StepperTrigger>Two</StepperTrigger>
            </StepperItem>
          </StepperList>
        </Stepper>
      ),
      'stepper',
      'setStep',
      [1],
    );
    expect(details.reason).toBe('imperative');
  });

  it('Tooltip setOpen → onOpenChange, imperative', async () => {
    const details = await run(
      spy => (
        <Tooltip onOpenChange={spy}>
          <TooltipTrigger>Hover</TooltipTrigger>
          <TooltipContent>Body</TooltipContent>
        </Tooltip>
      ),
      'tooltip',
      'setOpen',
      [true],
    );
    expect(details.reason).toBe('imperative');
  });

  it('HoverCard setOpen → onOpenChange, imperative', async () => {
    const details = await run(
      spy => (
        <HoverCard onOpenChange={spy}>
          <HoverCardTrigger>
            <a href='#ada'>Ada</a>
          </HoverCardTrigger>
          <HoverCardContent>Card</HoverCardContent>
        </HoverCard>
      ),
      'hover-card',
      'setOpen',
      [true],
    );
    expect(details.reason).toBe('imperative');
  });

  it('TreeView setExpanded → onExpandedChange, imperative', async () => {
    const details = await run(
      spy => (
        <TreeView aria-label='Files' onExpandedChange={spy}>
          <TreeViewItem value='parent'>
            Parent
            <TreeViewItem value='child'>Child</TreeViewItem>
          </TreeViewItem>
        </TreeView>
      ),
      'tree-view',
      'setExpanded',
      [['parent']],
    );
    expect(details.reason).toBe('imperative');
  });

  it('ImageCropper setZoom → onZoomChange, imperative', async () => {
    const details = await run(
      spy => (
        <ImageCropper onZoomChange={spy}>
          <ImageCropperViewport>
            <ImageCropperImage src='data:image/png;base64,' alt='Avatar' />
            <ImageCropperSelection />
          </ImageCropperViewport>
        </ImageCropper>
      ),
      'image-cropper',
      'setZoom',
      [2],
    );
    expect(details.reason).toBe('imperative');
  });
});
