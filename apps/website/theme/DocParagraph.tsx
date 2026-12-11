import { Children, type ComponentProps, type ElementType, isValidElement } from 'react';

/**
 * A paragraph of running text, with one special case: a paragraph that is nothing but a single
 * bold phrase (`**Theme**` on a line of its own) is a sub-heading in everything but markup, so it
 * is drawn as one (`doc-subheading` in global.css: larger, medium weight, tied to the block that
 * follows it). `Strong` is the component Markdown bold maps to; `P` the stock paragraph.
 */
export const docParagraph = (P: ElementType, Strong: ElementType) =>
  function DocParagraph({ children, ...props }: ComponentProps<'p'>) {
    const nodes = Children.toArray(children);
    const only = nodes.length === 1 ? nodes[0] : null;
    if (
      isValidElement<{ children?: unknown }>(only) &&
      (only.type === Strong || only.type === 'strong')
    ) {
      return (
        <p {...props} className='doc-subheading'>
          {only.props.children as never}
        </p>
      );
    }
    return <P {...props}>{children}</P>;
  };
