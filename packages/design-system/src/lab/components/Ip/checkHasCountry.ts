import { isValidElement, type PropsWithChildren, type ReactNode } from 'react';

import { IpCountry } from './IpCountry';

// The DS check, against the lab IpCountry.
export const checkHasCountry = (node: ReactNode): boolean => {
  if (isValidElement<PropsWithChildren>(node) && Array.isArray(node.props.children)) {
    return node.props.children.some(c => isValidElement(c) && c.type === IpCountry);
  }

  return false;
};
