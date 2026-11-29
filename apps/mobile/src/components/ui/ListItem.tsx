import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  showChevron?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  subtitleStyle?: StyleProp<TextStyle>;
  bottomDivider?: boolean;
}

export const ListItem: React.FC<ListItemProps> = ({
  title,
  subtitle,
  leftIcon,
  rightElement,
  showChevron = false,
  onPress,
  style,
  titleStyle,
  subtitleStyle,
  bottomDivider = true,
}) => {
  const content = (
    <View
      style={[
        styles.container,
        bottomDivider && styles.bottomDivider,
        style,
      ]}
    >
      {leftIcon && <View style={styles.leftWrap}>{leftIcon}</View>}
      <View style={styles.centerWrap}>
        <Text style={[styles.title, titleStyle]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, subtitleStyle]}>{subtitle}</Text>
        ) : null}
      </View>
      {rightElement && <View style={styles.rightWrap}>{rightElement}</View>}
      {showChevron && (
        <Ionicons
          name="chevron-forward"
          size={18}
          color={THEME.colors.textMuted}
          style={styles.chevron}
        />
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        accessibilityRole="button"
        style={styles.touchable}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  touchable: {
    minHeight: 48,
    width: '100%',
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    minHeight: 48, // 44px+ touch target
    backgroundColor: THEME.colors.surface,
  },
  bottomDivider: {
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.borderLight,
  },
  leftWrap: {
    marginRight: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  rightWrap: {
    marginLeft: 10,
    alignItems: 'flex-end',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  chevron: {
    marginLeft: 8,
  },
});
