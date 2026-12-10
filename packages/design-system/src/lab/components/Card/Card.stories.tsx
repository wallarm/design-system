import { type FC, type MouseEvent, useState } from 'react';
import { fn } from 'storybook/test';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import { Badge } from '../../../components/Badge';
import * as DsStories from '../../../components/Card/Card.stories';
import { HStack, VStack } from '../../../components/Stack';
import { CircleDashed } from '../../../icons';
import { Button } from '../Button';
import {
  CodeSnippetActions,
  CodeSnippetCode,
  CodeSnippetContent,
  CodeSnippetCopyButton,
  CodeSnippetRoot,
} from '../CodeSnippet';
import { Field, FieldDescription, FieldLabel } from '../Field';
import { Input } from '../Input';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './index';

const onCardClick = fn().mockName('onCardClick');
const onButtonClick = fn().mockName('onButtonClick');

const DESCRIPTION = [
  'The lab Card above, the DS `Card` story below.',
  '`Card` and its parts are the DS files, re-exported: the same markup, classes and delegated click (a handler makes the card focusable; clicks on a control inside it stay with that control).',
  'The controls inside are the lab Button, CodeSnippet, Field and Input.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/Card',
  component: Card,
  subcomponents: { CardHeader, CardTitle, CardContent, CardFooter },
  parameters: {
    layout: 'centered',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof Card>;

export default meta;

// The DS stories, rendered as components next to the lab version.
const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;

const label = 'text-xs text-text-secondary mb-8';

/** The full stack with a handler: the footer button and the card are two targets (`data-last-click`). */
export const Basic: StoryFn<typeof meta> = () => {
  const [lastClick, setLastClick] = useState<'card' | 'button' | 'none'>('none');

  const handleCardClick = (e: MouseEvent<HTMLDivElement>) => {
    onCardClick(e);
    setLastClick('card');
  };

  const handleButtonClick = (e: MouseEvent<HTMLButtonElement>) => {
    onButtonClick(e);
    setLastClick('button');
  };

  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={label}>Lab</p>
        <Card data-testid='card' onClick={handleCardClick} data-last-click={lastClick}>
          <CardHeader>
            <CardTitle>Card title</CardTitle>
            <Badge size='medium' type='solid' color='slate'>
              Badge
            </Badge>
          </CardHeader>
          <CardContent>Card description</CardContent>
          <CardFooter>
            <Button variant='secondary' color='neutral' onClick={handleButtonClick}>
              Button
            </Button>
          </CardFooter>
        </Card>
      </div>
      <div data-testid='ds'>
        <p className={label}>DS</p>
        <Ds.Basic />
      </div>
    </VStack>
  );
};

/** `primary` and `secondary`, each plain, with a handler, and disabled. */
export const Variants: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <VStack gap={24} align='center'>
        <HStack gap={16} align='center'>
          {(['primary', 'secondary'] as const).map(color => (
            <Card key={color} color={color}>
              <CardHeader>
                <CardTitle>{color === 'primary' ? 'Primary' : 'Secondary'} card</CardTitle>
                <Badge size='medium' type='solid' color='slate'>
                  Badge
                </Badge>
              </CardHeader>
              <CardContent>This is a {color} card variant</CardContent>
              <CardFooter>
                <Button variant='secondary' size='small' color='neutral'>
                  Button
                </Button>
              </CardFooter>
            </Card>
          ))}
        </HStack>
        <HStack gap={16} align='center'>
          {(['primary', 'secondary'] as const).map(color => (
            <Card key={color} color={color} onClick={onCardClick}>
              <CardHeader>
                <CardTitle>{color === 'primary' ? 'Primary' : 'Secondary'} card</CardTitle>
                <Badge size='medium' type='solid' color='slate'>
                  Badge
                </Badge>
              </CardHeader>
              <CardContent>This is a {color} card variant with onClick event</CardContent>
              <CardFooter>
                <Button variant='secondary' size='small' color='neutral'>
                  Button
                </Button>
              </CardFooter>
            </Card>
          ))}
        </HStack>
        <HStack gap={16} align='center'>
          {(['primary', 'secondary'] as const).map(color => (
            <Card
              key={color}
              data-testid='disabled-card'
              color={color}
              disabled
              onClick={onCardClick}
            >
              <CardHeader>
                <CardTitle>{color === 'primary' ? 'Primary' : 'Secondary'} card</CardTitle>
                <Badge size='medium' type='solid' color='slate'>
                  Badge
                </Badge>
              </CardHeader>
              <CardContent>This is a disabled {color} card variant</CardContent>
              <CardFooter>
                <Button variant='secondary' size='small' color='neutral'>
                  Button
                </Button>
              </CardFooter>
            </Card>
          ))}
        </HStack>
      </VStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.Variants />
    </div>
  </VStack>
);

/** Wrapping copy, a CodeSnippet, a Field, a titled icon and a header alone. */
export const VariousContent: StoryFn<typeof meta> = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={label}>Lab</p>
      <HStack gap={16}>
        <VStack gap={16} align='stretch'>
          <Card data-testid='card'>
            <CardHeader>
              <CardTitle>Card title</CardTitle>
              <Badge size='medium' type='solid' color='slate'>
                Badge
              </Badge>
            </CardHeader>
            <CardContent>
              Card description Very long! Even if it goes to the second line, it won't break
              anything. It works perfectly! Can you see? Amazing yeah?
            </CardContent>
            <CardFooter>
              <Button variant='secondary' size='small' color='neutral'>
                Button
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Card title</CardTitle>
            </CardHeader>
            <CardContent>
              <CodeSnippetRoot code='npx wasd-new@latest add code-snippet' language='bash'>
                <CodeSnippetActions>
                  <CodeSnippetCopyButton />
                </CodeSnippetActions>
                <CodeSnippetContent>
                  <CodeSnippetCode />
                </CodeSnippetContent>
              </CodeSnippetRoot>
            </CardContent>
            <CardFooter>
              <Button variant='secondary' size='small' color='neutral'>
                Button
              </Button>
            </CardFooter>
          </Card>
        </VStack>

        <Card>
          <CardHeader>
            <CardTitle>Card title</CardTitle>
            <Badge size='medium' type='solid' color='slate'>
              Badge
            </Badge>
          </CardHeader>
          <CardContent>
            <Field>
              <FieldLabel>Label</FieldLabel>
              <Input placeholder='Placeholder' />
              <FieldDescription>Input description</FieldDescription>
            </Field>
          </CardContent>
          <CardFooter>
            <Button variant='secondary' size='small' color='neutral'>
              Button
            </Button>
          </CardFooter>
        </Card>

        <VStack gap={16}>
          <Card>
            <CardHeader>
              <CardTitle icon={<CircleDashed />}>Card title</CardTitle>
            </CardHeader>
            <CardContent>Card description.</CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle icon={<CircleDashed />}>Card title</CardTitle>
            </CardHeader>
          </Card>
        </VStack>
      </HStack>
    </div>
    <div data-testid='ds'>
      <p className={label}>DS</p>
      <Ds.VariousContent />
    </div>
  </VStack>
);
