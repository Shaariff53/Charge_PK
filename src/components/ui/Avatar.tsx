import React from 'react';
import { View, Text, Image, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { THEME } from '@/theme';

export interface AvatarProps {
  uri?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const Avatar: React.FC<AvatarProps> = ({
  uri,
  name,
  size = 'md',
  online,
  style,
}) => {
  const getDimension = () => {
    switch (size) {
      case 'sm':
        return 36;
      case 'lg':
        return 56;
      case 'xl':
        return 72;
      case 'md':
      default:
        return 48;
    }
  };

  const dim = getDimension();
  const radius = dim / 2;

  const getInitials = (str?: string) => {
    if (!str) return 'CP';
    const parts = str.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return str.slice(0, 2).toUpperCase();
  };

  return (
    <View style={[{ width: dim, height: dim, position: 'relative' }, style]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={[styles.image, { width: dim, height: dim, borderRadius: radius }]}
        />
      ) : (
        <View
          style={[
            styles.fallback,
            { width: dim, height: dim, borderRadius: radius },
          ]}
        >
          <Text
            style={[
              styles.initials,
              size === 'sm' && styles.initialsSm,
              size === 'lg' && styles.initialsLg,
              size === 'xl' && styles.initialsXl,
            ]}
          >
            {getInitials(name)}
          </Text>
        </View>
      )}

      {online && (
        <View
          style={[
            styles.onlineDot,
            {
              width: dim * 0.28,
              height: dim * 0.28,
              borderRadius: (dim * 0.28) / 2,
              bottom: 0,
              right: 0,
            },
          ]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    backgroundColor: THEME.colors.surfaceVariant,
  },
  fallback: {
    backgroundColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: THEME.colors.primaryLight,
  },
  initials: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.primary,
  },
  initialsSm: {
    fontSize: 12,
  },
  initialsLg: {
    fontSize: 20,
  },
  initialsXl: {
    fontSize: 26,
  },
  onlineDot: {
    position: 'absolute',
    backgroundColor: THEME.colors.success,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
