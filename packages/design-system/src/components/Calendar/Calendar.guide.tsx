// Do / Don't instances for the docs site (Calendar.guide.md). Not stories and not published.
import { Calendar as CalendarIcon } from '../../icons/Calendar';
import { Button } from '../Button';
import { Calendar } from './Calendar';
import { CalendarBody } from './CalendarBody';
import { CalendarContent } from './CalendarContent';
import { CalendarGrids } from './CalendarGrids';
import { CalendarTrigger } from './CalendarTrigger';

export const QuietTrigger = () => (
  <Calendar type='single'>
    <CalendarTrigger>
      <Button variant='outline' color='neutral'>
        <CalendarIcon size='sm' />
        Select date
      </Button>
    </CalendarTrigger>
    <CalendarContent>
      <CalendarBody>
        <CalendarGrids />
      </CalendarBody>
    </CalendarContent>
  </Calendar>
);

export const LoudTrigger = () => (
  <Calendar type='single'>
    <CalendarTrigger>
      <Button variant='primary' color='brand'>
        <CalendarIcon size='sm' />
        Select date
      </Button>
    </CalendarTrigger>
    <CalendarContent>
      <CalendarBody>
        <CalendarGrids />
      </CalendarBody>
    </CalendarContent>
  </Calendar>
);
