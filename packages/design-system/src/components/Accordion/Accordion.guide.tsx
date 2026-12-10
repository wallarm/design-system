// Do / Don't instances for the docs site (Accordion.guide.md). Not stories and not published.
import { Text } from '../Text';
import { Accordion } from './Accordion';
import { AccordionContent } from './AccordionContent';
import { AccordionItem } from './AccordionItem';
import { AccordionTrigger } from './AccordionTrigger';

export const SpecificTitles = () => (
  <div className='w-280'>
    <Accordion>
      <AccordionItem value='headers'>
        <AccordionTrigger>Request headers</AccordionTrigger>
        <AccordionContent>
          <Text>Host, Accept and Authorization.</Text>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value='body'>
        <AccordionTrigger>Response body</AccordionTrigger>
        <AccordionContent>
          <Text>The JSON returned by the endpoint.</Text>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </div>
);

export const VagueTitles = () => (
  <div className='w-280'>
    <Accordion>
      <AccordionItem value='headers'>
        <AccordionTrigger>More</AccordionTrigger>
        <AccordionContent>
          <Text>Host, Accept and Authorization.</Text>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value='body'>
        <AccordionTrigger>Other</AccordionTrigger>
        <AccordionContent>
          <Text>The JSON returned by the endpoint.</Text>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </div>
);
