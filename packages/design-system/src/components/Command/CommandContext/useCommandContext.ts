import { useContext } from 'react';

import { CommandContext } from './CommandContext';

export const useCommandContext = () => {
  const context = useContext(CommandContext);

  if (!context) {
    throw new Error('useCommandContext must be used within a Command');
  }

  return context;
};
