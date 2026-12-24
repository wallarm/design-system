import type { FC, ReactNode } from 'react';

import type { ChangeDetails } from '@wallarm-org/behaviors';

import {
  chatPermissionsItemDescriptionVariants,
  chatPermissionsItemVariants,
} from '../../../components/ChatPermissions/classes';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import {
  Switch,
  type SwitchCheckedChangeReason,
  SwitchIndicator,
  SwitchLabel,
  type SwitchProps,
} from '../Switch';

/** The Switch details plus the row's `name`, so one handler can serve the whole list. */
export type ChatPermissionsItemCheckedChangeDetails = ChangeDetails<SwitchCheckedChangeReason> & {
  name: string;
};

export interface ChatPermissionsItemProps extends Omit<
  SwitchProps,
  'children' | 'title' | 'name' | 'onCheckedChange'
> {
  /** Machine name of the tool, e.g. `propose_add_to_denylist`; echoed back in `onCheckedChange`. */
  name: string;
  /** Visible tool name. */
  title: ReactNode;
  description?: ReactNode;
  /** A tick inside the track while on, a cross while off (DS `Switch` `a11yMode`; the indicator's `variant='icons'`). */
  a11yMode?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onCheckedChange?: (checked: boolean, details: ChatPermissionsItemCheckedChangeDetails) => void;
}

/** A tool row: the lab Switch (`ref` and consumer props on its `<input>`, layout on the `<label>`). */
export const ChatPermissionsItem: FC<ChatPermissionsItemProps> = ({
  name,
  title,
  description,
  a11yMode,
  onCheckedChange,
  className,
  'data-testid': testIdProp,
  ...rest
}) => {
  const testId = useTestId('item', testIdProp);

  return (
    <Switch
      {...rest}
      name={name}
      // The kernel's details object, not a copy: `cancel()` closes over it.
      onCheckedChange={
        onCheckedChange &&
        ((checked, details) => onCheckedChange(checked, Object.assign(details, { name })))
      }
      data-testid={testId}
      className={cn(chatPermissionsItemVariants(), className)}
    >
      <span className='flex min-w-0 flex-1 flex-col'>
        <SwitchLabel>{title}</SwitchLabel>
        {description != null && (
          <span className={chatPermissionsItemDescriptionVariants()}>{description}</span>
        )}
      </span>
      <SwitchIndicator variant={a11yMode ? 'icons' : 'default'} />
    </Switch>
  );
};

ChatPermissionsItem.displayName = 'ChatPermissionsItem';
