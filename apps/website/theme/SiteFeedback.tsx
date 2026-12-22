import { useRef, useState } from 'react';

import { useDark, usePage } from '@rspress/core/runtime';
import { Button } from '@wallarm-org/design-system/Button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogFooterControls,
  DialogHeader,
  DialogTitle,
} from '@wallarm-org/design-system/Dialog';
import { MessageSquareText } from '@wallarm-org/design-system/icons/MessageSquareText';
import { Tag, TagClose } from '@wallarm-org/design-system/Tag';
import { Textarea } from '@wallarm-org/design-system/Textarea';
import { useToast } from '@wallarm-org/design-system/Toast';
import { ToggleButton } from '@wallarm-org/design-system/ToggleButton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@wallarm-org/design-system/Tooltip';

import { FaceAngry, FaceFrown, FaceLaugh, FaceSmile } from './feedbackFaces';
import {
  COMMENT_MAX,
  cleanComment,
  type FeedbackPayload,
  readSent,
  refusal,
  rememberSent,
} from './feedbackRules';

/** Where feedback goes; set at build time (`DOCS_FEEDBACK_ENDPOINT`). Empty: nowhere yet. */
const ENDPOINT: string = import.meta.env.FEEDBACK_ENDPOINT ?? '';
/** Under `rspress dev` the button shows even with no receiver, and submissions are logged. */
const PREVIEW = process.env.NODE_ENV !== 'production';

/** The four answers, best first, as Primer's feedback dialog has them. `score` is what is sent. */
const ANSWERS = [
  { score: 4, label: 'Love it', Icon: FaceLaugh },
  { score: 3, label: "It's ok", Icon: FaceSmile },
  { score: 2, label: 'Not great', Icon: FaceFrown },
  { score: 1, label: 'Hate it', Icon: FaceAngry },
] as const;

/**
 * Feedback in the header, an icon button like its neighbours: a centered Dialog with four answers (Love it to Hate it) and an
 * optional comment. The title carries a tag with the page the feedback is about; closing the
 * tag makes it general feedback. The page, the version and the theme travel with the answer, so
 * nobody has to ask "where did you see this?". Hidden on the live site until a receiver is
 * configured. The contract with the receiver: apps/website/FEEDBACK.md.
 */
export function SiteFeedback() {
  const [open, setOpen] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const openedAt = useRef(0);
  const dark = useDark();
  const { routePath, title, pageType } = usePage().page;
  // The page the feedback is about. The reader can drop it (the tag's close button) to send
  // general feedback instead; the home page is general from the start.
  const [aboutPage, setAboutPage] = useState(true);
  const pageLabel = pageType === 'home' ? '' : title || routePath;
  const toast = useToast();

  if (!ENDPOINT && !PREVIEW) return null;

  const show = () => {
    setScore(null);
    setComment('');
    setAboutPage(true);
    openedAt.current = Date.now();
    setOpen(true);
  };

  const send = () => {
    const now = Date.now();
    const payload: FeedbackPayload = {
      score: score ?? 0,
      comment: cleanComment(comment),
      page: aboutPage && pageLabel ? routePath : undefined,
      version: import.meta.env.DS_VERSION,
      theme: dark ? 'dark' : 'light',
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      elapsedMs: now - openedAt.current,
    };
    setOpen(false);
    // The reader is thanked either way: a refused submission gives a robot no signal.
    toast.create({ title: 'Thanks for your feedback! Wallarm team', type: 'default' });
    if (refusal(payload.elapsedMs, readSent(), now)) return;
    rememberSent(now);
    if (!ENDPOINT) {
      // biome-ignore lint/suspicious/noConsole: dev preview, there is no receiver to send to
      console.info('[site feedback, not sent: no DOCS_FEEDBACK_ENDPOINT]', payload);
      return;
    }
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      // Lets the request finish if the reader leaves the page right after sending.
      keepalive: true,
    })
      .then(response => {
        if (!response.ok) throw new Error(String(response.status));
      })
      .catch(() => {
        toast.create({ title: 'Feedback was not sent. Please try again later.', type: 'error' });
      });
  };

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant='ghost'
            color='neutral'
            size='medium'
            className='max-md:hidden'
            aria-label='Give feedback'
            onClick={show}
          >
            <MessageSquareText />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Give feedback</TooltipContent>
      </Tooltip>
      <Dialog open={open} onOpenChange={setOpen} width={480}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              <span className='flex items-center gap-8'>
                Give feedback
                {aboutPage && pageLabel && (
                  <Tag asChild size='medium'>
                    <span className='font-normal'>
                      {pageLabel}
                      <TagClose
                        aria-label={`Remove ${pageLabel}: send general feedback`}
                        onClick={() => setAboutPage(false)}
                      />
                    </span>
                  </Tag>
                )}
              </span>
            </DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className='flex flex-col gap-16 py-4'>
              {/* A face above its label, the chosen one in brand colour. ToggleButton is a
                  single-row control and takes no className, so the taller, stacked shape is set
                  from the wrapper. */}
              <div
                role='radiogroup'
                aria-label='How do you like this page?'
                className='grid grid-cols-4 gap-8 [&_svg]:size-20 [&>button]:h-auto [&>button]:w-full [&>button]:flex-col [&>button]:gap-8 [&>button]:px-4 [&>button]:py-12'
              >
                {ANSWERS.map(({ score: value, label, Icon }) => (
                  <ToggleButton
                    key={value}
                    role='radio'
                    aria-checked={score === value}
                    variant='ghost'
                    color='brand'
                    size='large'
                    active={score === value}
                    onToggle={() => setScore(value)}
                  >
                    <Icon />
                    {label}
                  </ToggleButton>
                ))}
              </div>
              {/* Textarea sizes itself to its content and takes no className, so the taller
                  starting height is set from the wrapper. */}
              <div className='[&_textarea]:min-h-[168px]'>
                <Textarea
                  value={comment}
                  onChange={event => setComment(event.target.value)}
                  maxLength={COMMENT_MAX}
                  aria-label='Comment'
                  placeholder='Tell us what you liked or what could be better (optional)'
                />
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <DialogFooterControls>
              <Button variant='ghost' color='neutral' size='large' onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                variant='primary'
                color='brand'
                size='large'
                disabled={score === null}
                onClick={send}
              >
                Send
              </Button>
            </DialogFooterControls>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
