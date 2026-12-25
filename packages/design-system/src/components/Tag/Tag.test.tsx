import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import { TestIdProvider } from '../../utils/testId';
import { AgentGlyph } from '../AgentGlyph';
import { Tag } from './Tag';
import { TagClose } from './TagClose';

describe('Attribute pass-through', () => {
  it('namespaces an inherited id instead of duplicating the parent root', () => {
    render(
      <TestIdProvider value='table'>
        <div data-testid='table'>
          <Tag>
            Attacks
            <TagClose />
          </Tag>
        </div>
      </TestIdProvider>,
    );

    expect(screen.getByTestId('table')).toContainElement(screen.getByTestId('table--tag'));
    expect(screen.getByTestId('table--tag--close')).toHaveAccessibleName('Remove tag');
  });

  it('forwards data-analytics-id to the Tag root <div>', () => {
    render(
      <Tag data-testid='tag' data-analytics-id='TAG_HOST'>
        host.example.com
      </Tag>,
    );

    const tag = screen.getByTestId('tag');
    expect(tag.tagName).toBe('DIV');
    expect(tag).toHaveAttribute('data-analytics-id', 'TAG_HOST');
  });

  it('forwards data-analytics-id and verbatim payload to TagClose <button>', () => {
    const payload = JSON.stringify({ feature: 'filters', tag: 'host' });

    render(
      <Tag>
        host.example.com
        <TagClose
          data-testid='close'
          data-analytics-id='TAG_REMOVE'
          data-analytics-props={payload}
        />
      </Tag>,
    );

    const close = screen.getByTestId('close');
    expect(close.tagName).toBe('BUTTON');
    expect(close).toHaveAttribute('data-analytics-id', 'TAG_REMOVE');
    expect(close).toHaveAttribute('data-analytics-props', payload);
  });

  it('TagClose is a real <button> with default aria-label', () => {
    render(
      <Tag>
        host
        <TagClose data-testid='close' />
      </Tag>,
    );

    const close = screen.getByTestId('close');
    expect(close.tagName).toBe('BUTTON');
    expect(close).toHaveAttribute('type', 'button');
    expect(close).toHaveAttribute('aria-label', 'Remove tag');
  });
});

describe('Handler composition', () => {
  it('consumer onClick on TagClose fires on click', async () => {
    const onClick = rs.fn();

    render(
      <Tag>
        host
        <TagClose data-testid='close' onClick={onClick} />
      </Tag>,
    );

    await userEvent.click(screen.getByTestId('close'));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('clicking TagClose does NOT fire Tag onClick (nested-interactive gating)', async () => {
    const tagOnClick = rs.fn();
    const closeOnClick = rs.fn();

    render(
      <Tag data-testid='tag' onClick={tagOnClick}>
        host
        <TagClose data-testid='close' onClick={closeOnClick} />
      </Tag>,
    );

    await userEvent.click(screen.getByTestId('close'));

    expect(closeOnClick).toHaveBeenCalledTimes(1);
    expect(tagOnClick).not.toHaveBeenCalled();
  });

  it('clicking the Tag body still fires Tag onClick', async () => {
    const tagOnClick = rs.fn();

    render(
      <Tag data-testid='tag' onClick={tagOnClick}>
        host
        <TagClose data-testid='close' />
      </Tag>,
    );

    await userEvent.click(screen.getByTestId('tag'));

    expect(tagOnClick).toHaveBeenCalledTimes(1);
  });

  it('clicks on TagClose bubble to document for SDK click capture', async () => {
    const onAnalyticsClick = captureAnalyticsClicks();

    render(
      <Tag>
        host
        <TagClose data-testid='close' data-analytics-id='TAG_REMOVE' />
      </Tag>,
    );

    await userEvent.click(screen.getByTestId('close'));

    expect(onAnalyticsClick).toHaveBeenCalledWith('TAG_REMOVE');
  });
});

describe('Agent tag', () => {
  it('keeps the glyph at its own size and unclipped', () => {
    render(
      <Tag size='large' data-testid='tag'>
        <AgentGlyph agent='radar' size={20} data-testid='glyph' />
        Radar
      </Tag>,
    );

    expect(screen.getByTestId('glyph')).toHaveAttribute('width', '20');
    expect(screen.getByTestId('tag')).toHaveClass('has-[[data-slot=agent-glyph]]:overflow-visible');
  });
});
