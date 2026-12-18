import type { ComponentProps, ReactElement } from 'react';
import { avatar } from '../../../primitives/avatar/avatarPrimitive';
import { createParts, type PartProps, usePart } from '../../createParts';
import { usePrimitive } from '../../usePrimitive';

const parts = createParts(avatar, { root: 'span', image: 'img', fallback: 'span' });

const RootPart = parts.Root;

/**
 * The props of `AvatarRoot`: its options and every `<span>` attribute.
 * @stable
 */
export type RootProps = ComponentProps<typeof RootPart> & {
  /** Replaces its `data-slot` (`avatar`), for an avatar a component names its own. */
  dataSlot?: string | undefined;
};

type SlottedProps = Omit<RootProps, 'dataSlot'> & { dataSlot: string };

// The root under another data-slot: `usePart` takes one, a generated part does not.
function SlottedRoot({ dataSlot, onStatusChange, ...props }: SlottedProps): ReactElement | null {
  const options = { onStatusChange };
  const handle = usePrimitive(avatar, options);
  return usePart(handle, 'root', {}, props as PartProps<'span'>, 'span', dataSlot, options);
}

/**
 * The avatar: a `<span>` holding the image and the fallback, in one plate. Name it with `role="img"`
 * and `aria-label`, or render a button with `asChild`; published from `./react` as `AvatarRoot`.
 * @stable
 */
export function Root({ dataSlot, ...props }: RootProps): ReactElement | null {
  return dataSlot === undefined ? (
    <RootPart {...props} />
  ) : (
    <SlottedRoot {...props} dataSlot={dataSlot} />
  );
}
Root.displayName = 'AvatarRoot';

/**
 * Unstyled Avatar image and fallback parts on the behaviors kernel; published from `./react` as
 * `Avatar<Part>`. Both stay mounted and toggle `hidden` / `data-state` with the image status.
 * @stable
 */
export const { Image, Fallback } = parts;
/**
 * `select(state, api)` of the enclosing Avatar Root (e.g. its `status`).
 * @experimental
 */
export const useAvatarState = parts.useRoot;
