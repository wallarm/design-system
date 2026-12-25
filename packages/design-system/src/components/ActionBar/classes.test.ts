import { describe, it } from '@rstest/core';

import { expectClassNames } from '../../testUtils/expectClassNames';
import { actionBarSurfaceVariants } from './classes';

describe('ActionBar surface', () => {
  it('preserves the floating Selection surface and short sheet motion', () => {
    expectClassNames(
      actionBarSurfaceVariants({ placement: 'floating' }),
      'flex w-fit flex-nowrap items-center gap-16 rounded-16 bg-component-toast-bg shadow-lg py-8 pr-8 pl-12 motion-sheet [--motion-sheet-opacity:0] [--motion-sheet-y:8px] [--motion-sheet-enter:var(--transition-duration-overlay)] [--motion-sheet-exit:var(--transition-duration-popup-exit)] [transition-property:opacity,transform] [&_button]:shrink-0 [&_button]:whitespace-nowrap fixed bottom-32 left-1/2 z-[200] max-w-[calc(100vw-32px)] -translate-x-1/2',
    );
  });
});
