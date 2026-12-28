// The DS Avatar suites (Avatar.test, .a11y, .testid, .analytics, .upload and AgentItem.test), ported
// onto the lab parts, plus the lab-only cases: the status callback (R139, notification details), the
// asChild merge order (D3), the type pins (R132), and look parity with `hidden` compared (R130).

import { createRef, type FC, type ReactNode, StrictMode, useState } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ChangeSource } from '@wallarm-org/behaviors';

import { AgentAvatar } from '../../../components/AgentAvatar';
import { AgentGlyph } from '../../../components/AgentGlyph';
import * as DsIndex from '../../../components/Avatar';
import * as DsStories from '../../../components/Avatar/Avatar.stories';
import * as DsFileUpload from '../../../components/FileUpload';
import type { SvgIconProps } from '../../../icons';
import { insetPx } from '../../../lib/agent-characters/geom';
import { defaultLook } from '../../../lib/agent-characters/look';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { TestIdProvider } from '../../../utils/testId';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import * as LabFileUpload from '../FileUpload';
import { byTestId, makeFile, nextFrame, pick } from '../FileUpload/FileUpload.test.helpers';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import * as LabStories from './Avatar.stories';
import type {
  AgentItemProps,
  AgentItemSize,
  AvatarContentProps,
  AvatarDescriptionProps,
  AvatarFallbackProps,
  AvatarImageProps,
  AvatarNameProps,
  AvatarOverlayProps,
  AvatarProps,
  AvatarSize,
  AvatarStatus,
  AvatarStatusChangeDetails,
  AvatarStatusChangeReason,
} from './index';
import * as LabIndex from './index';
import {
  AgentItem,
  Avatar,
  AvatarContent,
  AvatarDescription,
  AvatarFallback,
  AvatarImage,
  AvatarName,
  AvatarOverlay,
} from './index';

const { FileUpload, FileUploadError, FileUploadTrigger, useFilePreviewUrl } = LabFileUpload;

const renderAvatar = (
  props: { src?: string; name?: string; onStatusChange?: AvatarProps['onStatusChange'] } = {},
) =>
  render(
    <Avatar data-testid='av' onStatusChange={props.onStatusChange}>
      <AvatarImage src={props.src} />
      <AvatarFallback name={props.name} />
    </Avatar>,
  );

describe('Avatar', () => {
  it('renders a span root with the default (lg) size on the plate layers', () => {
    renderAvatar();
    const root = screen.getByTestId('av');
    expect(root.tagName).toBe('SPAN');
    expect(root).toHaveAttribute('data-slot', 'avatar');
    expect(root).toHaveClass('rounded-12');
    expect(root).not.toHaveClass('size-32');
    expect(screen.getByTestId('av--image')).toHaveClass('size-32', 'rounded-12');
    expect(screen.getByTestId('av--fallback')).toHaveClass('size-32', 'rounded-12', 'text-xs');
  });

  it.each([
    ['sm', 'size-20', 'rounded-8'],
    ['md', 'size-24', 'rounded-8'],
    ['lg', 'size-32', 'rounded-12'],
  ] as const)('applies the %s size to every plate layer', (size, box, radius) => {
    render(
      <Avatar data-testid='av' size={size}>
        <AvatarImage />
        <AvatarFallback />
        <AvatarOverlay />
      </Avatar>,
    );
    expect(screen.getByTestId('av')).toHaveClass(radius);
    for (const part of ['image', 'fallback', 'overlay']) {
      expect(screen.getByTestId(`av--${part}`)).toHaveClass(box, radius);
    }
    expect(screen.getByTestId('av--fallback')).toHaveClass('text-xs');
  });

  it('applies the xl size: a 56px plate with text-lg initials', () => {
    render(
      <Avatar data-testid='av' size='xl'>
        <AvatarImage />
        <AvatarFallback name='Artem Miskevich' />
        <AvatarOverlay />
      </Avatar>,
    );
    expect(screen.getByTestId('av')).toHaveClass('rounded-16');
    for (const part of ['image', 'fallback', 'overlay']) {
      expect(screen.getByTestId(`av--${part}`)).toHaveClass('size-56', 'rounded-16');
    }
    const fallback = screen.getByTestId('av--fallback');
    expect(fallback).toHaveClass('text-lg');
    expect(fallback).not.toHaveClass('text-xs');
    expect(fallback.textContent).toBe('AM');
  });

  it.each([
    ['xl', 'icon-xl'],
    ['lg', 'icon-md'],
  ] as const)('draws the %s fallback icon at %s', (size, iconClass) => {
    render(
      <Avatar data-testid='av' size={size}>
        <AvatarFallback />
      </Avatar>,
    );
    expect(screen.getByTestId('av--fallback').querySelector('svg')).toHaveClass(iconClass);
  });

  it('shows the fallback while loading and the photo once loaded', async () => {
    const onStatusChange = rs.fn();
    renderAvatar({ src: '/me.png', name: 'Ada Lovelace', onStatusChange });
    const img = screen.getByTestId('av--image');
    const fallback = screen.getByTestId('av--fallback');
    expect(img).toHaveAttribute('data-state', 'hidden');
    expect(fallback).toHaveAttribute('data-state', 'visible');
    expect(fallback).toHaveTextContent('AL');

    fireEvent.load(img);
    await waitFor(() => expect(img).toHaveAttribute('data-state', 'visible'));
    expect(fallback).toHaveAttribute('data-state', 'hidden');
    expect(onStatusChange).toHaveBeenLastCalledWith(
      'loaded',
      expect.objectContaining({ reason: 'image-load' }),
    );
    expect(onStatusChange.mock.lastCall?.[1].event).toBeInstanceOf(Event);
  });

  it('onStatusChange details carry the source', async () => {
    const onStatusChange = rs.fn();
    renderAvatar({ src: '/me.png', name: 'Ada Lovelace', onStatusChange });
    fireEvent.load(screen.getByTestId('av--image'));
    await waitFor(() => expect(onStatusChange).toHaveBeenCalled());
    expect(onStatusChange).toHaveBeenLastCalledWith('loaded', {
      reason: 'image-load',
      event: expect.any(Event),
      source: 'programmatic',
    });
  });

  it('falls back when the photo fails', async () => {
    // Loading already shows the fallback, so assert the error status itself, not only the DOM.
    const onStatusChange = rs.fn();
    renderAvatar({ src: '/broken.png', name: 'Ada Lovelace', onStatusChange });
    const img = screen.getByTestId('av--image');
    fireEvent.error(img);
    await waitFor(() =>
      expect(onStatusChange).toHaveBeenLastCalledWith(
        'error',
        expect.objectContaining({ reason: 'image-error' }),
      ),
    );
    expect(onStatusChange.mock.lastCall?.[1].event).toBeInstanceOf(Event);
    expect(screen.getByTestId('av--fallback')).toHaveAttribute('data-state', 'visible');
    expect(img).toHaveAttribute('data-state', 'hidden');
  });

  it('draws the stroke and tint on the fallback plate, never on the root or the photo', async () => {
    renderAvatar({ src: '/me.png' });
    const root = screen.getByTestId('av');
    const img = screen.getByTestId('av--image');
    const fallback = screen.getByTestId('av--fallback');
    expect(root).not.toHaveClass('border');
    expect(img).not.toHaveClass('border');
    expect(fallback).toHaveClass('border', 'border-border-primary', 'bg-states-primary-hover');
    // Once the photo is visible the fallback is hidden, and the stroke goes with it.
    fireEvent.load(img);
    await waitFor(() => expect(fallback).toHaveAttribute('data-state', 'hidden'));
    expect(fallback).toHaveClass('data-[state=hidden]:hidden');
  });

  it('always renders the image element, even without src', () => {
    renderAvatar();
    expect(screen.getByTestId('av--image').tagName).toBe('IMG');
    expect(screen.getByTestId('av--fallback')).toHaveAttribute('data-state', 'visible');
  });

  it('re-enters loading when src changes, then shows the new photo', async () => {
    const { rerender } = renderAvatar({ src: '/a.png' });
    fireEvent.load(screen.getByTestId('av--image'));
    await waitFor(() =>
      expect(screen.getByTestId('av--image')).toHaveAttribute('data-state', 'visible'),
    );
    rerender(
      <Avatar data-testid='av'>
        <AvatarImage src='blob:preview' />
        <AvatarFallback />
      </Avatar>,
    );
    await waitFor(() =>
      expect(screen.getByTestId('av--fallback')).toHaveAttribute('data-state', 'visible'),
    );
    fireEvent.load(screen.getByTestId('av--image'));
    await waitFor(() =>
      expect(screen.getByTestId('av--image')).toHaveAttribute('data-state', 'visible'),
    );
  });

  it('clamps the root to its container only for a user item', () => {
    const { rerender } = render(
      <Avatar data-testid='av'>
        <AvatarFallback />
      </Avatar>,
    );
    expect(screen.getByTestId('av')).toHaveClass('has-[>[data-slot=avatar-content]]:max-w-full');
    expect(screen.getByTestId('av')).not.toHaveClass('max-w-full');
    rerender(
      <Avatar data-testid='av'>
        <AvatarImage />
      </Avatar>,
    );
    expect(screen.getByTestId('av--image')).toHaveClass('bg-states-primary-hover');
  });

  describe('fallback content', () => {
    it.each([
      ['sm', 'A'],
      ['md', 'AM'],
      ['lg', 'AM'],
    ] as const)('shows %s initials as %s', (size, initials) => {
      render(
        <Avatar data-testid='av' size={size}>
          <AvatarFallback name='Artem Miskevich' />
        </Avatar>,
      );
      expect(screen.getByTestId('av--fallback').textContent).toBe(initials);
    });

    it('prefers children', () => {
      render(
        <Avatar data-testid='av'>
          <AvatarFallback name='Ada Lovelace'>?</AvatarFallback>
        </Avatar>,
      );
      expect(screen.getByTestId('av--fallback')).toHaveTextContent('?');
    });

    it('shows the default icon without a name', () => {
      render(
        <Avatar data-testid='av'>
          <AvatarFallback />
        </Avatar>,
      );
      expect(screen.getByTestId('av--fallback').querySelector('svg')).not.toBeNull();
    });

    it('shows the icon when the name yields no initials', () => {
      render(
        <Avatar data-testid='av'>
          <AvatarFallback name='   ' />
        </Avatar>,
      );
      const fallback = screen.getByTestId('av--fallback');
      expect(fallback.textContent).toBe('');
      expect(fallback.querySelector('svg')).not.toBeNull();
    });

    it('takes a custom icon', () => {
      const Custom: FC<SvgIconProps> = () => <svg data-testid='custom-icon' />;
      render(
        <Avatar data-testid='av'>
          <AvatarFallback icon={Custom} />
        </Avatar>,
      );
      expect(screen.getByTestId('av--fallback')).toContainElement(
        screen.getByTestId('custom-icon'),
      );
    });

    it('colours initials as text, branded in a Branded frame', () => {
      render(
        <Avatar data-testid='av'>
          <AvatarFallback name='Ada Lovelace' />
        </Avatar>,
      );
      const fallback = screen.getByTestId('av--fallback');
      expect(fallback).toHaveClass('text-text-primary', 'branded:text-text-brand');
      expect(fallback).not.toHaveClass('text-icon-primary');
    });

    it('colours the icon as an icon, branded in a Branded frame', () => {
      render(
        <Avatar data-testid='av'>
          <AvatarFallback />
        </Avatar>,
      );
      const fallback = screen.getByTestId('av--fallback');
      expect(fallback).toHaveClass(
        'text-icon-primary',
        'branded:text-icon-brand',
        'branded:bg-states-brand-hover',
        'branded:border-border-brand',
      );
      expect(fallback).not.toHaveClass('text-text-primary');
    });
  });

  it('asChild renders the consumer element and lets an incoming data-slot win', () => {
    render(
      <Avatar asChild data-testid='av' data-slot='nav-rail-item-avatar'>
        <button type='button' aria-label='Change avatar'>
          <AvatarImage />
          <AvatarFallback />
        </button>
      </Avatar>,
    );
    const root = screen.getByRole('button', { name: 'Change avatar' });
    expect(root).toHaveAttribute('data-testid', 'av');
    expect(root).toHaveAttribute('data-slot', 'nav-rail-item-avatar');
    expect(root).toHaveClass('group/avatar');
    expect(screen.getByTestId('av--image')).toBeInTheDocument();
  });

  it('forwards the ref, className and rest props to the root', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Avatar ref={ref} data-testid='av' className='-m-4' title='Ada'>
        <AvatarFallback />
      </Avatar>,
    );
    const root = screen.getByTestId('av');
    expect(ref.current).toBe(root);
    expect(root).toHaveClass('-m-4');
    expect(root).toHaveAttribute('title', 'Ada');
  });
});

describe('Avatar — status callback (R115, R122)', () => {
  it('reports error once at mount without a src, under StrictMode too', async () => {
    const onStatusChange = rs.fn();
    render(
      <StrictMode>
        <Avatar data-testid='av' onStatusChange={onStatusChange}>
          <AvatarImage />
          <AvatarFallback />
        </Avatar>
      </StrictMode>,
    );
    await act(() => Promise.resolve());
    expect(onStatusChange).toHaveBeenCalledOnce();
    expect(onStatusChange).toHaveBeenCalledWith(
      'error',
      expect.objectContaining({ reason: 'image-error' }),
    );
    // Known at bind: no event behind it.
    expect(onStatusChange.mock.lastCall?.[1].event).toBeUndefined();
  });

  it('shows the fallback with no callback when the image is removed', async () => {
    const onStatusChange = rs.fn();
    const { rerender } = renderAvatar({ src: '/me.png', onStatusChange });
    fireEvent.load(screen.getByTestId('av--image'));
    onStatusChange.mockClear();
    rerender(
      <Avatar data-testid='av' onStatusChange={onStatusChange}>
        <AvatarFallback />
      </Avatar>,
    );
    await act(() => Promise.resolve());
    expect(screen.getByTestId('av--fallback')).toHaveAttribute('data-state', 'visible');
    expect(screen.getByTestId('av--fallback')).not.toHaveAttribute('hidden');
    expect(onStatusChange).not.toHaveBeenCalled();
  });

  it('a handler annotated with the wider AvatarStatus fits', () => {
    const seen: AvatarStatus[] = [];
    const handleStatusChange = (status: AvatarStatus) => {
      seen.push(status);
    };
    renderAvatar({ src: '/me.png', onStatusChange: handleStatusChange });
    fireEvent.load(screen.getByTestId('av--image'));
    expect(seen.at(-1)).toBe('loaded');
  });

  // Review Focus 4: status is read-only state, so the details carry no veto.
  it('gives notification details with no cancel / canceled, so a handler cannot hide the photo', async () => {
    const seen: AvatarStatusChangeDetails[] = [];
    const handleStatusChange = (_status: AvatarStatus, details: AvatarStatusChangeDetails) => {
      seen.push(details);
      if ('cancel' in details && typeof details.cancel === 'function') details.cancel();
    };
    renderAvatar({ src: '/me.png', onStatusChange: handleStatusChange });
    const img = screen.getByTestId('av--image');
    fireEvent.load(img);
    await waitFor(() => expect(img).toHaveAttribute('data-state', 'visible'));
    expect(screen.getByTestId('av--fallback')).toHaveAttribute('data-state', 'hidden');
    const details = seen.at(-1);
    expect(details && 'cancel' in details).toBe(false);
    expect(details && 'canceled' in details).toBe(false);
  });
});

describe('Avatar — asChild merge order (D3, named)', () => {
  it("the Avatar's own data-slot and type win over the child's (Ark lets the child's win)", () => {
    // `type` is the child's now; an untyped one still reaches it at runtime.
    const untypedType: object = { type: 'button' };
    render(
      <Avatar asChild {...untypedType}>
        <button type='submit' data-slot='own' aria-label='Save'>
          <AvatarFallback />
        </button>
      </Avatar>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('data-slot', 'avatar');
    expect(button).toHaveAttribute('type', 'button');
  });

  it("without an Avatar type the child's type stays", () => {
    render(
      <Avatar asChild>
        <button type='submit' aria-label='Save'>
          <AvatarFallback />
        </button>
      </Avatar>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'submit');
  });
});

describe('AvatarContent', () => {
  const renderItem = (size?: 'sm' | 'md' | 'lg') =>
    render(
      <Avatar data-testid='av' size={size}>
        <AvatarImage />
        <AvatarFallback name='Artem Miskevich' />
        <AvatarContent>
          <AvatarName>Artem Miskevich</AvatarName>
          <AvatarDescription>admin@wallarm.com</AvatarDescription>
        </AvatarContent>
      </Avatar>,
    );

  it('puts the plate in column 1 and the text in column 2 of the root row', () => {
    renderItem('sm');
    expect(screen.getByTestId('av')).toHaveClass('inline-grid', 'items-center', 'gap-x-6');
    for (const part of ['image', 'fallback']) {
      expect(screen.getByTestId(`av--${part}`)).toHaveClass('col-start-1', 'row-start-1');
    }
    expect(screen.getByTestId('av--content')).toHaveClass(
      'col-start-2',
      'row-start-1',
      'flex-col',
      'min-w-0',
    );
  });

  it.each(['sm', 'md', 'lg'] as const)('styles name and description at %s', size => {
    renderItem(size);
    const name = screen.getByTestId('av--name');
    const description = screen.getByTestId('av--description');
    expect(name).toHaveTextContent('Artem Miskevich');
    expect(name).toHaveClass('text-sm', 'text-text-primary', 'font-normal', 'truncate');
    expect(description).toHaveTextContent('admin@wallarm.com');
    expect(description).toHaveClass('text-xs', 'text-text-secondary', 'truncate');
  });

  it('renders spans (valid inside a button root) with data-slots', () => {
    renderItem();
    expect(screen.getByTestId('av--content')).toHaveAttribute('data-slot', 'avatar-content');
    expect(screen.getByTestId('av--name')).toHaveAttribute('data-slot', 'avatar-name');
    expect(screen.getByTestId('av--description')).toHaveAttribute(
      'data-slot',
      'avatar-description',
    );
    for (const part of ['content', 'name', 'description']) {
      expect(screen.getByTestId(`av--${part}`).tagName).toBe('SPAN');
    }
  });

  it('forwards ref, className and rest props on each part', () => {
    const refs = {
      content: createRef<HTMLSpanElement>(),
      name: createRef<HTMLSpanElement>(),
      description: createRef<HTMLSpanElement>(),
    };
    render(
      <Avatar data-testid='av'>
        <AvatarFallback />
        <AvatarContent ref={refs.content} className='w-160' title='c'>
          <AvatarName ref={refs.name} className='font-medium' title='n'>
            Ada
          </AvatarName>
          <AvatarDescription ref={refs.description} title='d'>
            ada@example.com
          </AvatarDescription>
        </AvatarContent>
      </Avatar>,
    );
    expect(refs.content.current).toBe(screen.getByTestId('av--content'));
    expect(refs.name.current).toBe(screen.getByTestId('av--name'));
    expect(refs.description.current).toBe(screen.getByTestId('av--description'));
    expect(screen.getByTestId('av--content')).toHaveClass('w-160');
    expect(screen.getByTestId('av--name')).toHaveClass('font-medium');
    expect(screen.getByTestId('av--name')).not.toHaveClass('font-normal');
    expect(screen.getByTestId('av--description')).toHaveAttribute('title', 'd');
  });

  it.each(['name', 'description'] as const)(
    'shows the full %s in a tooltip only when it is truncated',
    async part => {
      const text = part === 'name' ? 'Artem Miskevich' : 'admin@wallarm.com';
      const { unmount } = renderItem();
      // jsdom has no layout, so a hover over untruncated text opens nothing.
      await userEvent.hover(screen.getByTestId(`av--${part}`));
      await act(() => new Promise(resolve => setTimeout(resolve, 600)));
      expect(screen.getAllByText(text)).toHaveLength(1);
      unmount();

      renderItem();
      const el = screen.getByTestId(`av--${part}`);
      Object.defineProperties(el, {
        scrollWidth: { configurable: true, value: 300 },
        clientWidth: { configurable: true, value: 100 },
      });
      await userEvent.hover(el);
      await waitFor(() => expect(screen.getAllByText(text)).toHaveLength(2), { timeout: 2000 });
    },
  );

  it('keeps the name inside an interactive root', () => {
    render(
      <Avatar asChild data-testid='av'>
        <button type='button'>
          <AvatarFallback name='Ada Lovelace' />
          <AvatarContent>
            <AvatarName>Ada Lovelace</AvatarName>
          </AvatarContent>
        </button>
      </Avatar>,
    );
    const button = screen.getByRole('button', { name: 'Ada Lovelace' });
    expect(button).toHaveAttribute('data-testid', 'av');
    expect(button).not.toHaveAttribute('role');
    // The user-item clamp keys on the root's direct AvatarContent child, so it still matches.
    expect(button).toHaveClass('has-[>[data-slot=avatar-content]]:max-w-full');
    expect(screen.getByTestId('av--content').parentElement).toBe(button);
  });
});

describe('AvatarOverlay', () => {
  it('renders the default edit icon, hidden from assistive tech', () => {
    render(
      <Avatar asChild data-testid='av'>
        <button type='button' aria-label='Change avatar'>
          <AvatarFallback />
          <AvatarOverlay />
        </button>
      </Avatar>,
    );
    const overlay = screen.getByTestId('av--overlay');
    expect(overlay).toHaveAttribute('data-slot', 'avatar-overlay');
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(overlay).not.toHaveAttribute('data-visible');
    expect(overlay.querySelector('svg')).not.toBeNull();
  });

  it('is forced visible with `visible`, with custom content', () => {
    render(
      <Avatar data-testid='av'>
        <AvatarOverlay visible>…</AvatarOverlay>
      </Avatar>,
    );
    const overlay = screen.getByTestId('av--overlay');
    expect(overlay).toHaveAttribute('data-visible');
    expect(overlay).toHaveTextContent('…');
  });

  it('a disabled root hides only the non-forced overlay (class contract)', () => {
    render(
      <Avatar data-testid='av'>
        <AvatarOverlay />
      </Avatar>,
    );
    expect(screen.getByTestId('av--overlay')).toHaveClass(
      'group-disabled/avatar:not-data-[visible]:opacity-0',
    );
  });

  it('swaps the fallback content, not its plate, while the overlay shows (class contract)', () => {
    render(
      <Avatar data-testid='av'>
        <AvatarFallback />
        <AvatarOverlay />
      </Avatar>,
    );
    expect(screen.getByTestId('av')).toHaveClass(
      'hover:not-disabled:[&:has(>[data-slot=avatar-overlay])>[data-slot=avatar-fallback]]:text-transparent',
      'hover:not-disabled:[&:has(>[data-slot=avatar-overlay])>[data-slot=avatar-fallback]>*]:opacity-0',
    );
  });

  it('paints the wash only over a visible photo (class contract)', () => {
    render(
      <Avatar data-testid='av'>
        <AvatarOverlay />
      </Avatar>,
    );
    expect(screen.getByTestId('av--overlay')).toHaveClass(
      'group-has-[>img[data-state=visible]]/avatar:bg-component-avatar-overlay',
    );
  });
});

describe('asChild + <button>', () => {
  it('puts the root data-slot, classes, test-id cascade and ref on the button', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Avatar asChild ref={ref} data-testid='av' aria-label='Change avatar'>
        <button type='button'>
          <AvatarImage />
          <AvatarFallback />
        </button>
      </Avatar>,
    );
    const root = screen.getByRole('button', { name: 'Change avatar' });
    expect(root).toHaveAttribute('data-testid', 'av');
    expect(root).toHaveAttribute('type', 'button');
    expect(root).toHaveAttribute('data-slot', 'avatar');
    expect(root).not.toHaveAttribute('role');
    expect(root).toHaveClass('group/avatar', 'rounded-12');
    expect(ref.current).toBe(root);
    expect(screen.getByTestId('av--image')).toHaveClass('size-32');
  });

  it('takes type and disabled from the child, and fires onClick', async () => {
    const onClick = rs.fn();
    render(
      <Avatar asChild aria-label='Change avatar' onClick={onClick}>
        <button type='submit'>
          <AvatarFallback />
        </button>
      </Avatar>,
    );
    const root = screen.getByRole('button', { name: 'Change avatar' });
    expect(root).toHaveAttribute('type', 'submit');
    await userEvent.click(root);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('a disabled child is disabled, and the overlay group classes key on it', () => {
    render(
      <Avatar asChild data-testid='av' aria-label='Change avatar'>
        <button type='button' disabled>
          <AvatarFallback />
          <AvatarOverlay />
        </button>
      </Avatar>,
    );
    expect(screen.getByRole('button', { name: 'Change avatar' })).toBeDisabled();
    expect(screen.getByTestId('av')).toHaveClass('group/avatar');
    expect(screen.getByTestId('av--overlay')).toHaveClass(
      'group-disabled/avatar:not-data-[visible]:opacity-0',
    );
  });

  // Untyped since step 9b, but FileUploadTrigger asChild still delivers them at runtime.
  const buttonAttributes: object = { disabled: true, name: 'photo', value: '1', form: 'f' };

  it('a span root drops untyped button attributes', () => {
    render(
      <Avatar data-testid='av' {...buttonAttributes}>
        <AvatarFallback />
      </Avatar>,
    );
    const root = screen.getByTestId('av');
    for (const attr of ['disabled', 'name', 'value', 'form', 'type']) {
      expect(root).not.toHaveAttribute(attr);
    }
  });

  it('asChild passes untyped button attributes to its child', () => {
    render(
      <Avatar asChild {...buttonAttributes}>
        <button type='button' aria-label='Save'>
          <AvatarFallback />
        </button>
      </Avatar>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('name', 'photo');
    expect(button).toHaveAttribute('value', '1');
    expect(button).toHaveAttribute('form', 'f');
    expect(button).toBeDisabled();
  });

  it('types: no `as`, and no button attributes on the root', () => {
    // `as` is gone (use asChild + <button type='button'>); button attributes belong on the child.
    const asGone: HasKey<AvatarProps, 'as'> = false;
    const disabledGone: HasKey<AvatarProps, 'disabled'> = false;
    const typeGone: HasKey<AvatarProps, 'type'> = false;
    expect([asGone, disabledGone, typeGone]).toEqual([false, false, false]);
  });
});

describe('Avatar id', () => {
  it('puts a consumer id on the root unchanged', () => {
    render(
      <Avatar id='me' data-testid='av'>
        <AvatarFallback />
      </Avatar>,
    );
    expect(screen.getByTestId('av')).toHaveAttribute('id', 'me');
  });

  it('puts a consumer id on a button root unchanged', () => {
    render(
      <Avatar asChild id='me' aria-label='Profile'>
        <button type='button'>
          <AvatarFallback />
        </button>
      </Avatar>,
    );
    expect(screen.getByRole('button', { name: 'Profile' })).toHaveAttribute('id', 'me');
  });

  it('puts an AvatarImage id on the img, and the status still works', async () => {
    const onStatusChange = rs.fn();
    render(
      <Avatar data-testid='av' onStatusChange={onStatusChange}>
        <AvatarImage id='x' src='/me.png' />
        <AvatarFallback />
      </Avatar>,
    );
    const img = screen.getByTestId('av--image');
    expect(img).toHaveAttribute('id', 'x');
    fireEvent.load(img);
    await waitFor(() => expect(img).toHaveAttribute('data-state', 'visible'));
    expect(onStatusChange).toHaveBeenLastCalledWith('loaded', expect.anything());
  });

  it('has no id of its own without one (no Zag avatar:… id)', () => {
    render(
      <Avatar data-testid='av'>
        <AvatarImage />
        <AvatarFallback />
      </Avatar>,
    );
    for (const id of ['av', 'av--image', 'av--fallback']) {
      expect(screen.getByTestId(id)).not.toHaveAttribute('id');
    }
  });

  // The DS case pins Zag's `tooltip:…:trigger` id on the button. The lab Tooltip trigger has no id
  // (the kernel links by aria-describedby alone), so this pins that the Avatar adds none and the link.
  it('keeps the tooltip trigger link on the button, so the tooltip describes it', async () => {
    render(
      <Tooltip openDelay={0}>
        <TooltipTrigger asChild>
          <Avatar asChild aria-label='Profile'>
            <button type='button'>
              <AvatarFallback />
            </button>
          </Avatar>
        </TooltipTrigger>
        <TooltipContent data-testid='tip'>Ada Lovelace</TooltipContent>
      </Tooltip>,
    );
    const button = screen.getByRole('button', { name: 'Profile' });
    expect(button).not.toHaveAttribute('id');
    await userEvent.tab();
    expect(button).toHaveFocus();
    const tip = await screen.findByTestId('tip');
    await waitFor(() => expect(button).toHaveAttribute('aria-describedby', tip.id));
  });
});

describe('Avatar — accessibility', () => {
  it('is decorative by default: empty alt, hidden fallback, no role', () => {
    render(
      <Avatar data-testid='av'>
        <AvatarImage src='/me.png' />
        <AvatarFallback name='Ada Lovelace' />
      </Avatar>,
    );
    expect(screen.getByTestId('av--image')).toHaveAttribute('alt', '');
    expect(screen.getByTestId('av--fallback')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('av')).not.toHaveAttribute('role');
  });

  it('becomes an image when labelled', () => {
    render(
      <Avatar aria-label='Ada Lovelace'>
        <AvatarFallback name='Ada Lovelace' />
      </Avatar>,
    );
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveAttribute(
      'data-slot',
      'avatar',
    );
  });

  it('does not become an image when it shows a name (user item)', () => {
    render(
      <Avatar data-testid='av' aria-label='Artem Miskevich'>
        <AvatarFallback name='Artem Miskevich' />
        <AvatarContent>
          <AvatarName>Artem Miskevich</AvatarName>
        </AvatarContent>
      </Avatar>,
    );
    expect(screen.getByTestId('av')).not.toHaveAttribute('role');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('does not force role=img on an asChild root', () => {
    render(
      <Avatar asChild aria-label='Change avatar'>
        <button type='button'>
          <AvatarFallback />
        </button>
      </Avatar>,
    );
    expect(screen.getByRole('button', { name: 'Change avatar' })).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('lets a consumer expose meaningful fallback text', () => {
    render(
      <Avatar data-testid='av'>
        <AvatarFallback aria-hidden={false}>Guest</AvatarFallback>
      </Avatar>,
    );
    expect(screen.getByTestId('av--fallback')).toHaveAttribute('aria-hidden', 'false');
  });

  it('in a user item the visible name is the text; the plate stays decorative', () => {
    render(
      <Avatar data-testid='av'>
        <AvatarImage src='/me.png' />
        <AvatarFallback name='Ada Lovelace' />
        <AvatarContent>
          <AvatarName>Ada Lovelace</AvatarName>
        </AvatarContent>
      </Avatar>,
    );
    expect(screen.getByTestId('av')).not.toHaveAttribute('role');
    expect(screen.getByTestId('av--fallback')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('av--name')).not.toHaveAttribute('aria-hidden');
    expect(screen.getByText('Ada Lovelace')).toBeVisible();
  });

  it('keeps a consumer alt', () => {
    render(
      <Avatar data-testid='av'>
        <AvatarImage src='/me.png' alt='Ada Lovelace' />
      </Avatar>,
    );
    expect(screen.getByTestId('av--image')).toHaveAttribute('alt', 'Ada Lovelace');
  });
});

describe('Avatar — test ids', () => {
  it('cascades {id}--image and {id}--fallback', () => {
    render(
      <Avatar data-testid='me'>
        <AvatarImage src='/me.png' />
        <AvatarFallback />
      </Avatar>,
    );
    expect(screen.getByTestId('me--image')).toHaveAttribute('data-slot', 'avatar-image');
    expect(screen.getByTestId('me--fallback')).toHaveAttribute('data-slot', 'avatar-fallback');
  });

  it('cascades {id}--overlay', () => {
    render(
      <Avatar data-testid='me'>
        <AvatarOverlay />
      </Avatar>,
    );
    expect(screen.getByTestId('me--overlay')).toHaveAttribute('data-slot', 'avatar-overlay');
  });

  it('cascades {id}--content, {id}--name and {id}--description', () => {
    render(
      <Avatar data-testid='me'>
        <AvatarFallback />
        <AvatarContent>
          <AvatarName>Ada</AvatarName>
          <AvatarDescription>ada@example.com</AvatarDescription>
        </AvatarContent>
      </Avatar>,
    );
    expect(screen.getByTestId('me--content')).toHaveAttribute('data-slot', 'avatar-content');
    expect(screen.getByTestId('me--name')).toHaveAttribute('data-slot', 'avatar-name');
    expect(screen.getByTestId('me--description')).toHaveAttribute(
      'data-slot',
      'avatar-description',
    );
  });

  it('keeps the DOM clean without a data-testid', () => {
    const { container } = render(
      <Avatar>
        <AvatarImage />
        <AvatarFallback />
        <AvatarContent>
          <AvatarName>Ada</AvatarName>
          <AvatarDescription>ada@example.com</AvatarDescription>
        </AvatarContent>
      </Avatar>,
    );
    expect(container.querySelector('[data-testid]')).toBeNull();
  });

  it('never inherits the parent cascade base as its own id', () => {
    const { container } = render(
      <TestIdProvider value='rail'>
        <Avatar>
          <AvatarFallback />
        </Avatar>
      </TestIdProvider>,
    );
    expect(container.querySelector('[data-testid="rail"]')).toBeNull();
  });
});

describe('Avatar — analytics (docs/metrics/contract.md)', () => {
  const PROPS = '{"surface":"profile"}';

  afterEach(() => {
    rs.restoreAllMocks();
  });

  it('lands data-analytics-* and onClick on the real button through both Slot layers', async () => {
    const spy = captureAnalyticsClicks();
    const onClick = rs.fn();
    render(
      <FileUpload data-testid='fu'>
        <FileUploadTrigger asChild data-analytics-id='AVATAR_CHANGE' data-analytics-props={PROPS}>
          <Avatar asChild aria-label='Change avatar' onClick={onClick}>
            <button type='button'>
              <AvatarImage />
              <AvatarFallback />
            </button>
          </Avatar>
        </FileUploadTrigger>
      </FileUpload>,
    );
    const button = screen.getByTestId('fu--trigger');
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('data-analytics-props')).toBe(PROPS);
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
    expect(spy).toHaveBeenCalledWith('AVATAR_CHANGE');
  });

  it('forwards analytics attributes on a plain Avatar root', () => {
    render(
      <Avatar data-testid='av' data-analytics-id='AVATAR_VIEW'>
        <AvatarFallback />
      </Avatar>,
    );
    expect(screen.getByTestId('av')).toHaveAttribute('data-analytics-id', 'AVATAR_VIEW');
  });

  it('forwards consumer attributes on the content, name and description nodes', () => {
    render(
      <Avatar data-testid='av'>
        <AvatarFallback />
        <AvatarContent data-analytics-id='USER_ITEM'>
          <AvatarName data-analytics-props={PROPS}>Ada</AvatarName>
          <AvatarDescription aria-label='Email'>ada@example.com</AvatarDescription>
        </AvatarContent>
      </Avatar>,
    );
    expect(screen.getByTestId('av--content')).toHaveAttribute('data-analytics-id', 'USER_ITEM');
    expect(screen.getByTestId('av--name').getAttribute('data-analytics-props')).toBe(PROPS);
    expect(screen.getByTestId('av--description')).toHaveAttribute('aria-label', 'Email');
  });
});

const ClickToUpload = ({ disabled = false, stored }: { disabled?: boolean; stored?: string }) => {
  const [file, setFile] = useState<File>();
  const preview = useFilePreviewUrl(file);
  const handleValueChange = (files: File[]) => setFile(files[0]);
  return (
    <FileUpload
      data-testid='fu'
      accept='image/png,image/jpeg,image/webp'
      maxFileSize={512 * 1024}
      onValueChange={handleValueChange}
    >
      <FileUploadTrigger asChild disabled={disabled}>
        <Avatar asChild aria-label='Change avatar'>
          <button type='button'>
            <AvatarImage src={preview ?? stored} />
            <AvatarFallback name='Ada Lovelace' />
            <AvatarOverlay />
          </button>
        </Avatar>
      </FileUploadTrigger>
      <FileUploadError />
    </FileUpload>
  );
};

describe('Avatar as a FileUpload trigger (lab FileUpload)', () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;

  beforeEach(() => {
    URL.createObjectURL = rs.fn(() => 'blob:preview');
    URL.revokeObjectURL = rs.fn();
  });
  afterEach(() => {
    rs.restoreAllMocks();
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  it('keeps both slot layers: trigger attributes on the real button, avatar parts cascaded', () => {
    render(<ClickToUpload />);
    const button = screen.getByRole('button', { name: 'Change avatar' });
    expect(button).toHaveAttribute('data-slot', 'file-upload-trigger');
    expect(button).toHaveAttribute('data-testid', 'fu--trigger');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('group/avatar', 'rounded-12');
    expect(byTestId('fu--trigger--image')).toHaveClass('size-32');
    expect(byTestId('fu--trigger--image')).toHaveAttribute('data-slot', 'avatar-image');
    expect(byTestId('fu--trigger--fallback')).toHaveTextContent('AL');
  });

  it('keeps the FileUpload trigger id on the button', () => {
    // The DS id is Zag's `file:…:trigger`; the lab's is the kernel's, the same as a plain trigger's.
    render(
      <>
        <ClickToUpload />
        <FileUpload data-testid='plain'>
          <FileUploadTrigger />
        </FileUpload>
      </>,
    );
    const id = screen.getByRole('button', { name: 'Change avatar' }).id;
    expect(id).toMatch(/-trigger$/);
    expect(byTestId('plain--trigger').id).toMatch(/-trigger$/);
  });

  // Not as the DS (whose consumer id lands): the lab FileUpload's kernel trigger refuses a consumer
  // `id` (the dev throw for ids other parts reference), whatever the child. Inherited from lab
  // FileUpload, not the Avatar; pinned here so the swap notices.
  it('a consumer id on FileUploadTrigger hits the lab FileUpload id guard (inherited difference)', () => {
    const error = rs.spyOn(console, 'error').mockImplementation(() => undefined);
    const tree = (
      <FileUpload>
        <FileUploadTrigger asChild id='avatar-trigger'>
          <Avatar asChild aria-label='Change avatar'>
            <button type='button'>
              <AvatarFallback />
            </button>
          </Avatar>
        </FileUploadTrigger>
      </FileUpload>
    );
    expect(() => render(tree)).toThrow(/a consumer `id`/);
    error.mockRestore();
  });

  // The nested Slot chain: FileUploadTrigger asChild → Avatar asChild → <button>.
  it('merges both Slot layers onto the button: id, describedby, disabled, ref, aria-busy', async () => {
    const avatarRef = createRef<HTMLElement>();
    const { container } = render(
      <FileUpload data-testid='fu' accept='image/png' disabled>
        <FileUploadTrigger asChild>
          <Avatar asChild ref={avatarRef} aria-label='Change avatar' aria-busy>
            <button type='button'>
              <AvatarFallback />
            </button>
          </Avatar>
        </FileUploadTrigger>
        <FileUploadError />
      </FileUpload>,
    );
    const button = screen.getByRole('button', { name: 'Change avatar' });
    expect(button).toBe(byTestId('fu--trigger'));
    expect(button).toHaveAttribute('data-slot', 'file-upload-trigger');
    expect(button).toHaveAttribute('type', 'button');
    expect(button.id).toMatch(/-trigger$/);
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
    expect(avatarRef.current).toBe(button);
    expect(container.querySelector('button')).toBe(button);
  });

  it('the merged ref focuses the button, and a rejection describes it', async () => {
    const avatarRef = createRef<HTMLElement>();
    const { container } = render(
      <FileUpload data-testid='fu' accept='image/png' maxFileSize={10}>
        <FileUploadTrigger asChild>
          <Avatar asChild ref={avatarRef} aria-label='Change avatar'>
            <button type='button'>
              <AvatarFallback />
            </button>
          </Avatar>
        </FileUploadTrigger>
        <FileUploadError />
      </FileUpload>,
    );
    act(() => avatarRef.current?.focus());
    expect(byTestId('fu--trigger')).toHaveFocus();
    pick(container, makeFile('huge.png', 600, 'image/png'));
    expect(await screen.findByTestId('fu--rejections')).toBeInTheDocument();
    expect(byTestId('fu--trigger')).toHaveAttribute(
      'aria-describedby',
      byTestId('fu--rejections').id,
    );
  });

  it('opens the picker on click', async () => {
    const click = rs.spyOn(HTMLInputElement.prototype, 'click');
    render(<ClickToUpload />);
    await userEvent.click(screen.getByRole('button', { name: 'Change avatar' }));
    await waitFor(() => expect(click).toHaveBeenCalled());
  });

  it('shows the picked file as the preview (stored → blob)', async () => {
    const { container } = render(<ClickToUpload stored='/stored.png' />);
    expect(byTestId('fu--trigger--image')).toHaveAttribute('src', '/stored.png');
    pick(container, makeFile('me.png', 3, 'image/png'));
    await waitFor(() =>
      expect(byTestId('fu--trigger--image')).toHaveAttribute('src', 'blob:preview'),
    );
    fireEvent.load(byTestId('fu--trigger--image'));
    await waitFor(() =>
      expect(byTestId('fu--trigger--image')).toHaveAttribute('data-state', 'visible'),
    );
  });

  it('rejects an oversized or wrong-type file and keeps the old photo', async () => {
    const { container } = render(<ClickToUpload stored='/stored.png' />);
    pick(container, makeFile('huge.png', 600 * 1024, 'image/png'));
    expect(await screen.findByTestId('fu--rejections')).toBeInTheDocument();
    expect(byTestId('fu--trigger--image')).toHaveAttribute('src', '/stored.png');
    expect(byTestId('fu--trigger')).toHaveAttribute(
      'aria-describedby',
      byTestId('fu--rejections').id,
    );
  });

  it('a disabled trigger reaches the button and does not open the picker', async () => {
    const click = rs.spyOn(HTMLInputElement.prototype, 'click');
    render(<ClickToUpload disabled />);
    const button = screen.getByRole('button', { name: 'Change avatar' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    await nextFrame();
    expect(click).not.toHaveBeenCalled();
  });
});

describe('AgentItem', () => {
  it('draws the glyph with no plate, before the name and description', () => {
    render(
      <AgentItem agent='radar' data-testid='a'>
        <AvatarContent>
          <AvatarName>Radar</AvatarName>
          <AvatarDescription>Anomaly Investigation Agent</AvatarDescription>
        </AvatarContent>
      </AgentItem>,
    );
    const root = screen.getByTestId('a');
    const glyph = screen.getByTestId('a--glyph');
    expect(root).toHaveAttribute('data-slot', 'agent-item');
    expect(root.firstElementChild).toBe(glyph);
    expect(glyph).toHaveAttribute('data-slot', 'agent-glyph');
    expect(glyph).toHaveAttribute('data-agent', 'radar');
    expect(glyph).toHaveAttribute('width', '20');
    expect(glyph).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByTestId('a--fallback')).toBeNull();
    expect(screen.queryByTestId('a--image')).toBeNull();
    expect(screen.getByTestId('a--name')).toHaveTextContent('Radar');
    expect(screen.getByTestId('a--description')).toHaveTextContent('Anomaly Investigation Agent');
    expect(root.className).toContain('justify-start');
  });

  it('takes a custom look, a size and a state', () => {
    render(<AgentItem look={defaultLook('tune')} size={16} state='working' data-testid='a' />);
    const glyph = screen.getByTestId('a--glyph');
    expect(glyph).toHaveAttribute('width', '16');
    expect(glyph).toHaveAttribute('data-state', 'working');
    expect(screen.getByTestId('a').className).toContain('[&_[data-slot=avatar-name]]:text-xs');
  });

  it("measures the gap from the body: the box beside it is pulled in by the shape's inset", () => {
    render(
      <>
        <AgentItem agent='trim' data-testid='narrow' />
        <AgentItem agent='lens' data-testid='wide' />
      </>,
    );
    const narrow = screen.getByTestId('narrow').style.getPropertyValue('--agent-inset');
    const wide = screen.getByTestId('wide').style.getPropertyValue('--agent-inset');
    expect(narrow).toBe(`${insetPx({ shape: 'capsule' }, 20)}px`);
    expect(Number.parseFloat(narrow)).toBeGreaterThan(Number.parseFloat(wide));
    expect(screen.getByTestId('narrow--glyph').getAttribute('class')).toContain(
      '-mx-(--agent-inset)',
    );
  });

  it('draws the 3D character from 40 px, live when asked', () => {
    render(<AgentItem agent='tune' size={40} live data-testid='a' />);
    const avatar = screen.getByTestId('a--avatar');
    expect(avatar).toHaveAttribute('data-slot', 'agent-avatar');
    expect(avatar).toHaveAttribute('data-seed', 'tune');
    expect(avatar.getAttribute('class')).toContain('-mx-(--agent-inset)');
    expect(screen.queryByTestId('a--glyph')).toBeNull();
  });

  it('forwards attributes and the ref to the root, and has no role of its own', () => {
    const ref = createRef<HTMLSpanElement>();
    render(<AgentItem agent='sift' ref={ref} data-analytics-id='x' id='i' data-testid='a' />);
    const root = screen.getByTestId('a');
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute('data-analytics-id', 'x');
    expect(root).toHaveAttribute('id', 'i');
    expect(root).not.toHaveAttribute('role');
  });

  it('keeps the DOM clean without a data-testid', () => {
    const { container } = render(
      <AgentItem agent='wally'>
        <AvatarContent>
          <AvatarName>Wally</AvatarName>
        </AvatarContent>
      </AgentItem>,
    );
    expect(container.querySelector('[data-testid]')).toBeNull();
  });
});

describe('character size in a slot that sizes svgs', () => {
  it('pins the glyph and the 3D character to their own size', () => {
    render(
      <span className='[&_svg]:icon-md'>
        <AgentGlyph agent='radar' size={20} data-testid='g' />
        <AgentAvatar agent='radar' size={48} seed='s' data-testid='c' />
      </span>,
    );
    for (const id of ['g', 'c']) {
      const svg = screen.getByTestId(id);
      expect(svg.getAttribute('class')).toContain('w-(--agent-w)!');
      expect(svg.getAttribute('class')).toContain('h-(--agent-h)!');
      expect(svg.style.getPropertyValue('--agent-w')).toBe(`${svg.getAttribute('width')}px`);
      expect(svg.style.getPropertyValue('--agent-h')).toBe(`${svg.getAttribute('height')}px`);
    }
  });
});

// The same fixtures on both kits: the lab parts or the DS ones.
interface Kit {
  Avatar: FC<{ size?: 'sm' | 'md' | 'lg' | 'xl'; 'data-testid'?: string; children?: ReactNode }>;
  AvatarImage: FC<{ src: string }>;
  AvatarFallback: FC<{ name?: string }>;
}
const LAB: Kit = LabIndex;
const DS: Kit = DsIndex;

const PHOTO = 'data:image/png;base64,iVBORw0KGgo=';

const sizes = (K: Kit) => (
  <div data-testid='avatar'>
    {(['sm', 'md', 'lg', 'xl'] as const).map(size => (
      <div key={size}>
        <K.Avatar size={size} data-testid={`avatar-${size}-photo`}>
          <K.AvatarImage src={PHOTO} />
          <K.AvatarFallback name='Ada Lovelace' />
        </K.Avatar>
        <K.Avatar size={size} data-testid={`avatar-${size}-initials`}>
          <K.AvatarFallback name='Ada Lovelace' />
        </K.Avatar>
        <K.Avatar size={size} data-testid={`avatar-${size}-icon`}>
          <K.AvatarFallback />
        </K.Avatar>
      </div>
    ))}
  </div>
);

const fallback = (K: Kit) => (
  <div data-testid='avatar'>
    <K.Avatar>
      <K.AvatarFallback name='Grace Hopper' />
    </K.Avatar>
    <K.Avatar>
      <K.AvatarFallback />
    </K.Avatar>
    <K.Avatar data-testid='avatar-broken-initials'>
      <K.AvatarImage src='data:,' />
      <K.AvatarFallback name='Alan Turing' />
    </K.Avatar>
    <K.Avatar data-testid='avatar-broken-icon'>
      <K.AvatarImage src='data:,' />
      <K.AvatarFallback />
    </K.Avatar>
  </div>
);

// The lab writes `Avatar asChild` + `<button type='button'>` where the DS writes `as='button'` (B2).
const clickToUploadLab = (
  <FileUpload data-testid='avatar-upload' accept='image/png'>
    <FileUploadTrigger asChild data-analytics-id='AVATAR_CHANGE'>
      <Avatar asChild aria-label='Change avatar'>
        <button type='button'>
          <AvatarImage src={PHOTO} />
          <AvatarFallback />
          <AvatarOverlay />
        </button>
      </Avatar>
    </FileUploadTrigger>
  </FileUpload>
);

const clickToUploadDs = (
  <DsFileUpload.FileUpload data-testid='avatar-upload' accept='image/png'>
    <DsFileUpload.FileUploadTrigger asChild data-analytics-id='AVATAR_CHANGE'>
      <DsIndex.Avatar as='button' aria-label='Change avatar'>
        <DsIndex.AvatarImage src={PHOTO} />
        <DsIndex.AvatarFallback />
        <DsIndex.AvatarOverlay />
      </DsIndex.Avatar>
    </DsFileUpload.FileUploadTrigger>
  </DsFileUpload.FileUpload>
);

// Settle every image the same way on both sides: photos load, broken sources fail. Zag starts its
// machine a microtask after mount, so flush that first.
const settle = async () => {
  await act(() => new Promise(resolve => setTimeout(resolve, 0)));
  for (const img of document.querySelectorAll('img')) {
    act(() => {
      if (img.getAttribute('src') === PHOTO) fireEvent.load(img);
      else fireEvent.error(img);
    });
  }
};

describe('Look parity with components/Avatar (hidden compared, R130)', () => {
  const opts = { extraAttrs: ['hidden'], prepare: settle };

  it('Sizes', async () => {
    expect(await lookParity(sizes(LAB), sizes(DS), opts)).toBe('');
  });

  it('Fallback (broken images settled)', async () => {
    expect(await lookParity(fallback(LAB), fallback(DS), opts)).toBe('');
  });

  it('ClickToUpload', async () => {
    expect(await lookParity(clickToUploadLab, clickToUploadDs, opts)).toBe('');
  });
});

describe('Public API parity with components/Avatar', () => {
  it('has a lab story for every DS story, plus the probe-only StatusCallback', () => {
    const { StatusCallback, ...stories } = LabStories;
    expect(StatusCallback).toBeDefined();
    expect(Object.keys(stories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports the DS value names', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('pins the step 9b props, callback and types (R132, R139)', () => {
    // Keys unchanged from DS (the root union's common keys minus the changed and removed ones).
    type Removed = 'as' | 'disabled' | 'type' | 'name' | 'value' | 'form';
    type Same = Exclude<keyof DsIndex.AvatarProps, 'onStatusChange' | 'size' | Removed>;
    type Pins = [
      Equals<Pick<AvatarProps, Same>, Pick<DsIndex.AvatarProps, Same>>,
      Equals<Exclude<keyof AvatarProps, keyof DsIndex.AvatarProps>, never>,
      Equals<AvatarProps['size'], AvatarSize | undefined>,
      Equals<AvatarSize, 'sm' | 'md' | 'lg' | 'xl'>,
      Equals<AvatarStatus, 'loading' | 'loaded' | 'error'>,
      Equals<AvatarStatusChangeReason, 'image-load' | 'image-error'>,
      Equals<
        AvatarStatusChangeDetails,
        { reason: AvatarStatusChangeReason; event?: Event; source: ChangeSource }
      >,
      Equals<
        Parameters<NonNullable<AvatarProps['onStatusChange']>>,
        ['loaded' | 'error', AvatarStatusChangeDetails]
      >,
      Equals<Extract<keyof AvatarProps, Removed>, never>,
      Equals<Omit<AvatarImageProps, 'id'>, DsIndex.AvatarImageProps>,
      Equals<AvatarImageProps['id'], string | undefined>,
      Equals<AvatarFallbackProps, DsIndex.AvatarFallbackProps>,
      Equals<AvatarNameProps, DsIndex.AvatarNameProps>,
      Equals<AvatarDescriptionProps, DsIndex.AvatarDescriptionProps>,
      Equals<AvatarContentProps, DsIndex.AvatarContentProps>,
      Equals<AvatarOverlayProps, DsIndex.AvatarOverlayProps>,
      Equals<AgentItemProps, DsIndex.AgentItemProps>,
      Equals<AgentItemSize, DsIndex.AgentItemSize>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });
});
