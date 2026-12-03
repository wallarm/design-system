// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// `react/src/overlays.tsx`, the confirm branch only: toasts keep their own region (R274, R305).
import {
  type ComponentType,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useSyncExternalStore,
} from 'react';
import {
  type OverlayEntry,
  type Overlays,
  overlays as sharedOverlays,
} from '../behaviors/overlays';
import type { ConfirmEntry, ConfirmOptions } from '../primitives/dialog/confirm';
import { Portal } from './Portal';
import {
  Backdrop,
  Close,
  Content,
  Description,
  Positioner,
  Root,
  Title,
} from './parts/dialog/Dialog';

const noEntries: readonly OverlayEntry[] = [];

/**
 * Props for `OverlayHost`.
 * @experimental
 */
export type OverlayHostProps = {
  /**
   * The registry it renders.
   * @defaultValue the shared `overlays`, which `confirm()` opens into
   */
  overlays?: Overlays;
  /**
   * Renders one question: an alert dialog on `entry.controller` whose agreeing Close has
   * `value="confirm"`, calling `entry.done()` once it has finished closing.
   * @defaultValue an unstyled alert dialog
   */
  confirm?: ComponentType<{ entry: ConfirmEntry }>;
};

/**
 * Renders what `confirm()` opens, from anywhere in the app. Mount it once, near the root.
 * @experimental
 */
export function OverlayHost({
  overlays = sharedOverlays,
  confirm = HostedConfirm,
}: OverlayHostProps): ReactNode {
  const entries = useSyncExternalStore(overlays.subscribe, overlays.entries, () => noEntries);
  useLayoutEffect(() => overlays.attachHost('confirm'), [overlays]);
  return entries.map(entry =>
    entry.type === 'confirm' ? (
      <Hosted key={entry.id} entry={entry.data as ConfirmEntry} confirm={confirm} />
    ) : null,
  );
}

function Hosted({
  entry,
  confirm: Confirm,
}: {
  entry: ConfirmEntry;
  confirm: ComponentType<{ entry: ConfirmEntry }>;
}) {
  // The alert dialog below attached the controller in its own effect, so it can open now.
  useEffect(() => {
    entry.open();
  }, [entry]);
  return <Confirm entry={entry} />;
}

function HostedConfirm({ entry }: { entry: ConfirmEntry }) {
  const question = (entry.payload ?? {}) as Partial<ConfirmOptions>;
  const handleOpenChangeComplete = (open: boolean) => {
    if (!open) entry.done();
  };
  return (
    <Root
      controller={entry.controller}
      role='alertdialog'
      closeOnOutsidePress={false}
      onOpenChangeComplete={handleOpenChangeComplete}
    >
      <Portal>
        <Backdrop />
        <Positioner>
          <Content>
            <Title>{question.title}</Title>
            {question.description && <Description>{question.description}</Description>}
            <div>
              <Close>{question.cancelLabel ?? 'Cancel'}</Close>
              <Close
                value='confirm'
                data-tone={question.tone}
                data-agent-human={question.requiresHuman ? question.title : undefined}
              >
                {question.confirmLabel ?? 'Continue'}
              </Close>
            </div>
          </Content>
        </Positioner>
      </Portal>
    </Root>
  );
}
