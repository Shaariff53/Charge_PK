import React from 'react';
import { View } from 'react-native';
import { Icon, makeStyles, Text } from '@/ui';

export interface MessageBubbleProps {
  text: string;
  mine: boolean;
  /** Shown under the last bubble of a run from the same sender. */
  time?: string;
  read?: boolean;
  /** First bubble of a run from the same sender (more space above). */
  first?: boolean;
  /** Last bubble of a run (gets the "tail" corner and the time). */
  last?: boolean;
}

/** One chat message. Mine: right, filled with the action colour. Theirs: left, on a surface. */
export function MessageBubble({ text, mine, time, read, first, last }: MessageBubbleProps) {
  const styles = useStyles();
  return (
    <View
      style={[styles.wrap, mine ? styles.wrapMine : styles.wrapTheirs, first && styles.first]}
      accessible
      accessibilityLabel={`${mine ? 'You' : 'They'} said: ${text}${time ? `, ${time}` : ''}${mine && read ? ', read' : ''}`}
    >
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs, last && (mine ? styles.tailMine : styles.tailTheirs)]}>
        <Text variant="callout" tone={mine ? 'onPrimary' : 'default'} selectable>
          {text}
        </Text>
      </View>
      {last && time ? (
        <View style={[styles.meta, mine && styles.metaMine]}>
          <Text variant="caption" tone="tertiary" tabular>
            {time}
          </Text>
          {mine ? (
            <>
              <Icon name={read ? 'checkmark-done' : 'checkmark'} size="xs" tone={read ? 'primary' : 'tertiary'} />
              <Text variant="caption" tone={read ? 'primary' : 'tertiary'}>
                {read ? 'Read' : 'Sent'}
              </Text>
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: { maxWidth: '82%', gap: t.space.xs, marginTop: t.space.xs },
  wrapMine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  wrapTheirs: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  first: { marginTop: t.space.lg },
  bubble: {
    paddingHorizontal: t.space.lg,
    paddingVertical: t.space.md - 2,
    borderRadius: t.radius.lg + 4,
  },
  mine: { backgroundColor: t.colors.primary },
  theirs: { backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border },
  tailMine: { borderBottomRightRadius: t.radius.xs },
  tailTheirs: { borderBottomLeftRadius: t.radius.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs, paddingHorizontal: t.space.xs },
  metaMine: { justifyContent: 'flex-end' },
}));
