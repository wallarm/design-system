// Do / Don't instances for the docs site (OverflowList.guide.md). Not stories and not published.
import { Tag } from '../Tag';
import { OverflowList } from './OverflowList';

const ATTACKS = ['XSS', 'BOLA', 'SQL Injection', 'Scanner', 'CSRF', 'XXE', 'RCE'];

export const FoldedTags = () => (
  <div className='w-240'>
    <OverflowList
      className='gap-4'
      items={ATTACKS}
      itemRenderer={item => <Tag key={item}>{item}</Tag>}
    />
  </div>
);

export const ClippedTags = () => (
  <div className='flex w-240 gap-4 overflow-hidden [&>*]:shrink-0'>
    {ATTACKS.map(item => (
      <Tag key={item}>{item}</Tag>
    ))}
  </div>
);
