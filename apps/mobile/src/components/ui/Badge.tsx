import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';

export type BadgeVariant =
  | 'verified'
  | 'solar'
  | 'status-available'
  | 'status-busy'
  | 'status-pending'
  | 'status-approved'
  | 'status-active'
  | 'status-completed'
  | 'payment-raast'
  | 'payment-jazzcash'
  | 'payment-easypaisa'
  | 'payment-card'
  | 'corridor';

export interface BadgeProps {
  variant: BadgeVariant;
  text?: string;
  solarPercentage?: number;
  freePorts?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export const Badge: React.FC<BadgeProps> = ({
  variant,
  text,
  solarPercentage,
  freePorts,
  style,
  textStyle,
}) => {
  switch (variant) {
    case 'verified':
      return (
        <View style={[styles.verifiedWrap, style]}>
          <Ionicons name="shield-checkmark" size={14} color={THEME.colors.primary} />
          {text ? <Text style={[styles.verifiedText, textStyle]}>{text}</Text> : null}
        </View>
      );

    case 'solar':
      return (
        <View style={[styles.solarWrap, style]}>
          <Text style={styles.solarIcon}>☀️</Text>
          <Text style={[styles.solarText, textStyle]}>
            {text || `${solarPercentage || 100}% Solar Net-Metered`}
          </Text>
        </View>
      );

    case 'status-available':
      return (
        <View style={[styles.statusPill, styles.statusAvail, style]}>
          <View style={[styles.dot, styles.dotAvail]} />
          <Text style={[styles.statusText, styles.labelAvail, textStyle]}>
            {text || 'Available'}
          </Text>
        </View>
      );

    case 'status-busy':
      return (
        <View style={[styles.statusPill, styles.statusBusy, style]}>
          <View style={[styles.dot, styles.dotBusy]} />
          <Text style={[styles.statusText, styles.labelBusy, textStyle]}>
            {text || 'Busy'}
          </Text>
        </View>
      );

    case 'status-pending':
      return (
        <View style={[styles.statusPill, styles.statusPending, style]}>
          <Text style={[styles.statusText, styles.labelPending, textStyle]}>
            {text || 'Pending'}
          </Text>
        </View>
      );

    case 'status-approved':
    case 'status-active':
      return (
        <View style={[styles.statusPill, styles.statusApproved, style]}>
          <Text style={[styles.statusText, styles.labelApproved, textStyle]}>
            {text || (variant === 'status-active' ? 'Active' : 'Approved')}
          </Text>
        </View>
      );

    case 'status-completed':
      return (
        <View style={[styles.statusPill, styles.statusCompleted, style]}>
          <Text style={[styles.statusText, styles.labelCompleted, textStyle]}>
            {text || 'Completed'}
          </Text>
        </View>
      );

    case 'corridor':
      return (
        <View style={[styles.corridorBadge, style]}>
          <View style={styles.corridorPulseDot} />
          <Text style={[styles.corridorBadgeText, textStyle]}>
            {freePorts || '6/8 Free Ports · No Queue'}
          </Text>
        </View>
      );

    case 'payment-raast':
      return (
        <View style={[styles.payBadge, style]}>
          <Text style={[styles.payBadgeText, { color: THEME.colors.raast }, textStyle]}>
            Raast
          </Text>
        </View>
      );

    case 'payment-jazzcash':
      return (
        <View style={[styles.payBadge, style]}>
          <Text style={[styles.payBadgeText, { color: THEME.colors.jazzCash }, textStyle]}>
            JazzCash
          </Text>
        </View>
      );

    case 'payment-easypaisa':
      return (
        <View style={[styles.payBadge, style]}>
          <Text style={[styles.payBadgeText, { color: THEME.colors.easypaisa }, textStyle]}>
            Easypaisa
          </Text>
        </View>
      );

    case 'payment-card':
    default:
      return (
        <View style={[styles.payBadge, style]}>
          <Text style={[styles.payBadgeText, textStyle]}>{text || 'Card'}</Text>
        </View>
      );
  }
};

const styles = StyleSheet.create({
  verifiedWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
  solarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.solarAmberBg,
    borderWidth: 1,
    borderColor: THEME.colors.solarAmberBorder,
    borderRadius: THEME.radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
    gap: 4,
  },
  solarIcon: {
    fontSize: 11,
  },
  solarText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.solarAmber,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusAvail: {
    backgroundColor: THEME.colors.successBg,
  },
  dotAvail: {
    backgroundColor: THEME.colors.success,
  },
  labelAvail: {
    color: THEME.colors.success,
  },
  statusBusy: {
    backgroundColor: THEME.colors.errorBg,
  },
  dotBusy: {
    backgroundColor: THEME.colors.error,
  },
  labelBusy: {
    color: THEME.colors.error,
  },
  statusPending: {
    backgroundColor: THEME.colors.warningBg,
  },
  labelPending: {
    color: THEME.colors.solarAmber,
  },
  statusApproved: {
    backgroundColor: THEME.colors.primaryMint,
  },
  labelApproved: {
    color: THEME.colors.primary,
  },
  statusCompleted: {
    backgroundColor: THEME.colors.surfaceDim,
  },
  labelCompleted: {
    color: THEME.colors.textSecondary,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  corridorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#005834',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  corridorPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  corridorBadgeText: {
    color: '#D1FAE5',
    fontSize: 11,
    fontWeight: '700',
  },
  payBadge: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radii.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  payBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
});
