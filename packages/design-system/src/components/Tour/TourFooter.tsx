import type { FC } from 'react';

import { Tour as ArkUiTour, useTourContext } from '@ark-ui/react';

import { useTestId } from '../../utils/testId';
import { Button } from '../Button';
import { HStack } from '../Stack';
import { tourFooterVariants, tourProgressVariants } from './classes';
import { prepareActions } from './lib';

export interface TourFooterProps {
  showProgress?: boolean;
}

export const TourFooter: FC<TourFooterProps> = () => {
  const { step, firstStep, lastStep, totalSteps } = useTourContext();
  const testId = useTestId('footer');

  const type = step?.type === 'dialog' ? 'dialog' : 'tooltip';
  const hideActions = !!step?.effect;
  const showProgressText = totalSteps > 1;

  return (
    <ArkUiTour.Control
      data-testid={testId}
      className={tourFooterVariants({
        type,
        alignment: showProgressText ? 'between' : 'end',
      })}
    >
      {showProgressText && <ArkUiTour.ProgressText className={tourProgressVariants({ type })} />}

      {!hideActions && (
        <ArkUiTour.Actions>
          {actions => {
            const preparedActions = prepareActions({ actions, totalSteps, firstStep, lastStep });

            return (
              <HStack align='center' gap={8}>
                {preparedActions.map((action, index) => {
                  const isLast = index === preparedActions.length - 1;
                  // `label` and `action` configure Ark's ActionTrigger; the
                  // rest are native button HTML attrs (data-*, aria-*, id,
                  // onClick, …) that must reach the final <button>.
                  const { label, action: actionType, ...buttonProps } = action;

                  return (
                    <ArkUiTour.ActionTrigger
                      key={label}
                      action={{ label, action: actionType }}
                      asChild
                    >
                      <Button
                        {...buttonProps}
                        variant={isLast ? 'primary' : 'ghost'}
                        color={isLast ? 'brand' : type === 'tooltip' ? 'neutral-alt' : 'neutral'}
                        size={type === 'dialog' ? 'large' : 'small'}
                      >
                        {label}
                      </Button>
                    </ArkUiTour.ActionTrigger>
                  );
                })}
              </HStack>
            );
          }}
        </ArkUiTour.Actions>
      )}
    </ArkUiTour.Control>
  );
};

TourFooter.displayName = 'TourFooter';
