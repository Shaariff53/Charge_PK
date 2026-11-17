import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const HostDashboardScreen: React.FC = () => {
  const [isAvailable, setIsAvailable] = useState(true);
  const [ratePerKwh, setRatePerKwh] = useState('65');
  const [unattendedFee, setUnattendedFee] = useState('150');
  const [bankTitle, setBankTitle] = useState('Hamza Khan');
  const [iban, setIban] = useState('PK36SCBL0000001123456701');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Earnings Overview Card */}
      <View style={styles.earningsCard}>
        <Text style={styles.cardHeaderTitle}>HOST REVENUE & IMPACT</Text>
        <Text style={styles.earningsAmount}>PKR 48,250</Text>
        <Text style={styles.earningsSubtitle}>Total earnings paid out this month</Text>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>742 kWh</Text>
            <Text style={styles.statLbl}>Energy Shared</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>28</Text>
            <Text style={styles.statLbl}>Sessions Hosted</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>4.9 ★</Text>
            <Text style={styles.statLbl}>Host Rating</Text>
          </View>
        </View>
      </View>

      {/* Charger Availability Toggle */}
      <View style={styles.settingCard}>
        <View style={styles.toggleRow}>
          <View style={styles.toggleTextGroup}>
            <Text style={styles.settingTitle}>Public Availability</Text>
            <Text style={styles.settingSub}>
              {isAvailable
                ? 'Your charger is visible to community drivers'
                : 'Your charger is temporarily hidden'}
            </Text>
          </View>
          <Switch
            value={isAvailable}
            onValueChange={setIsAvailable}
            trackColor={{ false: '#d1d5db', true: '#a7f3d0' }}
            thumbColor={isAvailable ? '#059669' : '#9ca3af'}
          />
        </View>
      </View>

      {/* Pricing & Fees Setting */}
      <View style={styles.settingCard}>
        <Text style={styles.cardTitle}>Charger Rates & Policies</Text>

        <Text style={styles.inputLabel}>ELECTRICITY RATE (PKR PER kWh)</Text>
        <TextInput
          style={styles.input}
          value={ratePerKwh}
          onChangeText={setRatePerKwh}
          keyboardType="numeric"
          placeholder="e.g. 65"
        />
        <Text style={styles.inputHint}>
          Co Charger recommended range: PKR 55 - 75 / kWh to cover home tariff + fair host margin.
        </Text>

        <Text style={styles.inputLabel}>IDLE / UNATTENDED FEE (PKR PER HOUR)</Text>
        <TextInput
          style={styles.input}
          value={unattendedFee}
          onChangeText={setUnattendedFee}
          keyboardType="numeric"
          placeholder="e.g. 150"
        />
        <Text style={styles.inputHint}>
          Charged if driver stays parked longer than 30 minutes after battery is full.
        </Text>

        <TouchableOpacity
          style={styles.updateRatesBtn}
          onPress={() => Alert.alert('Rates Saved', 'Your charging rates have been updated across the network.')}
        >
          <Text style={styles.updateRatesText}>Save Charging Rates</Text>
        </TouchableOpacity>
      </View>

      {/* Payout & Bank Details */}
      <View style={styles.settingCard}>
        <Text style={styles.cardTitle}>Payout Bank Account</Text>
        <Text style={styles.settingSub}>
          Weekly earnings are transferred automatically to this account.
        </Text>

        <Text style={styles.inputLabel}>ACCOUNT TITLE</Text>
        <TextInput
          style={styles.input}
          value={bankTitle}
          onChangeText={setBankTitle}
        />

        <Text style={styles.inputLabel}>PAKISTAN IBAN</Text>
        <TextInput
          style={styles.input}
          value={iban}
          onChangeText={setIban}
          autoCapitalize="characters"
        />

        <TouchableOpacity
          style={styles.saveBankBtn}
          onPress={() => Alert.alert('Bank Account Updated', 'Payout details saved securely.')}
        >
          <Text style={styles.saveBankText}>Update Payout Info</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    padding: 16,
    gap: 14,
  },
  earningsCard: {
    backgroundColor: '#065f46',
    borderRadius: 20,
    padding: 20,
    elevation: 4,
  },
  cardHeaderTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#a7f3d0',
    letterSpacing: 1,
  },
  earningsAmount: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 6,
  },
  earningsSubtitle: {
    fontSize: 12,
    color: '#d1fae5',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    padding: 12,
    marginTop: 16,
    justifyContent: 'space-around',
  },
  statBox: {
    alignItems: 'center',
  },
  statVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  statLbl: {
    fontSize: 10,
    color: '#a7f3d0',
    marginTop: 2,
  },
  settingCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    elevation: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleTextGroup: {
    flex: 1,
    paddingRight: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 6,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  settingSub: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
    lineHeight: 16,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6b7280',
    marginTop: 14,
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#111827',
  },
  inputHint: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 4,
  },
  updateRatesBtn: {
    backgroundColor: '#059669',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
  },
  updateRatesText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  saveBankBtn: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
  },
  saveBankText: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '700',
  },
});
