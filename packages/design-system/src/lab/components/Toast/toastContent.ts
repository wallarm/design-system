import { isNode } from '../../lib/isNode';
import type { ToastContent } from './toasterApi';
import type { ToastType, ToastVariant } from './types';

const TYPES = {
  success: 0,
  error: 0,
  warning: 0,
  info: 0,
  loading: 0,
  default: 0,
} satisfies Record<ToastType, 0>;

const isType = (value: unknown): value is ToastType =>
  typeof value === 'string' && Object.hasOwn(TYPES, value);
const isVariant = (value: unknown): value is ToastVariant =>
  value === 'simple' || value === 'extended';

/**
 * A toast's `content` as the lab reads it. The realm store is shared by every copy, so it holds
 * `unknown`: keys of the wrong type are left out, as if absent.
 */
export function toastContent(value: unknown): ToastContent {
  if (typeof value !== 'object' || value === null) return {};
  const content: ToastContent = {};
  if ('title' in value && typeof value.title === 'string') content.title = value.title;
  if ('description' in value && typeof value.description === 'string') {
    content.description = value.description;
  }
  if ('type' in value && isType(value.type)) content.type = value.type;
  if ('variant' in value && isVariant(value.variant)) content.variant = value.variant;
  if ('icon' in value && isNode(value.icon)) content.icon = value.icon;
  if ('actions' in value && isNode(value.actions)) content.actions = value.actions;
  if ('closable' in value && typeof value.closable === 'boolean') content.closable = value.closable;
  if ('duration' in value && typeof value.duration === 'number') content.duration = value.duration;
  return content;
}
