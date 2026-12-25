// components/RemoteShell/RemoteShellPanel.tsx with the lab NavPanelContent; the rest is unchanged.
import type { FC, HTMLAttributes, Ref } from 'react';

import { NavPanel, NavPanelHeader, NavPanelSkeleton } from '../../../components/NavPanel';
import {
  RemoteShellContextProvider,
  useRemoteShellContext,
} from '../../../components/RemoteShell/model';
import { useDrillTransition } from '../../../components/RemoteShell/model/useDrillTransition';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import { NavPanelContent } from './NavPanelContent';

export interface RemoteShellPanelProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  resizable?: boolean;
  isLoading?: boolean;
  loaderCount?: number;
}

export const RemoteShellPanel: FC<RemoteShellPanelProps> = ({
  ref,
  className,
  resizable,
  isLoading,
  loaderCount = 6,
  ...props
}) => {
  const testId = useTestId('panel');
  const context = useRemoteShellContext();
  const { config, drillLevel, navStack } = context;
  const { transition, clearTransition } = useDrillTransition(
    drillLevel,
    navStack,
    config.productPath,
  );

  const isForward = transition?.direction === 'forward';

  return (
    <div
      {...props}
      ref={ref}
      data-slot='remote-shell-panel'
      data-testid={testId}
      className={cn('min-h-0 [grid-area:panel]', className)}
    >
      <RemoteShellContextProvider
        value={{
          ...context,
          drillInto: drill => {
            if (!transition) context.drillInto(drill);
          },
          goBack: () => {
            if (!transition) context.goBack();
          },
        }}
      >
        <NavPanel resizable={resizable}>
          {isLoading ? (
            <>
              <NavPanelHeader>{config.productLabel}</NavPanelHeader>
              <NavPanelSkeleton count={loaderCount} />
            </>
          ) : (
            <div className='flex-1 overflow-x-clip'>
              <div
                data-testid={testId && `${testId}--track`}
                className={cn(
                  'flex motion-reduce:animate-none',
                  transition &&
                    (isForward
                      ? '[animation:ds-nav-drill-forward_var(--transition-duration-panel)_var(--ease-panel)_both]'
                      : '[animation:ds-nav-drill-backward_var(--transition-duration-panel)_var(--ease-panel)_both]'),
                )}
                onAnimationEnd={event => {
                  if (event.target === event.currentTarget) clearTransition();
                }}
              >
                <div
                  data-testid={testId && `${testId}--current`}
                  className={cn(
                    'flex w-full shrink-0 flex-col gap-2 motion-reduce:animate-none',
                    transition &&
                      '[animation:ds-nav-blur-in_var(--transition-duration-panel)_var(--ease-panel)_both]',
                    transition && isForward && 'order-last',
                  )}
                >
                  <NavPanelContent level={drillLevel} />
                </div>
                {transition && (
                  <div
                    aria-hidden
                    inert
                    data-testid={testId && `${testId}--outgoing`}
                    className='flex w-full shrink-0 [animation:ds-nav-blur-out_var(--transition-duration-panel)_var(--ease-panel)_both] flex-col gap-2 motion-reduce:animate-none'
                  >
                    <NavPanelContent
                      level={transition.fromLevel}
                      navigationSnapshot={{ navStack: transition.fromNavStack }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </NavPanel>
      </RemoteShellContextProvider>
    </div>
  );
};

RemoteShellPanel.displayName = 'RemoteShellPanel';
