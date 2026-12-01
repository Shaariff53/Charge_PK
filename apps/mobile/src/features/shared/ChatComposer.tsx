import React, { useState } from 'react';
import { Platform, TextInput, View, type TextInputKeyPressEvent } from 'react-native';
import { IconButton, makeStyles, useTheme } from '@/ui';

export interface ChatComposerProps {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  sending?: boolean;
  placeholder?: string;
  maxLength?: number;
}

/**
 * Message input with a send button. The UI kit has no chat composer (TextField is a labelled
 * form field), so this one lives here. Grows up to five lines; on the web, Enter sends and
 * Shift+Enter adds a new line.
 */
export function ChatComposer({ value, onChange, onSend, sending, placeholder = 'Type a message', maxLength = 500 }: ChatComposerProps) {
  const t = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  // The web textarea does not grow by itself: follow its content height (1 to 5 lines).
  const [webHeight, setWebHeight] = useState(MIN_INPUT);
  // Back to one line once the text is cleared (after sending, for example).
  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    if (!value) setWebHeight(MIN_INPUT);
  }
  const canSend = value.trim().length > 0 && !sending;

  const onKeyPress = (e: TextInputKeyPressEvent) => {
    if (Platform.OS !== 'web') return;
    const ev = e as unknown as { key?: string; shiftKey?: boolean; nativeEvent: { key: string; shiftKey?: boolean; isComposing?: boolean }; preventDefault: () => void };
    const key = ev.key ?? ev.nativeEvent.key;
    const shift = ev.shiftKey ?? ev.nativeEvent.shiftKey;
    if (key === 'Enter' && !shift && !ev.nativeEvent.isComposing) {
      ev.preventDefault();
      if (canSend) onSend();
    }
  };

  return (
    <View style={styles.row}>
      <View style={[styles.field, focused && styles.fieldFocused]}>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={t.colors.textTertiary}
          selectionColor={t.colors.primary}
          multiline
          maxLength={maxLength}
          onKeyPress={onKeyPress}
          rows={1}
          onContentSizeChange={
            Platform.OS === 'web'
              ? (e) => setWebHeight(Math.min(MAX_INPUT, Math.max(MIN_INPUT, Math.ceil(e.nativeEvent.contentSize.height))))
              : undefined
          }
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel="Message"
          style={[styles.input, t.text.body, { color: t.colors.text }, Platform.OS === 'web' && { height: webHeight }]}
        />
      </View>
      <IconButton icon="send" variant="filled" size={48} accessibilityLabel="Send message" onPress={onSend} disabled={!canSend} />
    </View>
  );
}

const MIN_INPUT = 46;
const MAX_INPUT = 132;

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: t.space.sm },
  field: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: t.radius.xl,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
    paddingHorizontal: t.space.lg,
  },
  fieldFocused: { borderColor: t.colors.primary },
  input: {
    minHeight: MIN_INPUT,
    maxHeight: MAX_INPUT,
    paddingTop: 11,
    paddingBottom: 11,
    textAlignVertical: 'top',
    outlineStyle: 'none',
  } as object,
}));
