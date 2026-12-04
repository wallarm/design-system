// Stories `agentView.test.tsx` lets fail, by file and export, with why. Shrink-only: one whose
// story passes fails the test.

const sameTitles =
  'every section has the same title, as in the DS story; the refusal lists the values to use';

export const AGENT_VIEW_EXEMPTIONS: Record<string, string> = {
  'Accordion/Accordion Primary': sameTitles,
  'Accordion/Accordion Secondary': sameTitles,
  'Accordion/Accordion Section': sameTitles,
  'Accordion/Accordion SectionWithActions': sameTitles,
  'primitives/Tabs VetoChange': 'it shows a canceled switch, and an agent is told it did not take',
};
