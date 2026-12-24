// The lab Card is the DS Card re-exported, so the checks pin that: the same exports, a story per DS
// story, the DS look for every color and state, and consumer attributes landing on the real nodes.
import type { FC, ReactElement, ReactNode } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Card';
import * as DsStories from '../../../components/Card/Card.stories';
import { lookParity } from '../../testing/lookParity';
import * as LabStories from './Card.stories';
import * as LabIndex from './index';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './index';

describe('Public API', () => {
  it('exports what the DS index exports, the same components', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(Card).toBe(DsIndex.Card);
    expect(CardTitle).toBe(DsIndex.CardTitle);
  });

  it('has a lab story for every DS story', () => {
    const names = (stories: object) => Object.keys(stories).filter(name => name !== 'default');
    expect(names(LabStories).sort()).toEqual(names(DsStories).sort());
  });
});

type RootProps = { color?: 'primary' | 'secondary'; disabled?: boolean; onClick?: () => void };
// The parts the fixture uses, which both kits fit.
interface Parts {
  Card: FC<RootProps & { children: ReactNode }>;
  CardHeader: FC<{ children: ReactNode }>;
  CardTitle: FC<{ icon?: ReactNode; children: ReactNode }>;
  CardContent: FC<{ children: ReactNode }>;
  CardFooter: FC<{ children: ReactNode }>;
}
const tree =
  (props: RootProps) =>
  ({
    Card: Root,
    CardHeader: Header,
    CardTitle: Title,
    CardContent: Content,
    CardFooter: Footer,
  }: Parts): ReactElement => (
    <Root {...props}>
      <Header>
        <Title icon={<span>*</span>}>Title</Title>
      </Header>
      <Content>Body</Content>
      <Footer>
        <button type='button'>Action</button>
      </Footer>
    </Root>
  );

describe('Look parity with components/Card', () => {
  it.each([
    { color: 'primary' },
    { color: 'secondary' },
    { color: 'primary', onClick: () => undefined },
    { color: 'secondary', disabled: true, onClick: () => undefined },
  ] as const)('$color, disabled $disabled', async props => {
    const build = tree(props);
    expect(await lookParity(build(LabIndex), build(DsIndex))).toBe('');
  });
});

describe('Attribute pass-through', () => {
  it('lands consumer attributes on the card and each part', () => {
    render(
      <Card data-testid='card' data-analytics-id='CARD' id='c1' onClick={rs.fn()}>
        <CardHeader data-analytics-id='HEADER'>
          <CardTitle data-analytics-id='TITLE'>Title</CardTitle>
        </CardHeader>
        <CardContent data-analytics-id='CONTENT' data-analytics-props='{"a":1}'>
          Body
        </CardContent>
        <CardFooter data-analytics-id='FOOTER'>Footer</CardFooter>
      </Card>,
    );
    expect(screen.getByTestId('card')).toHaveAttribute('data-analytics-id', 'CARD');
    expect(screen.getByTestId('card')).toHaveAttribute('id', 'c1');
    expect(screen.getByTestId('card')).toHaveAttribute('tabindex', '0');
    expect(screen.getByTestId('card--header')).toHaveAttribute('data-analytics-id', 'HEADER');
    expect(screen.getByTestId('card--title')).toHaveAttribute('data-analytics-id', 'TITLE');
    expect(screen.getByTestId('card--content')).toHaveAttribute('data-analytics-props', '{"a":1}');
    expect(screen.getByTestId('card--footer')).toHaveAttribute('data-analytics-id', 'FOOTER');
  });
});
