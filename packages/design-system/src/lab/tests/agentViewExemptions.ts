// Stories `agentView.test.tsx` lets fail, by file and export, with why. Shrink-only: one whose
// story passes fails the test.

const sameTitles =
  'every section has the same title, as in the DS story; the refusal lists the values to use';

const sortableOrder =
  'its setValue takes the whole order, not one listed item; the refusal names the current order';

export const AGENT_VIEW_EXEMPTIONS: Record<string, string> = {
  'AgentBuilt/SortableList/SortableList Basic': sortableOrder,
  'AgentBuilt/SortableList/SortableList DragPreview': sortableOrder,
  'AgentBuilt/SortableList/SortableList NoHandles': sortableOrder,
  'AgentBuilt/SortableList/SortableList Uncontrolled': sortableOrder,
  'components/ApprovalCard/ApprovalCard AllowOnceMenu':
    'the menu starts open, as in the DS story, and is named by its trigger "More approval options"; the name reaches the trigger',
  'components/AssistantMessage/AssistantMessage WithReasoning':
    'two messages each have a step titled "Thought for 5s", as in the DS story; the refusal lists the values to use',
  'components/Accordion/Accordion Primary': sameTitles,
  'components/Accordion/Accordion Secondary': sameTitles,
  'components/Accordion/Accordion Section': sameTitles,
  'components/Accordion/Accordion SectionWithActions': sameTitles,
  'components/Skeleton/Skeleton Shapes': sameTitles,
  'components/Skeleton/Skeleton Wrap': sameTitles,
  'primitives/Tabs VetoChange': 'it shows a canceled switch, and an agent is told it did not take',
  'docs/behaviors/examples/create-disclosure KeepOpen':
    'it shows a canceled close (Rate limits stays open), and an agent is told it did not take',
};
