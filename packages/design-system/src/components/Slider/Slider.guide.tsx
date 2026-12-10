// Do / Don't instances for the docs site (Slider.guide.md). Not stories and not published.
import { Slider } from './Slider';
import { SliderControl } from './SliderControl';
import { SliderThumb } from './SliderThumb';
import { SliderValue } from './SliderValue';

export const WithReadout = () => (
  <div className='w-280'>
    <Slider defaultValue={[40]}>
      <SliderControl>
        <SliderThumb aria-label='Risk threshold' />
      </SliderControl>
      <SliderValue />
    </Slider>
  </div>
);

export const WithoutReadout = () => (
  <div className='w-280'>
    <Slider defaultValue={[40]}>
      <SliderControl>
        <SliderThumb aria-label='Risk threshold' />
      </SliderControl>
    </Slider>
  </div>
);
