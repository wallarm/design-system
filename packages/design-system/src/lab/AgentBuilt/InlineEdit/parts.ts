import { createParts } from '@wallarm-org/behaviors/react';
import { inlineEdit } from './inlineEditPrimitive';

export const InlineEditParts = createParts(inlineEdit, {
  root: 'div',
  preview: 'button',
  input: 'input',
});
