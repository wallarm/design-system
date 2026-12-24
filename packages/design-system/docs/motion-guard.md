# Motion lint guard

Production classes use explicit transition properties, role-based durations and
easings from `src/theme/motion.css`, and the shared motion recipes. Oxlint's
`motionClasses` restrictions reject `transition-all`, tw-animate enter/exit
utilities, numeric `duration-*` / `delay-*`, arbitrary `duration-[…]` / `ease-[…]`,
and classes containing millisecond or cubic-bezier literals. There is no autofix:
choosing the properties and motion role requires knowing the interaction.

`wds/no-literal-motion` also checks literal transition/animation object properties,
including longhands, template segments and conditional values. It does not evaluate
JavaScript variables or imported constants. CSS token definitions and decorative
CSS loops are outside these JS/TS lint rules. Tests, stories and Figma examples are
excluded from motion restrictions. Palette exceptions still enforce motion rules;
motion exceptions still enforce palette rules.

## Inventory at the motion stack handoff

Paths below are relative to `src`. Tests, stories (including story helpers), Figma
files, prose and comments were excluded. No tw-animate enter/exit utilities remain.
The table contains every matching production class or inline style before the guard.

| File and original line | Before | After |
| --- | --- | --- |
| `components/Progress/classes.ts:71` | `transition-all duration-300` | Explicit width/background-color transition, `duration-indicator`, reduced-motion opt-out |
| `components/Page/classes.ts:10` | `transition-all` | Explicit color/background/border/shadow/opacity transition, `duration-hover` |
| `components/PieChart/PieChartDonut.tsx:126` | `duration-150` | `duration-hover`; Recharts animation unchanged |
| `icons/PanelRightAnimated.tsx:37` | Inline `x 150ms ease, width 150ms ease` | `transition-[x,width] duration-hover ease-out`, reduced-motion opt-out |
| `components/Checkmark/classes.ts:8` | `duration-[var(--transition-duration-hover),var(--transition-duration-hover),var(--transition-duration-hover),var(--transition-duration-press)]` | Unchanged exception: per-property token list |
| `components/Checkmark/classes.ts:9` | `ease-[var(--ease-out),var(--ease-out),var(--ease-out),var(--ease-out-strong)]` | Unchanged exception: per-property token list |
| `components/SegmentedControl/classes.ts:24` | `motion-reduce:[--transition-duration:0ms]` | Unchanged exception: cancels Zag's inline indicator transition |
| `components/Tabs/classes.ts:107` | `motion-reduce:[--transition-duration:0ms]` | Unchanged exception: cancels Zag's inline indicator transition |

After: zero `transition-all`, zero tw-animate utilities, zero numeric duration/delay
classes, zero literal inline transition/animation timings, and four class matches
in three explicit exception files. The exception ceiling is tested in
`packages/configs/oxlint-config/motion.test.mjs` and may only shrink.

The `0ms` comparison in `components/Table/lib/getDndStyles.ts:47` inspects an
external transition string; it is not a style declaration. AppShell interpolates
token-derived millisecond constants into its transition strings. Neither is a
literal timing violation. `theme/motion.css` defines the canonical millisecond and
cubic-bezier values, so its definitions are intentionally outside the guard.

## Intentional animation exceptions

These implementations were inspected and left alone. They currently need no broad
lint disable: the guard checks class/inline literals, not numeric JS simulation
parameters, library animation props or CSS loop definitions.

| File | Reason |
| --- | --- |
| `components/Conversation/useStickToBottom.ts` | JS spring integration, not a CSS transition |
| `theme/utilities/shimmer-text.css` | Repeating two-second loading shimmer |
| `theme/components/skeleton.css` | Repeating 1.5-second loading pulse |
| `components/AnimatedBackground/blur/BlurBackground.tsx` | Speed-scaled decorative blob loop |
| `components/AnimatedBackground/pixel/PixelBackground.tsx` | Canvas runtime lifecycle and resize scheduling |
| `components/AnimatedBackground/pixel/module/engine.ts` | Frame-based game/background simulation |
| `components/AnimatedBackground/pixel/module/game-logic.ts` | Game physics and spawn scheduling |
| `components/AnimatedBackground/pixel/module/celebration.ts` | Particle celebration lifetime |
| `theme/components/animated-background.css` | Decorative HUD/catch animations, reduced-motion guarded |
| `components/AgentAvatar/AgentAvatar.tsx` | Avatar runtime subscription |
| `lib/agent-characters/runtime.ts` | Character animation frame scheduling |
| `lib/agent-characters/engine.ts` | Character simulation and state timing |
| `lib/agent-characters/queue.ts` | Character bake scheduling, not interaction feedback |
| `components/Loader/Loader.tsx` | Continuous Tailwind spinner, slowed to three seconds under reduced motion |
| `components/PieChart/PieChartDonut.tsx` | Recharts sweep animation props; its CSS hover timing was migrated |
| `components/PieChart/constants.ts` | Recharts reveal duration already references `MOTION_DURATION_MS.reveal` |

DOM tests cover the remaining recipe classes, panel geometry and pie-slice hover
dimming. They cannot establish visual interpolation or reduced-motion rendering in
a browser; those checks remain with the motion stack's browser/CI verification.
