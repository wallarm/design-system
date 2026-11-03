import { isValidElement, type ReactNode } from 'react';

import type { BreadcrumbsItemProps } from './BreadcrumbsItem';

/** The text a node renders, without the markup: what tells two levels apart when nothing else does. */
export const textOf = (node: ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
};

/**
 * Who a level is, across renders and routes: its key, its link, its name and its text. A level
 * with no key of its own gets one by position, so the rest keeps two levels in the same place on
 * two pages apart.
 */
export const levelId = (child: ReactNode) => {
  if (!isValidElement<BreadcrumbsItemProps>(child)) return '';
  const { href, children } = child.props;
  return [child.key, href ?? '', child.props['aria-label'] ?? '', textOf(children)].join('|');
};

/** How the parent lays the trail out: in a flex row, a flex column, or anything else. */
export type ParentAxis = 'row' | 'column' | 'other';

export const parentAxis = (element: HTMLElement): ParentAxis => {
  const parent = element.parentElement;
  if (!parent) return 'other';
  const { display, flexDirection } = getComputedStyle(parent);
  if (!display.endsWith('flex')) return 'other';
  return flexDirection.startsWith('column') ? 'column' : 'row';
};

/** The horizontal padding of an element: room that is not the trail's to take. */
export const paddingX = (element: HTMLElement) => {
  const { paddingLeft, paddingRight } = getComputedStyle(element);
  return (Number.parseFloat(paddingLeft) || 0) + (Number.parseFloat(paddingRight) || 0);
};
