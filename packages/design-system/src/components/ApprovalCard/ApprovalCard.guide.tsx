// Do / Don't instances for the docs site (ApprovalCard.guide.md). Not stories and not published.
import { Button } from '../Button';
import { ApprovalCard } from './ApprovalCard';
import { ApprovalCardActions } from './ApprovalCardActions';
import { ApprovalCardContent } from './ApprovalCardContent';

export const SpecificRequest = () => (
  <ApprovalCard className='w-full'>
    <ApprovalCardContent>Add 203.0.113.42 to the denylist on all applications</ApprovalCardContent>
    <ApprovalCardActions>
      <Button>Allow</Button>
      <Button variant='secondary' color='neutral'>
        Reject
      </Button>
    </ApprovalCardActions>
  </ApprovalCard>
);

export const VagueRequest = () => (
  <ApprovalCard className='w-full'>
    <ApprovalCardContent>Do you want to continue?</ApprovalCardContent>
    <ApprovalCardActions>
      <Button>Allow</Button>
      <Button variant='secondary' color='neutral'>
        Reject
      </Button>
    </ApprovalCardActions>
  </ApprovalCard>
);
