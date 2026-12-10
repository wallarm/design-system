// Do / Don't instances for the docs site (TableOfContents.guide.md). Not stories and not published.
import { TableOfContents } from './TableOfContents';
import { TableOfContentsItem } from './TableOfContentsItem';

export const ActiveSection = () => (
  <TableOfContents value='findings'>
    <TableOfContentsItem value='summary'>Summary</TableOfContentsItem>
    <TableOfContentsItem value='findings'>Findings</TableOfContentsItem>
    <TableOfContentsItem value='next-steps'>Next steps</TableOfContentsItem>
  </TableOfContents>
);

export const NoActiveSection = () => (
  <TableOfContents>
    <TableOfContentsItem value='summary'>Summary</TableOfContentsItem>
    <TableOfContentsItem value='findings'>Findings</TableOfContentsItem>
    <TableOfContentsItem value='next-steps'>Next steps</TableOfContentsItem>
  </TableOfContents>
);
