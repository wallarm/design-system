# What a task costs an agent

One task on the Agent playground story (`Behaviors Lab/Primitives/Agent playground`), done twice: through the agent bridge, and through browser tools. No model ran; each run is the shortest list of calls that does the task. Both ended with the same values on the page.

The task: accept the terms, set the display name to Ada, the role to Analyst and the volume to 40.

| Tools | Calls | Characters read |
| --- | ---: | ---: |
| Agent bridge (`snapshot`, `act`) | 2 | 2 063 |
| Browser (accessibility snapshots, clicks, typing, keys) | 8 | 10 177 |

Characters read is the text the tools returned. The tools' own descriptions aren't counted, for either. The story is small, so this understates a real screen: a browser tool answers each action with the whole page again.

## Commands

Agent bridge:

| Characters | Command |
| ---: | --- |
| 1 387 | `snapshot {}` |
| 676 | `act {"steps":[{"ref":"Accept the terms","action":"setChecked","args":[true]},{"ref":"Display name","action":"setValue","args":["Ada"]},{"ref":"Role","action":"setValue","args":["Analyst"]},{"ref":"Volume","action":"setValue","args":[40]}]}` |

Browser tools, shaped like the Playwright MCP server's: every action answers with the new snapshot (`ariaSnapshot({ mode: 'ai' })` of the body).

| Characters | Command |
| ---: | --- |
| 1 238 | `snapshot` |
| 1 248 | click "Accept the terms" |
| 1 253 | type "Ada" in "Display name" |
| 1 434 | click "Role" |
| 1 251 | click "Analyst" |
| 1 251 | click "Volume" |
| 1 251 | press PageUp |
| 1 251 | press PageUp |

Measured on 2026-12-04 in headless Chromium, by a script that isn't in the repo. It opens the story with `openStorybook` and `openStory` from `scripts/check-axe.mjs`, against `pnpm storybook:lab`. The live-model benchmark is in the behaviors README, "Benchmark an agent on a DS screen".
