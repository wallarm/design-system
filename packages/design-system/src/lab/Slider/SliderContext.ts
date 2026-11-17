import { createContext, useContext } from 'react';
import type { SliderMark } from '../../components/Slider/types';

export interface SliderContextValue {
  /** Two or more values: drives the test ids and default labels. */
  isRange: boolean;
  /** How many thumbs the value asks for (the dev thumb-count guard). */
  thumbCount: number;
  /** Own `error` or the Field's `invalid`. */
  invalid: boolean;
  /** Own `disabled`, else the Field's. */
  disabled: boolean;
  /** Own `readOnly`, else the Field's. */
  readOnly: boolean;
  /** The Field's description / error ids for the thumb. */
  ariaDescribedby?: string;
  /** The Field label id: names a single thumb that has no label of its own. */
  fieldLabelId?: string;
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
