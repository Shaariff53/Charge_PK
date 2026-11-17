import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { THEME } from '@/theme';

export default function RegisterScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Register for Charge.pk</Text>
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => router.replace('/(auth)/login')}
      >
        <Text style={styles.backText}>Back to Sign In</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  backBtn: {
    marginTop: 20,
    padding: 12,
    backgroundColor: THEME.colors.primary,
    borderRadius: THEME.radii.md,
  },
  backText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
