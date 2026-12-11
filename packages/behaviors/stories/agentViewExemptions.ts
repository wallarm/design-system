// Stories `agentView.test.tsx` lets fail, by file and export, with why. Shrink-only: one whose
// story passes fails the test.
export const AGENT_VIEW_EXEMPTIONS: Record<string, string> = {
  'Tabs VetoChange': 'it shows a canceled switch, and an agent is told it did not take',
};
