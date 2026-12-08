import type { ReactElement, ReactNode } from 'react';
import type { ConfirmEntry, ConfirmOptions } from '@wallarm-org/behaviors';
import { OverlayHost } from '@wallarm-org/behaviors/react';
import { Button } from '../../components/Button';
import { DIALOG_SIZES } from '../../components/Dialog/constants';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { PanelContext, type PanelContextValue } from '../Drawer/internal/PanelContext';
import { dialogParts } from '../Drawer/internal/parts';
import { DialogClose } from './DialogClose';
import { DialogContent } from './DialogContent';
import { DialogDescription } from './DialogDescription';
import { DialogFooter } from './DialogFooter';
import { DialogHeader } from './DialogHeader';
import { DialogTitle } from './DialogTitle';

const PANEL: PanelContextValue = {
  kind: 'dialog',
  parts: dialogParts,
  closeOnEscape: true,
  overlay: true,
  modal: true,
  width: DIALOG_SIZES.small,
};

// One `confirm()` question as the lab Dialog draws it: an alertdialog, which the primitive keeps modal,
// open on an outside press, and focused on its first Close part (the header's close, then Cancel).
function LabConfirm({ entry }: { entry: ConfirmEntry }): ReactElement {
  const testId = useTestId();
  const confirmId = useTestId('confirm');
  const cancelId = useTestId('cancel');
  const question = (entry.payload ?? {}) as Partial<ConfirmOptions>;
  const handleOpenChangeComplete = (open: boolean) => {
    if (!open) entry.done();
  };
  return (
    <PanelContext value={PANEL}>
      <dialogParts.Root
        data-testid={testId}
        controller={entry.controller}
        role='alertdialog'
        onOpenChangeComplete={handleOpenChangeComplete}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{question.title}</DialogTitle>
            {question.description && <DialogDescription>{question.description}</DialogDescription>}
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild data-testid={cancelId}>
              <Button variant='outline' color='neutral' size='large'>
                {question.cancelLabel ?? 'Cancel'}
              </Button>
            </DialogClose>
            <DialogClose
              asChild
              value='confirm'
              data-testid={confirmId}
              data-agent-human={question.requiresHuman ? question.title : undefined}
            >
              <Button
                variant='primary'
                color={question.tone === 'destructive' ? 'destructive' : 'brand'}
                size='large'
              >
                {question.confirmLabel ?? 'Continue'}
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </dialogParts.Root>
    </PanelContext>
  );
}

/**
 * Renders what `confirm()` from `@wallarm-org/behaviors` asks, as the lab Dialog draws it. Mount it
 * once, near the root. Test ids: `{id}--content`, `--title`, `--confirm`, `--cancel`.
 */
export function ConfirmHost({ 'data-testid': testId }: TestableProps): ReactNode {
  return (
    <TestIdProvider value={testId}>
      <OverlayHost confirm={LabConfirm} />
    </TestIdProvider>
  );
}

ConfirmHost.displayName = 'ConfirmHost';
