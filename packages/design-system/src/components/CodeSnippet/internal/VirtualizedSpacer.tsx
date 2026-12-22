import type { FC } from 'react';

export const VirtualizedSpacer: FC<{ height: number }> = ({ height }) =>
  height > 0 ? <div style={{ height }} /> : null;

VirtualizedSpacer.displayName = 'VirtualizedSpacer';
