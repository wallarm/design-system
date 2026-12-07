import { type ComponentProps, useId } from 'react';
import { MenuRoot } from '@wallarm-org/behaviors/react';

export type ContextMenuProps = ComponentProps<typeof MenuRoot>;

/**
 * The menu state; renders no element. Its first child is a `ContextMenuArea`, which takes the
 * `className`, `ref` and analytics attributes. Closing gives focus back to the area by default.
 */
export function ContextMenu(props: ContextMenuProps) {
  const areaId = useId();
  const area = () => document.getElementById(areaId);
  return <MenuRoot ids={{ 'context-trigger': () => areaId }} finalFocus={area} {...props} />;
}
ContextMenu.displayName = 'ContextMenu';
