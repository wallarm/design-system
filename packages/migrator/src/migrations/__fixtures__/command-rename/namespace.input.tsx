import * as DS from '@wallarm-org/design-system';

export const A = (props: DS.SearchModalProps) => (
  <DS.SearchModal {...props}>
    <DS.SearchModalFooter />
  </DS.SearchModal>
);
export const ctx = DS.useSearchModalContext;
