import React from 'react';
import { View } from 'react-native';
import { Badge, Card, Icon, Row, Stack, Text, useTheme } from '@/ui';
import type { LegalBlock, LegalDoc } from './legalContent';

/**
 * Long-form legal text: one readable column (the Screen caps it at ~70 characters a line),
 * numbered section headings, generous paragraph spacing.
 */
export function LegalDocument({ doc }: { doc: LegalDoc }) {
  const t = useTheme();
  return (
    <Stack gap="xxxl" style={{ paddingTop: t.space.sm }}>
      <Stack gap="md">
        <Text variant="title1" accessibilityRole="header">
          {doc.title}
        </Text>
        <Row gap="sm" wrap>
          {doc.draftNotice ? <Badge label={doc.draftNotice} tone="warning" icon="document-text-outline" /> : null}
          <Text variant="footnote" tone="secondary">
            {doc.meta.join('  ·  ')}
          </Text>
        </Row>
        <Text variant="body" tone="secondary" style={{ marginTop: t.space.xs }}>
          {doc.intro}
        </Text>
      </Stack>

      {doc.sections.map((section, i) => (
        <Stack key={section.heading} gap="md">
          <Row gap="md" align="flex-start">
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: t.colors.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text variant="caption" weight="bold" style={{ color: t.colors.primarySoftText }} tabular>
                {i + 1}
              </Text>
            </View>
            <Text variant="title3" accessibilityRole="header" style={{ flex: 1, paddingTop: 2 }}>
              {section.heading}
            </Text>
          </Row>
          <Stack gap="md">
            {section.blocks.map((block, j) => (
              <Block key={j} block={block} />
            ))}
          </Stack>
        </Stack>
      ))}

      <Card variant="filled">
        <Row gap="md" align="flex-start">
          <Icon name="mail-outline" size="md" tone="secondary" />
          <Text variant="callout" tone="secondary" style={{ flex: 1 }}>
            {doc.contactPrompt}
          </Text>
        </Row>
      </Card>
    </Stack>
  );
}

function Block({ block }: { block: LegalBlock }) {
  const t = useTheme();
  if (block.type === 'paragraph') {
    return <Text variant="body">{block.text}</Text>;
  }
  return (
    <Stack gap="sm">
      {block.items.map((item) => (
        <Row key={item} gap="md" align="flex-start">
          <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 9, backgroundColor: t.colors.textTertiary }} />
          <Text variant="body" style={{ flex: 1 }}>
            {item}
          </Text>
        </Row>
      ))}
    </Stack>
  );
}
