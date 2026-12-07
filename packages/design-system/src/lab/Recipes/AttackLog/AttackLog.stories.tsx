import { useEffect, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { ArrowDown } from '../../../icons';
// The story is named after the component, so the root comes in under another name.
import {
  AttackLogAttack,
  AttackLogHeader,
  AttackLogIp,
  AttackLogLatest,
  AttackLogPath,
  AttackLog as AttackLogRoot,
  AttackLogRow,
  AttackLogStatus,
  AttackLogTime,
  AttackLogTitle,
  AttackLogViewport,
} from './index';

const meta = {
  title: 'Behaviors Lab/Recipes/AttackLog',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A live log of 10 000 attacks that renders only the rows in view (`useVirtualizer`) and follows its end while the reader is there (`useStickToBottom`).',
      },
    },
  },
} satisfies Meta<typeof AttackLogRoot>;

export default meta;

const START = Date.UTC(2026, 0, 1);

const ATTACKS = [
  { name: 'SQL injection', color: 'red' },
  { name: 'Path traversal', color: 'amber' },
  { name: 'Brute force', color: 'violet' },
] as const;
const PATHS = ['/api/v1/login', '/api/v1/orders?id=1%27--', '/static/../../etc/passwd'];

const eventAt = (index: number) => ({
  id: index,
  time: new Date(START + index * 1000).toISOString().slice(11, 19),
  attack: ATTACKS[(index * 7) % ATTACKS.length] ?? ATTACKS[0],
  ip: `203.0.113.${(index * 37) % 256}`,
  path: PATHS[(index * 5) % PATHS.length],
});
const INITIAL = Array.from({ length: 10_000 }, (_, index) => eventAt(index));

/** Use for a stream that keeps growing: live attacks, audit events, a build's output. */
export const AttackLog: StoryFn<typeof meta> = () => {
  const [events, setEvents] = useState(INITIAL);

  // Stands in for the app's event stream.
  useEffect(() => {
    const timer = setInterval(() => setEvents(list => [...list, eventAt(list.length)]), 1000);
    return () => clearInterval(timer);
  }, []);

  const renderEvent = (index: number) => {
    const event = events[index];
    if (!event) return null;
    return (
      <AttackLogRow value={event.id}>
        <AttackLogTime>{event.time}</AttackLogTime>
        <AttackLogAttack color={event.attack.color}>{event.attack.name}</AttackLogAttack>
        <AttackLogIp>{event.ip}</AttackLogIp>
        <AttackLogPath>{event.path}</AttackLogPath>
      </AttackLogRow>
    );
  };

  return (
    <AttackLogRoot data-testid='attack-log'>
      <AttackLogHeader>
        <AttackLogTitle>Attacks</AttackLogTitle>
        <AttackLogStatus />
      </AttackLogHeader>
      <AttackLogViewport count={events.length} aria-label='Attacks'>
        {renderEvent}
      </AttackLogViewport>
      <AttackLogLatest data-analytics-id='attack-log-latest'>
        <ArrowDown />
        Jump to latest
      </AttackLogLatest>
    </AttackLogRoot>
  );
};
