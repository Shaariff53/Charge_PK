import React from 'react';
import { Image, View } from 'react-native';
import { Badge, Button, Icon, Stack, Text, badgeColors, makeStyles, useTheme, useToast } from '@/ui';
import type { ChargerListingDraft, VerificationDocument } from '@/types';
import { FieldError, FormGroup, Notice, RowsCard, StepHeading, SwitchRow, useWizardForm, type StepProps } from '../form';
import { DOCUMENTS, SAMPLE_DOCUMENTS, STEPS, type DocumentMeta } from '../meta';

export function DocumentsStep({ draft, update }: StepProps) {
  const toast = useToast();
  const { errors, anchor } = useWizardForm();

  const addSample = (meta: DocumentMeta) => {
    const doc: VerificationDocument = { uri: SAMPLE_DOCUMENTS[meta.key], status: 'pending', updatedAt: new Date().toISOString() };
    update({ [meta.key]: doc } as Partial<ChargerListingDraft>);
    toast({ message: `Sample image added for ${meta.title}. Real uploads are coming soon.`, icon: 'image-outline' });
  };

  const rows = (group: DocumentMeta['group']) =>
    DOCUMENTS.filter((d) => d.group === group).map((meta) => (
      <View key={meta.key} ref={anchor(meta.key)}>
        <DocumentRow meta={meta} doc={draft[meta.key]} error={errors[meta.key]} onAdd={() => addSample(meta)} />
      </View>
    ));

  return (
    <Stack gap="xxxl">
      <StepHeading title={STEPS[7].title} helper={STEPS[7].helper} />

      <Notice icon="information-circle-outline" tone="info" title="Uploads are coming soon">
        This preview cannot pick files yet. Each Add button inserts a sample image so you can finish the flow.
      </Notice>

      <FormGroup title="Your identity">
        <RowsCard>{rows('identity')}</RowsCard>
      </FormGroup>

      <FormGroup title="Property and installation">
        <RowsCard>{rows('property')}</RowsCard>
      </FormGroup>

      <FormGroup title="Rented property">
        <RowsCard>
          <SwitchRow
            title="I rent this property"
            description="You will need a no-objection certificate from your landlord."
            icon="key-outline"
            value={draft.isRentedProperty}
            onChange={(isRentedProperty) => update({ isRentedProperty })}
          />
          {draft.isRentedProperty ? rows('rental') : null}
        </RowsCard>
      </FormGroup>
    </Stack>
  );
}

function DocumentRow({ meta, doc, error, onAdd }: { meta: DocumentMeta; doc?: VerificationDocument; error?: string; onAdd: () => void }) {
  const t = useTheme();
  const styles = useStyles();
  const added = !!doc?.uri;
  const c = badgeColors(t, added ? 'success' : error ? 'danger' : 'neutral');
  return (
    <View style={styles.row}>
      <View style={styles.top}>
        {added ? (
          <Image source={{ uri: doc!.uri }} style={styles.thumb} accessibilityLabel={`${meta.title}, sample image`} />
        ) : (
          <View style={[styles.thumb, styles.iconWrap, { backgroundColor: c.bg }]}>
            <Icon name={meta.icon} size="md" color={c.fg} />
          </View>
        )}
        <View style={styles.text}>
          <Text variant="body" weight="medium">
            {meta.title}
          </Text>
          <Text variant="footnote" tone="secondary">
            {meta.hint}
          </Text>
        </View>
      </View>
      <View style={styles.bottom}>
        <Badge label={added ? 'Sample added' : 'Not added'} tone={added ? 'success' : error ? 'danger' : 'neutral'} dot style={{ alignSelf: 'center' }} />
        <Button
          title={added ? 'Replace' : 'Add sample'}
          icon={added ? 'refresh' : 'add'}
          variant={added ? 'outline' : 'secondary'}
          size="sm"
          onPress={onAdd}
          accessibilityLabel={`${added ? 'Replace' : 'Add'} ${meta.title} with a sample image`}
        />
      </View>
      {error ? (
        <View style={{ marginLeft: 44 + t.space.md }}>
          <FieldError message={error} />
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { padding: t.space.lg, gap: t.space.md },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: t.space.md },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.space.sm, marginLeft: 44 + t.space.md },
  thumb: { width: 44, height: 44, borderRadius: t.radius.sm, backgroundColor: t.colors.surfaceMuted },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: t.space.xxs },
}));
