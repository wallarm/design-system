// The DS EmptyState parts, re-exported (static markup, no Ark, no behavior), so they are the same
// code (1:1 by construction). EmptyStateLink sits on the lab Link, so a disabled link keeps the
// lab fix (`link-api` #1: it no longer navigates).
export type { EmptyStateType } from '../../../components/EmptyState';
export {
  EmptyState,
  EmptyStateActions,
  type EmptyStateActionsProps,
  EmptyStateDescription,
  type EmptyStateDescriptionProps,
  EmptyStateIllustration,
  type EmptyStateIllustrationProps,
  EmptyStateMessage,
  type EmptyStateMessageProps,
  type EmptyStateProps,
  EmptyStateTitle,
  type EmptyStateTitleProps,
} from '../../../components/EmptyState';
export { EmptyStateLink, type EmptyStateLinkProps } from './EmptyStateLink';
