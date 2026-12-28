import { createContext, useContext } from 'react';

import type { SliderMark } from '../../../components/Slider/types';

export interface SliderContextValue {
  /** Two or more values: drives the test ids and default labels. */
  isRange: boolean;
  /** How many thumbs the value asks for (the dev thumb-count guard). */
  thumbCount: number;
  /** The `error` prop, or the lab Field's `invalid`. */
  invalid: boolean;
  /** The `disabled` prop, else the Field's. */
  disabled: boolean;
  /** The `readOnly` prop, else the Field's. */
  readOnly: boolean;
  /** A single thumb's name: the Field label id while a `FieldLabel` is mounted. */
  fieldLabelId?: string;
  /** The Field description id while a `FieldDescription` is mounted. */
  ariaDescribedby?: string;
  /** The hidden inputs' form name and form id. */
  name?: string;
  form?: string;
  /** Marks published by `SliderMarks`, for the mark label as value text. */
  marks: SliderMark[];
  registerMarks: (marks: SliderMark[]) => void;
}

const SliderContext = createContext<SliderContextValue | null>(null);

export const SliderContextProvider = SliderContext.Provider;

export const useSliderContext = (): SliderContextValue => {
  const context = useContext(SliderContext);
  if (!context) throw new Error('Slider sub-components must be rendered inside <Slider>.');
  return context;
};
