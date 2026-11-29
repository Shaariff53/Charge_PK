import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';

interface OfflineBannerProps {
  isOffline?: boolean;
  onRefresh?: () => void;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  isOffline = false,
  onRefresh,
}) => {
  const [dismissed, setDismissed] = useState(false);

  if (!isOffline || dismissed) return null;

  return (
    <View style={styles.banner}>
      <View style={styles.left}>
        <Ionicons name="cloud-offline-outline" size={16} color="#92400E" />
        <Text style={styles.text}>
          Offline Mode • Showing cached station and booking data.
        </Text>
      </View>
      <View style={styles.actions}>
        {onRefresh && (
          <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={14} color="#92400E" />
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={() => setDismissed(true)}>
          <Ionicons name="close" size={16} color="#92400E" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#FEF3C7',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 999,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  text: {
    fontSize: 11,
    color: '#92400E',
    fontWeight: '600',
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  refreshBtn: {
    padding: 2,
  },
});
