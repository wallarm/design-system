// components/ChatInput/ChatInput.test.helpers.tsx on the lab twin: only the import lines change.
import { useState } from 'react';

import {
  ChatInput,
  type ChatInputProps,
  ChatInputSubmit,
  type ChatInputSubmitProps,
  ChatInputTextarea,
  type ChatInputTextareaProps,
} from '.';

export interface ComposerProps extends Partial<Omit<ChatInputProps, 'children'>> {
  initialValue?: string;
  textareaProps?: ChatInputTextareaProps;
  submitProps?: ChatInputSubmitProps;
}

/** Stateful ChatInput that owns its draft, the way an app would. */
export const Composer = ({
  initialValue = '',
  onValueChange,
  onSubmit,
  textareaProps,
  submitProps,
  ...props
}: ComposerProps) => {
  const [value, setValue] = useState(initialValue);
  return (
    <ChatInput
      {...props}
      value={props.value ?? value}
      onValueChange={next => {
        setValue(next);
        onValueChange?.(next);
      }}
      onSubmit={text => {
        setValue('');
        onSubmit?.(text);
      }}
    >
      <ChatInputTextarea {...textareaProps} />
      <ChatInputSubmit {...submitProps} />
    </ChatInput>
  );
};
