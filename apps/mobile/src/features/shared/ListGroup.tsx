import React from 'react';
import { View } from 'react-native';
import { Card, Divider, Stack, Text, useTheme } from '@/ui';

/** Indent of dividers between ListItems that have a 40-pt leading icon (16 padding + 40 icon + 12 gap). */
export const LIST_ICON_INSET = 68;

export interface ListGroupProps {
  /** Small heading above the group. */
  title?: string;
  /** Short explanation under the group. */
  footnote?: string;
  /** ListItems (or any rows). Dividers are added between them. */
  children: React.ReactNode;
  /** Divider indent. Defaults to the ListItem icon inset. */
  inset?: number;
  /** Render the children as they are, without the card and dividers (e.g. a segmented control). */
  plain?: boolean;
}

/** A titled, rounded group of rows, as used by settings-style screens. */
export function ListGroup({ title, footnote, children, inset = LIST_ICON_INSET, plain }: ListGroupProps) {
  const t = useTheme();
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <Stack gap="sm">
      {title ? (
        <Text variant="overline" tone="secondary" accessibilityRole="header" style={{ paddingHorizontal: t.space.xs }}>
          {title}
        </Text>
      ) : null}
      {plain ? (
        children
      ) : (
        <Card padding="none" style={{ overflow: 'hidden' }}>
          {rows.map((row, i) => (
            <View key={i}>
              {i > 0 ? <Divider inset={inset} /> : null}
              {row}
            </View>
          ))}
        </Card>
      )}
      {footnote ? (
        <Text variant="footnote" tone="secondary" style={{ paddingHorizontal: t.space.xs }}>
          {footnote}
        </Text>
      ) : null}
    </Stack>
  );
}
