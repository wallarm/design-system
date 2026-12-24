import type { FC, HTMLAttributes, ReactNode, Ref } from 'react';

import { Collapse } from '../../utils/Collapse';
import {
  NAV_PANEL_BASE_PADDING,
  NavPanelDepthProvider,
  useNavPanelDepth,
  useNavPanelIndent,
} from './NavPanelContext';
import { useNavPanelGroupContext } from './NavPanelGroup';

export interface NavPanelGroupContentProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}

export const NavPanelGroupContent: FC<NavPanelGroupContentProps> = ({
  ref,
  className,
  children,
  ...props
}) => {
  const { expanded, contentId } = useNavPanelGroupContext();
  const parentDepth = useNavPanelDepth();
  const indent = useNavPanelIndent();
  const depth = parentDepth + 1;

  return (
    <Collapse
      {...props}
      ref={ref}
      open={expanded}
      inertWhenClosed
      id={contentId}
      role='group'
      data-slot='nav-panel-group-content'
      className={className}
    >
      <div className='relative mt-2 flex flex-col gap-2 overflow-hidden'>
        <div
          className='absolute top-0 bottom-0 w-px bg-border-primary-light'
          style={{ left: indent * parentDepth + (indent - NAV_PANEL_BASE_PADDING) }}
        />
        <NavPanelDepthProvider value={{ depth, indent }}>{children}</NavPanelDepthProvider>
      </div>
    </Collapse>
  );
};

NavPanelGroupContent.displayName = 'NavPanelGroupContent';
