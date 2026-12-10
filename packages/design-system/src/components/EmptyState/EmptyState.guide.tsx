// Do / Don't instances for the docs site (EmptyState.guide.md). Not stories and not published.
import { Button } from '../Button';
import { EmptyState } from './EmptyState';
import { EmptyStateActions } from './EmptyStateActions';
import { EmptyStateMessage } from './EmptyStateMessage';
import { EmptyStateTitle } from './EmptyStateTitle';

export const ResetOnNoResults = () => (
  <EmptyState>
    <EmptyStateMessage>
      <EmptyStateTitle>No rules found</EmptyStateTitle>
    </EmptyStateMessage>
    <EmptyStateActions>
      <Button size='medium' variant='outline' color='neutral'>
        Reset filters
      </Button>
    </EmptyStateActions>
  </EmptyState>
);

export const CreateOnNoResults = () => (
  <EmptyState>
    <EmptyStateMessage>
      <EmptyStateTitle>No rules found</EmptyStateTitle>
    </EmptyStateMessage>
    <EmptyStateActions>
      <Button size='medium' variant='primary' color='brand'>
        Create rule
      </Button>
    </EmptyStateActions>
  </EmptyState>
);
