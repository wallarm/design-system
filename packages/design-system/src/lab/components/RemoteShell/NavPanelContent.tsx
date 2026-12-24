// components/RemoteShell/NavPanelContent.tsx with the lab HeaderActions; the rest is unchanged.
import type { FC } from 'react';

import { NavPanelBack, NavPanelDivider, NavPanelHeader } from '../../../components/NavPanel';
import type { NavStackEntry } from '../../../components/RemoteShell/model';
import { findDrillNode, useRemoteShellContext } from '../../../components/RemoteShell/model';
import { NavItemsList } from '../../../components/RemoteShell/NavItemsList';
import { Text } from '../../../components/Text';
import { HeaderActions } from './HeaderActions';

interface NavigationSnapshot {
  navStack: NavStackEntry[];
}

interface NavPanelContentProps {
  level: number;
  navigationSnapshot?: NavigationSnapshot;
}

export const NavPanelContent: FC<NavPanelContentProps> = ({
  level: rawLevel,
  navigationSnapshot,
}) => {
  const {
    config,
    navStack: currentNavStack,
    navigate,
    drillInto,
    goBack,
  } = useRemoteShellContext();

  const navStack = navigationSnapshot?.navStack ?? currentNavStack;

  const level = Math.min(rawLevel, navStack.length - 1);
  const entry = navStack[level];
  if (!entry) return null;
  const activeItemId = entry.activeItemId;
  const { headerActions } = config;

  if (level === 0) {
    return (
      <>
        {headerActions?.length ? (
          <div className='sticky top-0 z-10 flex shrink-0 items-center justify-between bg-bg-page-bg pt-2 pb-4 pl-4'>
            <Text size='sm' weight='medium'>
              {config.productLabel}
            </Text>
            <HeaderActions actions={headerActions} />
          </div>
        ) : (
          <NavPanelHeader>{config.productLabel}</NavPanelHeader>
        )}

        <NavItemsList
          items={config.items}
          activeItemId={activeItemId}
          onNavigate={navigate}
          onDrillClick={drillInto}
        />
      </>
    );
  }

  const parentEntry = navStack[level - 1];
  const drillNode = parentEntry && findDrillNode(parentEntry.items, parentEntry.activeItemId);
  const backLabel = drillNode?.label ?? 'Back';

  return (
    <>
      <div className='sticky top-0 z-10 flex flex-col gap-2 bg-bg-page-bg'>
        <NavPanelHeader>{entry.title}</NavPanelHeader>
        <NavPanelBack onClick={goBack}>{backLabel}</NavPanelBack>
        <NavPanelDivider />
      </div>

      <NavItemsList
        items={entry.items}
        activeItemId={activeItemId}
        onNavigate={navigate}
        onDrillClick={drillInto}
      />
    </>
  );
};

NavPanelContent.displayName = 'NavPanelContent';
