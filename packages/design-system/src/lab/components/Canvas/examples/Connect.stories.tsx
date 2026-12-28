// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cn } from '../../../../utils/cn';
import {
  connectDraftClass,
  connectEdgesClass,
  connectNodeClass,
  connectPortClass,
} from './classes';
import {
  Flow,
  FlowDraft,
  type FlowEdge,
  FlowEdgePath,
  FlowNode,
  type FlowNode as FlowNodeData,
  FlowPort,
} from './connect.primitive';

const meta = {
  title: 'Behaviors/Canvas/Connect',
  component: Flow,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'UI SDK’s `connect` example on the behaviors kernel (`createConnect`, behavior as UI SDK 220c1a0). Drag from Prompt’s out port: a dashed loose edge follows the pointer, and within 28 px of an in port that can take it the end snaps onto that port; let go there to connect, anywhere else to connect nothing. An in port can’t start a connection, and a port already connected from Prompt is no longer a target. From the keyboard, focus Prompt and press C, then the arrows pick the nearest free port that way, Enter or Space connects, and Escape or Tab lets go. Escape mid-drag lets go too. Screen readers hear “Connecting from Prompt. Arrows choose a port, Enter connects, Escape cancels.”, “To Summary.”, “Connected Prompt to Summary.” and “Canceled.”, and each node describes what it’s connected to. The loose edge and the ports’ roles are painted in `bind`, so drawing renders nothing.',
      },
    },
  },
} satisfies Meta<typeof Flow>;

export default meta;

const nodes: FlowNodeData[] = [
  { value: 'prompt', label: 'Prompt', x: 8, y: 70 },
  { value: 'answer', label: 'Answer', x: 176, y: 16 },
  { value: 'summary', label: 'Summary', x: 176, y: 124 },
];

export const Connect: StoryFn<typeof meta> = () => {
  const [edges, setEdges] = useState<FlowEdge[]>([]);
  return (
    <Flow
      nodes={nodes}
      onEdgesChange={setEdges}
      className='relative box-border h-180 w-288 text-sm'
      data-testid='flow'
    >
      <svg data-slot='connect-edges' fill='none' className={connectEdgesClass}>
        {edges.map(edge => (
          <FlowEdgePath
            key={`${edge.from}>${edge.to}`}
            value={`${edge.from}>${edge.to}`}
            from={edge.from}
            to={edge.to}
          />
        ))}
        <FlowDraft className={connectDraftClass} />
      </svg>
      {nodes.map(node => (
        <FlowNode
          key={node.value}
          value={node.value}
          x={node.x}
          y={node.y}
          aria-label={node.label}
          className={cn(connectNodeClass, 'absolute grid h-40 w-112 place-items-center')}
        >
          {node.label}
          <FlowPort
            value={node.value === 'prompt' ? 'prompt:out' : `${node.value}:in`}
            className={cn(
              connectPortClass,
              'absolute top-1/2 -mt-5 size-10 transition-[scale] data-[connect=target]:scale-150 data-[side=left]:-left-6 data-[side=right]:-right-6',
            )}
          />
        </FlowNode>
      ))}
    </Flow>
  );
};
