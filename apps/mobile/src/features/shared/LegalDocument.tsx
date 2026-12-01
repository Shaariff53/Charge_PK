import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Divider, Icon, Row, Screen, Stack, Text, TopBar, useTheme } from '@/ui';

export interface LegalSection {
  heading: string;
  /** Paragraphs of body text. */
  body?: string[];
  /** A bulleted list after the paragraphs. */
  bullets?: string[];
}

export interface LegalDocumentProps {
  /** Short title for the top bar. */
  barTitle: string;
  /** Full document title. */
  title: string;
  updated: string;
  /** Short line under the title. */
  summary?: string;
  /** Shown in a notice box while the text is still a draft. */
  draftNotice?: string;
  sections: LegalSection[];
}

/** Long-form legal text: readable measure (Screen limits the width), clear numbered headings. */
export function LegalDocument({ barTitle, title, updated, summary, draftNotice, sections }: LegalDocumentProps) {
  const t = useTheme();
  const router = useRouter();
  return (
    <Screen header={<TopBar back title={barTitle} />}>
      <Stack gap="xxl" style={{ paddingTop: t.space.sm }}>
        <Stack gap="sm">
          <Text variant="title1" accessibilityRole="header">
            {title}
          </Text>
          <Row gap="xs">
            <Icon name="time-outline" size="sm" tone="tertiary" />
            <Text variant="footnote" tone="secondary">
              Last updated {updated}
            </Text>
          </Row>
          {summary ? (
            <Text variant="body" tone="secondary" style={{ marginTop: t.space.xs }}>
              {summary}
            </Text>
          ) : null}
        </Stack>

        {draftNotice ? (
          <View
            style={{
              flexDirection: 'row',
              gap: t.space.md,
              padding: t.space.lg,
              borderRadius: t.radius.lg,
              backgroundColor: t.colors.warningSoft,
            }}
            accessibilityRole="summary"
          >
            <Icon name="information-circle-outline" size="md" tone="warning" />
            <View style={{ flex: 1, gap: t.space.xxs }}>
              <Text variant="label" tone="warning">
                Draft
              </Text>
              <Text variant="footnote" tone="default">
                {draftNotice}
              </Text>
            </View>
          </View>
        ) : null}

        {sections.map((s, i) => (
          <Stack key={s.heading} gap="md">
            <Row gap="md" align="flex-start">
              <Text variant="title3" tone="primary" tabular style={{ minWidth: 20 }}>
                {i + 1}.
              </Text>
              <Text variant="title3" accessibilityRole="header" style={{ flex: 1 }}>
                {s.heading}
              </Text>
            </Row>
            {s.body?.map((p) => (
              <Text key={p} variant="body" style={{ lineHeight: 26 }}>
                {p}
              </Text>
            ))}
            {s.bullets?.length ? (
              <Stack gap="sm">
                {s.bullets.map((b) => (
                  <Row key={b} gap="md" align="flex-start">
                    <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 10, backgroundColor: t.colors.textTertiary }} />
                    <Text variant="body" style={{ flex: 1, lineHeight: 26 }}>
                      {b}
                    </Text>
                  </Row>
                ))}
              </Stack>
            ) : null}
          </Stack>
        ))}

        <Divider />
        <Card variant="filled">
          <Stack gap="md">
            <Text variant="bodyStrong">Questions about this document?</Text>
            <Text variant="callout" tone="secondary">
              Our support team can explain anything here in English or Urdu.
            </Text>
            <Button title="Contact support" icon="help-buoy-outline" variant="secondary" onPress={() => router.push('/support')} />
          </Stack>
        </Card>
      </Stack>
    </Screen>
  );
}
