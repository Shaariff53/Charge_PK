import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';

export interface RatingProps {
  score: number;
  reviewCount?: number;
  size?: number;
  showStars?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const Rating: React.FC<RatingProps> = ({
  score,
  reviewCount,
  size = 14,
  showStars = true,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      {showStars && (
        <Ionicons name="star" size={size} color={THEME.colors.warning} style={styles.star} />
      )}
      <Text style={[styles.scoreText, { fontSize: size }]}>
        {score.toFixed(1)}
      </Text>
      {typeof reviewCount === 'number' && (
        <Text style={[styles.reviewText, { fontSize: size * 0.9 }]}>
          ({reviewCount} community reviews)
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  star: {
    marginRight: 1,
  },
  scoreText: {
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  reviewText: {
    color: THEME.colors.textMuted,
    fontWeight: '500',
  },
});
