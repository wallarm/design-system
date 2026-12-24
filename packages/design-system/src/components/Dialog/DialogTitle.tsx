import type { FC } from 'react';

import { DrawerTitle, type DrawerTitleProps } from '../Drawer';

type DialogTitleProps = DrawerTitleProps;

// Keep the alias identity used by DrawerHeader to group titles and descriptions.
// Its displayName belongs to DrawerTitle; assigning here would mutate that component.
export const DialogTitle: FC<DialogTitleProps> = DrawerTitle;
