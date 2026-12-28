import type { ComponentProps } from 'react';

import type { TriggerDefinition } from '@wallarm-org/behaviors';
import {
  TriggerMenuContent,
  TriggerMenuRoot,
  TriggerMenuStatus,
  useTestId,
} from '@wallarm-org/behaviors/react';

import { cn } from '../../../recipes';
import { menuClasses } from './classes';

export interface FilterBuilderMenuProps extends ComponentProps<typeof TriggerMenuContent> {
  /** The characters that open the menu, and what each inserts (`triggerMenu`). */
  triggers: TriggerDefinition[];
}

/** The menu a trigger character opens in the editor; its props go to the panel. */
export function FilterBuilderMenu({ triggers, className, ...props }: FilterBuilderMenuProps) {
  const testId = useTestId('menu');
  return (
    <TriggerMenuRoot triggers={triggers} data-testid={testId}>
      <TriggerMenuStatus className='sr-only' />
      <TriggerMenuContent {...props} className={cn(menuClasses, className)} />
    </TriggerMenuRoot>
  );
}
