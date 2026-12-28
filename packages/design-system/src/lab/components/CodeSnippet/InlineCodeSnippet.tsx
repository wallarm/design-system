import type { ComponentPropsWithRef, FC, ReactElement } from 'react';
import { cloneElement, isValidElement } from 'react';

import { Slot } from '@wallarm-org/behaviors/react';
import { cva } from 'class-variance-authority';

import { cn } from '../../../utils/cn';
import { Copyable } from '../Copyable';

export interface InlineCodeSnippetProps extends Omit<ComponentPropsWithRef<'code'>, 'children'> {
  /** The code content to display */
  code: string;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg' | 'inherit';
  /** Render as the React element passed via `children` instead of the default `<code>`. The `code` prop becomes the cloned element's content. */
  asChild?: boolean;
  /** Enable click to copy functionality (default: true) */
  copyable?: boolean;
  /** Used only when `asChild` is true. Must be a single React element; the `code` prop is rendered as its children. */
  children?: ReactElement;
}

type VariantStyles = {
  size: Record<NonNullable<InlineCodeSnippetProps['size']>, string>;
  copyable: Record<`${boolean}`, string>;
};

const inlineCodeSnippetVariants = cva(
  [
    'inline-flex items-center',
    'code-snippet-bg',
    'rounded-6',
    'font-mono font-normal',
    'text-syntax-no-syntax',
  ].join(' '),
  {
    variants: {
      size: {
        sm: 'px-4 py-2 text-xs',
        md: 'px-4 py-2 text-sm',
        lg: 'px-4 py-2 text-base leading-sm',
        inherit: 'px-[0.25em] py-[0.125em] text-[1em]',
      },
      copyable: {
        true: 'cursor-pointer transition-colors hover:bg-states-primary-hover active:bg-states-primary-pressed',
        false: '',
      },
    } satisfies VariantStyles,
  },
);

/**
 * InlineCodeSnippet (lab): the DS component on the behaviors `Slot` and the lab `Copyable`.
 *
 * @example
 * ```tsx
 * <p>
 *   Run <InlineCodeSnippet code="npm install" /> to install dependencies.
 * </p>
 * ```
 */
export const InlineCodeSnippet: FC<InlineCodeSnippetProps> = props => {
  const {
    code,
    size = 'inherit',
    asChild = false,
    copyable = true,
    className,
    onClick,
    ref,
    children,
    ...otherProps
  } = props;

  const sharedProps = {
    ref,
    'data-slot': 'inline-code-snippet',
    // The copyable affordance handles its own click but is not a native
    // interactive element, so it opts out of an enclosing clickable parent's
    // delegated click (e.g. a clickable Card) instead of relying on the
    // removed `stopPropagation()` that would block analytics click capture.
    'data-ds-suppress-parent-click': copyable ? '' : undefined,
    className: cn(inlineCodeSnippetVariants({ size, copyable }), className),
    ...otherProps,
    onClick,
  };

  const codeElement =
    asChild && isValidElement(children) ? (
      <Slot {...sharedProps}>{cloneElement(children, {}, code)}</Slot>
    ) : (
      <code {...sharedProps}>{code}</code>
    );

  if (!copyable) {
    return codeElement;
  }

  return (
    <Copyable text={code} tooltip>
      {codeElement}
    </Copyable>
  );
};

InlineCodeSnippet.displayName = 'InlineCodeSnippet';
