import type { ComponentProps, FC, ReactElement, Ref } from 'react';

import { Slot } from '@radix-ui/react-slot';

import { linkVariants } from '../../../components/Link/classes';
import { VStack } from '../../../components/Stack';
import { cn } from '../../../utils/cn';
import { Popover, PopoverContent, PopoverTrigger } from '../Popover';
import { checkHasCountry } from './checkHasCountry';

export interface IpListVerticalProps extends ComponentProps<'div'> {
  ref?: Ref<HTMLDivElement>;
  asChild?: boolean;
  testId?: string;
  items: ReactElement[];
}

export const IpListVertical: FC<IpListVerticalProps> = ({
  ref,
  asChild = false,
  testId,
  items,
  className,
  ...props
}) => {
  const [first, ...rest] = items;
  const Comp = asChild ? Slot : 'div';
  const hasCountry = checkHasCountry(first);
  // A `<button>` with the DS Link classes, not the Link: the trigger's merged `type="button"` would
  // replace Link's look variant `type`, and the DS's href-less `<a>` has no tab stop. It takes the
  // trigger's `popover-trigger` slot, as Ark's part.
  const link = (
    <button
      type='button'
      className={cn(
        linkVariants({ type: 'muted', size: 'sm', weight: 'regular', disabled: false }),
        hasCountry && 'ml-26',
      )}
    >
      +{rest.length} address{rest.length > 1 ? 'es' : ''}
    </button>
  );

  return (
    <Comp
      {...props}
      ref={ref}
      data-slot='ip-list'
      data-type='vertical'
      data-testid={testId}
      className={cn('flex max-w-full min-w-0 flex-col', className)}
    >
      {first}

      {rest.length > 0 && (
        <Popover>
          <PopoverTrigger asChild>{link}</PopoverTrigger>

          <PopoverContent minHeight='auto' maxHeight='320px' minWidth='auto'>
            <VStack gap={8}>{rest}</VStack>
          </PopoverContent>
        </Popover>
      )}
    </Comp>
  );
};

IpListVertical.displayName = 'IpListVertical';
