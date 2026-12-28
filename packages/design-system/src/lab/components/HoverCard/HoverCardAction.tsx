import type { FC } from 'react';

import {
  HoverCardAction as DsHoverCardAction,
  type HoverCardActionProps as DsHoverCardActionProps,
} from '../../../components/HoverCard/HoverCardAction';

/** DS HoverCardAction's props without DS Button's `as`; `asChild` stays (§8, R223). */
export type HoverCardActionProps = Omit<DsHoverCardActionProps, 'as'>;

/** DS HoverCardAction, typed without `as`. */
export const HoverCardAction: FC<HoverCardActionProps> = DsHoverCardAction;
