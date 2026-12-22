import { createElement } from 'react';

import { describe, expect, it } from '@rstest/core';

import { levelId, paddingX, parentAxis, textOf } from './Breadcrumbs.helpers';
import { BreadcrumbsItem } from './BreadcrumbsItem';

describe('textOf', () => {
  it('reads strings, numbers, arrays and nested elements, and skips the rest', () => {
    expect(textOf('Home')).toBe('Home');
    expect(textOf(42)).toBe('42');
    expect(textOf(['a', null, false, 'b'])).toBe('ab');
    expect(textOf(createElement('span', null, 'Cat ', createElement('b', null, 'egory')))).toBe(
      'Cat egory',
    );
    expect(textOf(undefined)).toBe('');
  });
});

describe('levelId', () => {
  const item = (key: string, props: Record<string, unknown>, text: string) =>
    createElement(BreadcrumbsItem, { key, ...props }, text);

  it('tells apart two levels in the same place by their text', () => {
    expect(levelId(item('.1', {}, 'Very long'))).not.toBe(levelId(item('.1', {}, 'Cat')));
  });

  it('tells apart two levels by their link or their name', () => {
    expect(levelId(item('.1', { href: '/a' }, 'X'))).not.toBe(
      levelId(item('.1', { href: '/b' }, 'X')),
    );
    expect(levelId(item('.1', { 'aria-label': 'A' }, ''))).not.toBe(
      levelId(item('.1', { 'aria-label': 'B' }, '')),
    );
  });

  it('gives the same level the same id', () => {
    expect(levelId(item('a', { href: '/a' }, 'A'))).toBe(levelId(item('a', { href: '/a' }, 'A')));
  });

  it('has no id for what is not an element', () => {
    expect(levelId('text')).toBe('');
  });
});

describe('parentAxis', () => {
  const inParent = (style: Partial<CSSStyleDeclaration> | null) => {
    const child = document.createElement('nav');
    if (!style) return child;
    const parent = document.createElement('div');
    Object.assign(parent.style, style);
    parent.append(child);
    document.body.append(parent);
    return child;
  };

  it('reads a flex row, a flex column and anything else', () => {
    expect(parentAxis(inParent({ display: 'flex' }))).toBe('row');
    expect(parentAxis(inParent({ display: 'inline-flex', flexDirection: 'row-reverse' }))).toBe(
      'row',
    );
    expect(parentAxis(inParent({ display: 'flex', flexDirection: 'column' }))).toBe('column');
    expect(parentAxis(inParent({ display: 'block' }))).toBe('other');
    expect(parentAxis(inParent({ display: 'grid' }))).toBe('other');
    expect(parentAxis(inParent(null))).toBe('other');
  });
});

describe('paddingX', () => {
  it('adds the left and right padding, and is 0 without any', () => {
    const element = document.createElement('nav');
    document.body.append(element);
    expect(paddingX(element)).toBe(0);
    element.style.paddingLeft = '16px';
    element.style.paddingRight = '8px';
    expect(paddingX(element)).toBe(24);
  });
});
