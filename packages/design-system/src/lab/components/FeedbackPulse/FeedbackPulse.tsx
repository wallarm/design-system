import {
  type FC,
  type KeyboardEvent,
  type Ref,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  activeLayers,
  type Countdown,
  createCountdown,
  createRatingController,
  pushLayer,
} from '@wallarm-org/behaviors';
import { Portal, RatingRadio, RatingRoot, useRatingStar } from '@wallarm-org/behaviors/react';
import type {
  FeedbackPulseCloseReason,
  FeedbackPulseProps,
} from '../../../components/FeedbackPulse';
import { feedbackPulseVariants } from '../../../components/FeedbackPulse/classes';
import { Check, X } from '../../../icons';
import { buttonBaseRecipe, toggleButtonRecipe } from '../../../recipes';
import { cn } from '../../../utils/cn';
import { usePresence } from '../../lib/presence';
import { Button } from '../Button';
import { Textarea } from '../Textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export type { FeedbackPulseCloseReason, FeedbackPulseProps };

const DEFAULT_QUESTION = 'How easy was it to use this feature?';
const DEFAULT_LABELS: readonly [string, string] = ['Very difficult', 'Very easy'];
const DEFAULT_CONFIRMATION = 'Thanks a lot! — Wallarm Team';
const DEFAULT_DISMISS_MS = 5000;
const scoreLabel = (value: number) => String(value);

type Phase = 'rating' | 'feedback' | 'submitted';

/** One score of the scale: the rating's radio with the DS ToggleButton look (outline, neutral, small). */
function Score({
  score,
  testId,
  onKeyDown,
}: {
  score: number | null;
  testId?: (slot: string) => string | undefined;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}) {
  const star = useRatingStar();
  const n = star?.index ?? 1;
  return (
    <RatingRadio
      value={String(n)}
      data-score={n}
      data-testid={testId?.(`score-${n}`)}
      onKeyDown={onKeyDown}
      // The rating's hit-area box is for a radio over an icon; this radio is the button itself.
      style={{
        position: undefined,
        insetBlock: undefined,
        insetInlineStart: undefined,
        width: undefined,
        margin: undefined,
        padding: undefined,
        border: undefined,
        background: undefined,
      }}
      className={cn(
        buttonBaseRecipe({ size: 'small', fullWidth: true }),
        toggleButtonRecipe({ variant: 'outline', color: 'neutral', active: score === n }),
      )}
    >
      {n}
    </RatingRadio>
  );
}

/** The submitted phase's countdown bar: as wide as the time gone, paused while `paused`. */
function Progress({
  duration,
  paused,
  onComplete,
  testId,
}: {
  duration: number;
  paused: boolean;
  onComplete: () => void;
  testId?: string;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const done = useRef(onComplete);
  const stopped = useRef(paused);
  const clock = useRef<Countdown | null>(null);
  useLayoutEffect(() => {
    done.current = onComplete;
  });
  useEffect(() => {
    stopped.current = paused;
    if (paused) clock.current?.stop();
    else clock.current?.run();
  }, [paused]);
  useEffect(() => {
    const countdown = createCountdown(duration, () => done.current());
    clock.current = countdown;
    if (!stopped.current) countdown.run();
    let frame = 0;
    const tick = () => {
      const gone = 1 - countdown.remaining() / duration;
      bar.current?.style.setProperty('width', `${Math.min(1, Math.max(0, gone)) * 100}%`);
      if (gone < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      countdown.stop();
      clock.current = null;
    };
  }, [duration]);
  return (
    <div
      aria-hidden
      data-slot='feedback-pulse-progress'
      data-testid={testId}
      className='pointer-events-none absolute inset-0 overflow-hidden rounded-12'
    >
      <div ref={bar} className='h-full bg-states-primary-default-alt transition-none' />
    </div>
  );
}

/**
 * The DS FeedbackPulse on behaviors: the scale is the `rating` primitive (`max` 5, `loop` off, no
 * deselect, scores named "1"…"5"), the card a non-modal `pushLayer` that takes no focus on open and
 * takes Escape while focus is in it or no other layer is open, the submitted countdown the
 * `createCountdown` the toast timers use (paused on hover), the morph DS's height FLIP, and the mount
 * the lab presence. ArrowUp raises the score and ArrowDown lowers it, as in DS (the rating alone moves
 * them as native radios do); Left and Right swap right to left (DS doesn't flip them).
 */
export const FeedbackPulse: FC<FeedbackPulseProps> = ({
  open,
  onOpenChange,
  onSubmit,
  question = DEFAULT_QUESTION,
  scaleLabels = DEFAULT_LABELS,
  showComment = true,
  dismissDuration = DEFAULT_DISMISS_MS,
  confirmationText = DEFAULT_CONFIRMATION,
  'data-testid': testId,
  ref,
}) => {
  const [phase, setPhase] = useState<Phase>('rating');
  const [score, setScore] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [paused, setPaused] = useState(false);
  const [revealDone, setRevealDone] = useState(false);
  const [controller] = useState(createRatingController);
  const submittedCloseRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const morphFrom = useRef<number | null>(null);
  const presence = usePresence(open);
  const latest = useRef({ onOpenChange, phase });
  useLayoutEffect(() => {
    latest.current = { onOpenChange, phase };
  });

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPhase('rating');
      setScore(null);
      setComment('');
      setPaused(false);
    }
  }

  useEffect(() => {
    if (phase === 'submitted') submittedCloseRef.current?.focus();
  }, [phase]);

  useEffect(() => {
    if (phase !== 'feedback') {
      setRevealDone(false);
      return;
    }
    // The ~200ms grid-rows reveal: overflow stays clipped until it settles, as in DS.
    const timer = setTimeout(() => setRevealDone(true), 250);
    return () => clearTimeout(timer);
  }, [phase]);

  // Feedback → Submitted: the card's height eases from the form down to the confirmation (DS's
  // own height FLIP; the behaviors `createFlip` moves boxes, it doesn't size them).
  useLayoutEffect(() => {
    const el = cardRef.current;
    const from = morphFrom.current;
    morphFrom.current = null;
    if (!el || phase !== 'submitted' || from == null) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const to = el.getBoundingClientRect().height;
    if (reduced || Math.abs(from - to) < 1) return;
    el.style.setProperty('height', `${from}px`);
    const raf = requestAnimationFrame(() => {
      el.style.setProperty('transition', 'height 200ms ease-out');
      el.style.setProperty('height', `${to}px`);
    });
    const reset = () => {
      cancelAnimationFrame(raf);
      clearTimeout(failsafe);
      el.removeEventListener('transitionend', onEnd);
      el.style.removeProperty('height');
      el.style.removeProperty('transition');
    };
    const onEnd = (event: TransitionEvent) => {
      if (event.propertyName === 'height') reset();
    };
    // A frame that never runs (a throttled tab) can't leave the card at the old height.
    const failsafe = window.setTimeout(reset, 400);
    el.addEventListener('transitionend', onEnd);
    return reset;
  }, [phase]);

  // A non-modal layer: no focus on open, presses and focus outside never close it. Escape is its own
  // while focus is in it, or while no other layer is open (DS listens on the document).
  useEffect(() => {
    const el = cardRef.current;
    if (!open || !el) return;
    const layer = pushLayer({
      preset: 'dialog',
      owner: 'feedback-pulse',
      element: el,
      dismissOnOutsidePress: () => false,
      dismissOnFocusOutside: () => false,
      // The submitted card leaves Escape alone, as DS's.
      takesEscape: () =>
        latest.current.phase !== 'submitted' &&
        (el.contains(el.ownerDocument.activeElement) ||
          activeLayers().every(other => other === layer)),
      onDismiss: reason => {
        if (reason === 'escape-key') latest.current.onOpenChange(false, 'dismiss');
      },
    });
    return () => layer.remove();
  }, [open]);

  const tid = (slot: string) => (testId ? `${testId}--${slot}` : undefined);

  const handleScoreChange = (value: number | null) => {
    if (value === null) return;
    setScore(value);
    setPhase('feedback');
  };

  // DS: Up raises and Down lowers the score, and with no score yet every arrow starts from 1.
  // Left and Right on a score stay the rating's (they swap right to left), except with a modifier
  // held, which the rating leaves alone and DS doesn't. Enter picks the score, as DS's button.
  const handleScaleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      controller.setValue(Number(event.currentTarget.dataset.score), {
        reason: 'item-press',
        event: event.nativeEvent,
      });
      return;
    }
    const mine = score === null || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey;
    const up = event.key === 'ArrowUp' || (mine && event.key === 'ArrowRight');
    const down = event.key === 'ArrowDown' || (mine && event.key === 'ArrowLeft');
    const step = up ? 1 : down ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = Math.min(5, Math.max(1, (score ?? 1) + step));
    controller.setValue(next, { reason: 'list-navigation', event: event.nativeEvent });
    // Controlled: the store holds the score only after the next commit, so focus goes by the DOM.
    event.currentTarget.parentElement
      ?.querySelector<HTMLElement>(`[data-score="${next}"]`)
      ?.focus();
  };

  const handleSend = () => {
    if (score == null) return;
    const trimmed = comment.trim();
    morphFrom.current = cardRef.current?.getBoundingClientRect().height ?? null;
    onSubmit({ score, comment: trimmed ? trimmed : undefined });
    setPhase('submitted');
  };

  const setCardRef = (node: HTMLDivElement | null) => {
    cardRef.current = node;
    presence.attach(node);
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  };

  if (!presence.mounted) return null;

  const close = (reason: FeedbackPulseCloseReason) => () => onOpenChange(false, reason);

  return (
    <Portal>
      <div
        ref={setCardRef as Ref<HTMLDivElement>}
        data-slot='feedback-pulse'
        data-testid={testId}
        data-state={presence.state}
        role='dialog'
        aria-label={question}
        className={feedbackPulseVariants()}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {phase === 'submitted' ? (
          <>
            <Progress
              duration={dismissDuration}
              paused={paused}
              onComplete={close('submit')}
              testId={tid('progress')}
            />
            <div className='relative z-10 flex items-center gap-8' aria-live='polite'>
              <Check size='md' className='shrink-0 text-icon-success' />
              <span className='flex-1 text-sm font-medium text-text-primary'>
                {confirmationText}
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    ref={submittedCloseRef}
                    variant='ghost'
                    color='neutral'
                    size='small'
                    aria-label='Close'
                    data-testid={tid('close')}
                    onClick={close('submit')}
                  >
                    <X />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Close</TooltipContent>
              </Tooltip>
            </div>
          </>
        ) : (
          <>
            <div className='flex items-start justify-between gap-8'>
              <span className='flex-1 text-sm font-medium text-text-primary'>{question}</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant='ghost'
                    color='neutral'
                    size='small'
                    aria-label='Close'
                    data-testid={tid('close')}
                    onClick={close('dismiss')}
                  >
                    <X />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Close</TooltipContent>
              </Tooltip>
            </div>
            <div>
              <div className='flex flex-col gap-4'>
                <RatingRoot
                  aria-label={question}
                  data-testid={tid('scale')}
                  className='flex gap-8'
                  max={5}
                  loop={false}
                  value={score}
                  onValueChange={handleScoreChange}
                  getValueLabel={scoreLabel}
                  controller={controller}
                >
                  <Score score={score} testId={tid} onKeyDown={handleScaleKeyDown} />
                </RatingRoot>
                <div className='flex justify-between'>
                  <span className='text-sm font-normal text-text-secondary'>{scaleLabels[0]}</span>
                  <span className='text-sm font-normal text-text-secondary'>{scaleLabels[1]}</span>
                </div>
              </div>
              <div
                inert={phase !== 'feedback'}
                className={cn(
                  'grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
                  phase === 'feedback' ? 'mt-8 grid-rows-[1fr]' : 'grid-rows-[0fr]',
                )}
              >
                <div
                  className={cn(
                    'flex flex-col gap-8',
                    revealDone ? 'overflow-visible' : 'overflow-hidden',
                  )}
                >
                  {showComment && (
                    <Textarea
                      placeholder='Tell us why? (optional)'
                      value={comment}
                      onChange={e => setComment(e.target.value)}
                      data-testid={tid('comment')}
                    />
                  )}
                  <div className='flex justify-end'>
                    <Button
                      variant='primary'
                      color='brand'
                      size='medium'
                      data-testid={tid('send')}
                      onClick={handleSend}
                    >
                      Send
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Portal>
  );
};

FeedbackPulse.displayName = 'FeedbackPulse';
