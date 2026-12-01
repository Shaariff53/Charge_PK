import React, { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Badge, Icon, IconButton, Stack, Text, TextField, makeStyles, useTheme, useToast } from '@/ui';
import { FieldError, FieldLabel, Notice, StepHeading, useWizardForm, type StepProps } from '../form';
import { MAX_PHOTOS, MIN_PHOTOS, SAMPLE_PHOTOS, STEPS } from '../meta';

export function BasicsStep({ draft, update }: StepProps) {
  const t = useTheme();
  const styles = useStyles();
  const toast = useToast();
  const { errors, anchor } = useWizardForm();
  const [gridWidth, setGridWidth] = useState(0);
  const cols = gridWidth > 480 ? 4 : 3;
  const tile = gridWidth ? Math.floor((gridWidth - t.space.sm * (cols - 1)) / cols) : 0;
  const full = draft.photos.length >= MAX_PHOTOS;

  const addPhoto = () => {
    if (full) return;
    const uri = SAMPLE_PHOTOS[draft.photos.length % SAMPLE_PHOTOS.length]!;
    const gpsStamp = `${draft.coordinates.lat.toFixed(4)}° N, ${draft.coordinates.lng.toFixed(4)}° E (${draft.city})`;
    update({ photos: [...draft.photos, { uri, gpsStamp, timestamp: new Date().toISOString() }] });
    toast({ message: 'Sample photo added. Real uploads are coming soon.', icon: 'image-outline' });
  };

  const removePhoto = (index: number) => update({ photos: draft.photos.filter((_, i) => i !== index) });

  return (
    <Stack gap="xxl">
      <StepHeading title={STEPS[0].title} helper={STEPS[0].helper} />

      <TextField
        ref={anchor('name')}
        label="Listing name"
        placeholder="e.g. DHA Phase 5 solar bay"
        value={draft.name}
        onChangeText={(name) => update({ name })}
        error={errors.name}
        helper="Shown on the map and in search. 3 to 60 characters."
        maxLength={60}
        autoCapitalize="words"
        returnKeyType="next"
      />

      <TextField
        ref={anchor('description')}
        label="Description"
        placeholder="Shade, solar power, security, things nearby…"
        value={draft.description}
        onChangeText={(description) => update({ description })}
        error={errors.description}
        helper="At least 10 characters. Mention shade, solar power and nearby amenities."
        multiline
        numberOfLines={4}
      />

      <View ref={anchor('photos')} style={{ gap: t.space.md }}>
        <FieldLabel
          label="Photos"
          helper={`Add ${MIN_PHOTOS} to ${MAX_PHOTOS} photos of the charger and parking spot. The first one is the cover.`}
          trailing={
            <Text variant="footnote" tone="secondary" tabular>
              {draft.photos.length} of {MAX_PHOTOS}
            </Text>
          }
        />
        <View style={styles.grid} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
          {tile > 0
            ? draft.photos.map((p, i) => (
                <View key={`${p.uri}-${i}`} style={[styles.photo, { width: tile, height: tile }]}>
                  <Image source={{ uri: p.uri }} style={styles.image} accessibilityLabel={`Photo ${i + 1}${i === 0 ? ', cover' : ''}`} />
                  {i === 0 ? <Badge label="Cover" style={styles.cover} /> : null}
                  <IconButton
                    icon="trash-outline"
                    variant="outline"
                    size={36}
                    accessibilityLabel={`Remove photo ${i + 1}`}
                    onPress={() => removePhoto(i)}
                    style={styles.remove}
                  />
                </View>
              ))
            : null}
          {tile > 0 && !full ? (
            <Pressable
              onPress={addPhoto}
              accessibilityRole="button"
              accessibilityLabel="Add a sample photo"
              accessibilityHint="Real uploads are coming soon. This adds a sample picture."
              style={({ pressed }) => [styles.add, { width: tile, height: tile }, pressed && { backgroundColor: t.colors.surfaceMuted }]}
            >
              <Icon name="camera-outline" size="lg" tone="primary" />
              <Text variant="subhead" weight="semibold" tone="primary" align="center">
                Add photo
              </Text>
            </Pressable>
          ) : null}
        </View>
        <FieldError message={errors.photos} />
        <Notice icon="information-circle-outline" tone="info">
          Photo uploads are coming soon. For now, Add photo inserts a sample picture so you can try the whole flow.
        </Notice>
      </View>
    </Stack>
  );
}

const useStyles = makeStyles((t) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm },
  photo: { borderRadius: t.radius.md, overflow: 'hidden', backgroundColor: t.colors.surfaceMuted },
  image: { width: '100%', height: '100%' },
  cover: { position: 'absolute', left: t.space.sm, bottom: t.space.sm },
  remove: { position: 'absolute', top: t.space.xs, right: t.space.xs },
  add: {
    borderRadius: t.radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.space.xs,
    padding: t.space.sm,
  },
}));
