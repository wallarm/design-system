import { describe, expect, it } from '@rstest/core';

import type { ChatItemAttributes, ChatSuggestionItem } from '../model/model';
import { withItemAttributes } from './withItemAttributes';

describe('withItemAttributes', () => {
  it('forwards data-*, aria-*, id verbatim', () => {
    const attributes: ChatItemAttributes = {
      'data-analytics-id': 'X',
      'data-analytics-props': '{"q":"a \\"b\\" ü"}',
      'aria-describedby': 'h',
      id: 'i',
    };
    expect(withItemAttributes(attributes, {})).toEqual(attributes);
  });

  it('ds props win', () => {
    const merged = withItemAttributes(
      { 'data-testid': 'evil', title: 't' },
      { 'data-testid': 'ds' },
    );
    expect(merged['data-testid']).toBe('ds');
    expect(merged.title).toBe('t');
  });

  it('className merges', () => {
    expect(withItemAttributes({ className: 'a' }, { className: 'b' }).className).toBe('a b');
  });

  it('undefined attributes returns own props unchanged', () => {
    expect(withItemAttributes(undefined, { disabled: true })).toEqual({ disabled: true });
  });

  it('attributes carry no handlers (type level)', () => {
    const item: ChatSuggestionItem = {
      id: 's',
      label: 'l',
      // @ts-expect-error handlers are not plain data
      attributes: { onClick: () => undefined },
    };
    expect(item.id).toBe('s');
  });
});
