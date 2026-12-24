import type { FC, InputHTMLAttributes, Ref } from 'react';

import { inputVariants } from '../../../components/Input/classes';
import { InputGroup } from '../../../components/InputGroup/InputGroup';
import { InputGroupAddon } from '../../../components/InputGroup/InputGroupAddon';
import { Search } from '../../../icons';
import { cn } from '../../../utils/cn';

export interface DropdownMenuInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'size'
> {
  ref?: Ref<HTMLInputElement>;
}

/**
 * The search field pinned above the items: a plain `<input>` drawn with the DS `Input` recipe (the
 * DS `Input` reads Ark's Field). It takes focus when the menu opens; letters, Space and the caret
 * keys stay with it, ArrowUp/Down move the highlight, Enter selects.
 */
export const DropdownMenuInput: FC<DropdownMenuInputProps> = ({
  className,
  disabled = false,
  ref,
  ...props
}) => (
  <div className='mb-4'>
    <InputGroup>
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <input
        type='text'
        {...props}
        className={cn(inputVariants({ error: false, size: 'default' }), className)}
        disabled={disabled}
        aria-invalid={false}
        aria-disabled={disabled}
        ref={ref}
        data-slot='input'
      />
    </InputGroup>
  </div>
);

DropdownMenuInput.displayName = 'DropdownMenuInput';
