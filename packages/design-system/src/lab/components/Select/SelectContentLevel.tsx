import type { FC, FormHTMLAttributes, SubmitEvent, Ref } from 'react';

import {
  SelectContentLevel as ContentLevelPart,
  useSelectLevels,
  useSelectState,
} from '@wallarm-org/behaviors/react';

import { filterCascadePanelClassNames } from '../../../components/FilterCascade/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { FieldControlScope } from '../Field/FieldContext';

export type SelectContentLevelProps = Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> &
  TestableProps & {
    ref?: Ref<HTMLFormElement>;
    /**
     * The custom value the submitted fields commit (R78): a string or an object, as the lab value
     * holds it (`SelectValue`). Module-level in stories.
     */
    toValue: (data: FormData) => string | object;
  };

/**
 * The open content level (R76-R79), for `SelectLevels` `renderContent`: a `role="dialog"` form in
 * a level panel. Its submit (Enter in a field or a submit button) commits `toValue(formData)` as
 * the Select's custom value, or writes the draft while a `SelectApply` is mounted. Its fields are
 * fenced from an enclosing lab Field (R64): the Field's control is the Select.
 */
export const SelectContentLevel: FC<SelectContentLevelProps> = ({
  toValue,
  className,
  children,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('content-level', testIdProp);
  const parent = useSelectLevels().levels.find(level => level.kind === 'content')?.parent;
  const api = useSelectState((_state, select) => select);
  if (!parent) return null;

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    api?.commitContent(parent, toValue(new FormData(event.currentTarget)), event.nativeEvent);
  };

  return (
    <ContentLevelPart parent={parent} asChild>
      <form
        {...props}
        onSubmit={handleSubmit}
        data-slot='select-content-level'
        data-testid={testId}
        className={cn(filterCascadePanelClassNames, 'gap-8 p-8', className)}
      >
        <FieldControlScope value={null}>{children}</FieldControlScope>
      </form>
    </ContentLevelPart>
  );
};

SelectContentLevel.displayName = 'SelectContentLevel';
