// components/WallyAssistant/parts/WallyPermissionsMenu.tsx on the lab twins: the import lines change, and
// the item's onCheckedChange is value-first (chat-permissions-api #2).
import type { FC, ReactNode } from 'react';

import { withItemAttributes } from '../../../components/WallyAssistant/lib/withItemAttributes';
import type { ChatLabels } from '../../../components/WallyAssistant/model/labels';
import type { ChatToolPermission } from '../../../components/WallyAssistant/model/model';
import { useTestId } from '../../../utils/testId';
import {
  ChatPermissions,
  ChatPermissionsContent,
  ChatPermissionsItem,
  type ChatPermissionsProps,
  ChatPermissionsTrigger,
} from '../ChatPermissions';
import { Separator } from '../Separator';

/** `ChatPermissions` renders no DOM node of its own, so there is no root `ref` or attributes. */
export interface WallyPermissionsMenuProps extends Omit<ChatPermissionsProps, 'children'> {
  items: readonly ChatToolPermission[];
  labels: ChatLabels;
  onChange: (permission: ChatToolPermission, allowed: boolean) => void;
  /** Replaces only the default `ChatPermissionsTrigger` (e.g. one carrying your attributes). */
  trigger?: ReactNode;
}

const PermissionItem: FC<{
  index: number;
  item: ChatToolPermission;
  onChange: (permission: ChatToolPermission, allowed: boolean) => void;
}> = ({ index, item, onChange }) => (
  <ChatPermissionsItem
    {...withItemAttributes(item.attributes, {
      'data-testid': useTestId(`item-${index}`),
      disabled: undefined,
      name: item.id,
      title: item.title,
      description: item.description,
      checked: item.allowed,
    })}
    onCheckedChange={checked => onChange(item, checked)}
  />
);

/** The permissions menu: allowed rows first, a separator, then the rest. Rows carry `attributes`. */
export const WallyPermissionsMenu: FC<WallyPermissionsMenuProps> = ({
  items,
  labels,
  onChange,
  trigger,
  ...props
}) => {
  const row = (p: ChatToolPermission) => (
    <PermissionItem key={p.id} index={items.indexOf(p)} item={p} onChange={onChange} />
  );
  const allowed = items.filter(p => p.allowed);
  const others = items.filter(p => !p.allowed);
  return (
    <ChatPermissions {...props}>
      {trigger ?? <ChatPermissionsTrigger aria-label={labels.permissions} />}
      <ChatPermissionsContent label={labels.permissionsHeading}>
        {allowed.map(row)}
        {allowed.length > 0 && others.length > 0 && <Separator spacing={4} />}
        {others.map(row)}
      </ChatPermissionsContent>
    </ChatPermissions>
  );
};

WallyPermissionsMenu.displayName = 'WallyPermissionsMenu';
