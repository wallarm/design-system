import type { FC, ReactElement, ReactNode } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as Ds from '../../../components/Banner';
import * as DsStories from '../../../components/Banner/Banner.stories';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabStories from './Banner.stories';
import * as Lab from './index';

// The parts the fixtures use, which both kits fit.
interface Parts {
  Banner: FC<{
    variant?: 'info' | 'primary' | 'warning';
    'data-testid'?: string;
    'data-analytics-id'?: string;
    children: ReactNode;
  }>;
  BannerIcon: FC;
  BannerContent: FC<{ children: ReactNode }>;
  BannerTitle: FC<{ action?: ReactNode; children: ReactNode }>;
  BannerLink: FC<{ href?: string; 'data-analytics-id'?: string; children: ReactNode }>;
  BannerDescription: FC<{ children: ReactNode }>;
  BannerControls: FC<{ children: ReactNode }>;
  BannerClose: FC<{ className?: string; 'data-analytics-id'?: string }>;
}

const full = (
  P: Parts,
  extra: { variant?: 'primary' | 'warning'; 'data-analytics-id'?: string } = {},
): ReactElement => (
  <P.Banner variant='info' data-testid='banner' {...extra}>
    <P.BannerIcon />
    <P.BannerContent>
      <P.BannerTitle
        action={
          <P.BannerLink href='#' data-analytics-id='BANNER_LINK'>
            More
          </P.BannerLink>
        }
      >
        Title
      </P.BannerTitle>
      <P.BannerDescription>Description</P.BannerDescription>
    </P.BannerContent>
    <P.BannerControls>
      <P.BannerClose data-analytics-id='BANNER_CLOSE' />
    </P.BannerControls>
  </P.Banner>
);

const testIds = (ui: ReactElement): string[] => {
  const { container, unmount } = render(ui);
  const ids = [...container.querySelectorAll('[data-testid]')].flatMap(
    el => el.getAttribute('data-testid') ?? [],
  );
  unmount();
  return ids.sort();
};

describe('Banner (DS parity)', () => {
  it('cascades the same test ids as the DS', () => {
    expect(testIds(full(Lab))).toEqual(testIds(full(Ds)));
  });

  it('keeps consumer data-analytics-id on the root, the close button and the link', () => {
    render(full(Lab, { 'data-analytics-id': 'BANNER' }));
    expect(screen.getByTestId('banner')).toHaveAttribute('data-analytics-id', 'BANNER');
    expect(screen.getByTestId('banner--close')).toHaveAttribute(
      'data-analytics-id',
      'BANNER_CLOSE',
    );
    expect(screen.getByTestId('banner--close').tagName).toBe('BUTTON');
    expect(screen.getByTestId('banner--link')).toHaveAttribute('data-analytics-id', 'BANNER_LINK');
    expect(screen.getByTestId('banner--link').tagName).toBe('A');
  });

  it('is a status region with a named close button', () => {
    render(full(Lab));
    expect(screen.getByRole('status')).toHaveAttribute('data-variant', 'info');
    expect(screen.getByRole('button', { name: 'close' })).toBe(screen.getByTestId('banner--close'));
  });

  it('the close button does not submit its form (DS: it did, no `type`)', () => {
    render(<form>{full(Lab)}</form>);
    expect(screen.getByTestId('banner--close')).toHaveAttribute('type', 'button');
  });

  it('the close tooltip says Close on hover', async () => {
    render(full(Lab));
    await userEvent.hover(screen.getByTestId('banner--close'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Close');
  });

  it('the link is alt on primary, default elsewhere', () => {
    const link = (variant: Lab.BannerVariant) => (
      <Lab.Banner variant={variant} data-testid={variant}>
        <Lab.BannerContent>
          <Lab.BannerTitle action={<Lab.BannerLink href='#'>More</Lab.BannerLink>}>
            T
          </Lab.BannerTitle>
        </Lab.BannerContent>
      </Lab.Banner>
    );
    const { unmount } = render(link('primary'));
    const alt = screen.getByTestId('primary--link').className;
    unmount();
    render(link('warning'));
    expect(screen.getByTestId('warning--link').className).not.toBe(alt);
  });
});

// The lab Button and Link carry the `button` primitive's data-slot, which the DS ones lack, and the
// lab Tooltip trigger adds none where Ark adds its part (Attribute precedent): those elements pair
// by test id in 'the link and the text look the same' instead. The close button is the lab Button
// with the DS props (Button.test.tsx holds its parity: it adds aria-disabled / data-disabled styles).
const opts = { ignoreSlots: ['tooltip-trigger', 'button'] };

const classesOf = (ui: ReactElement, ids: string[]): string[] => {
  const { unmount } = render(ui);
  const looks = ids.map(id => [...screen.getByTestId(id).classList].sort().join(' '));
  unmount();
  return looks;
};

describe('Look parity with components/Banner', () => {
  it.each(['primary', 'warning'] as const)('the link and the text look the same on %s', variant => {
    const ids = ['banner--link', 'banner--title', 'banner--description'];
    expect(classesOf(full(Lab, { variant }), ids)).toEqual(classesOf(full(Ds, { variant }), ids));
  });

  it.each([
    'AllColors',
    'WithDescription',
    'WithInlineLink',
    'LongText',
    'CustomIcon',
    'WithActions',
    'Closable',
  ] as const)('%s looks the same', async name => {
    const Story = storyComponent(DsStories, name);
    expect(await lookParity(labStory(Reflect.get(LabStories, name)), <Story />, opts)).toBe('');
  });

  it('Default (every part on) looks the same', async () => {
    const args = {
      ...DsStories.Default.args,
      customIcon: true,
      description: true,
      inlineAction: true,
      actions: true,
      closable: true,
    };
    const Story = storyComponent(DsStories, 'Default');
    expect(await lookParity(labStory(LabStories.Default, args), <Story {...args} />, opts)).toBe(
      '',
    );
  });
});
