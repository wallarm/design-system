import { Activity, type ReactNode, type SyntheticEvent } from 'react';

import { act, render } from '@testing-library/react';

import {
  adapterContract,
  type ContractFixture,
  type ContractProps,
  contractList,
  contractToggle,
  valueContract,
} from '../contract/adapterContract';
import { createParts } from './createParts';

const Toggle = createParts(contractToggle, { root: 'button', item: 'span' });
const List = createParts(contractList, { root: 'div', item: 'button' });

const native =
  (handler: ((event: Event) => void) | undefined) => (event: SyntheticEvent<HTMLElement>) =>
    handler?.(event.nativeEvent);

function Fixture({ fixture, props }: { fixture: ContractFixture; props: ContractProps }) {
  const { testId, attrs, onClick, items = [], hidden } = props;
  let tree: ReactNode;
  if (fixture === 'toggle') {
    tree = (
      <Toggle.Root
        aria-label='Toggle'
        {...attrs}
        data-testid={testId}
        pressed={props.pressed}
        defaultPressed={props.defaultPressed}
        onPressedChange={props.onPressedChange}
        mode={props.mode}
        onClick={native(onClick)}
      >
        {items.map(item => (
          <Toggle.Item key={item.value} value={item.value} />
        ))}
      </Toggle.Root>
    );
  } else {
    tree = (
      <List.Root {...attrs} data-testid={testId} loop={props.loop} disabled={props.disabled}>
        {items.map(item => (
          <List.Item key={item.value} value={item.value} disabled={item.disabled}>
            {item.value}
          </List.Item>
        ))}
      </List.Root>
    );
  }
  return <Activity mode={hidden ? 'hidden' : 'visible'}>{tree}</Activity>;
}

adapterContract({
  name: 'react',
  act: fn => act(fn),
  render(fixture, props) {
    const container = document.body.appendChild(document.createElement('div'));
    const result = render(<Fixture fixture={fixture} props={props} />, { container });
    return {
      container,
      rerender: next => result.rerender(<Fixture fixture={fixture} props={next} />),
      unmount: () => {
        result.unmount();
        container.remove();
      },
    };
  },
});

valueContract();
