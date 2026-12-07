import * as DS from '@wallarm-org/design-system';

export const A = (props: DS.CommandProps) => (
  <DS.Command {...props}>
    <DS.CommandFooter />
  </DS.Command>
);
export const ctx = DS.useCommandContext;
