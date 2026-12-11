// Do / Don't instances for the docs site (PasswordComplexity.guide.md). Not stories and not published.
import { PasswordComplexity } from './PasswordComplexity';

export const ExactRules = () => (
  <PasswordComplexity
    items={[
      { id: 'length', label: 'At least 8 characters', met: true },
      { id: 'number', label: 'One number (0-9)', met: false },
      { id: 'symbol', label: 'One symbol (e.g. ! ? @ #)', met: false },
    ]}
  />
);

export const VagueRules = () => (
  <PasswordComplexity
    items={[
      { id: 'length', label: 'Long enough', met: true },
      { id: 'number', label: 'Strong password', met: false },
      { id: 'symbol', label: 'Hard to guess', met: false },
    ]}
  />
);
