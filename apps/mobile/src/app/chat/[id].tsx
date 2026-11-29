import React, { useState, useRef, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Linking,
  Alert,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { useBooking } from '@/hooks/useBookings';
import { useChatMessages, useSendMessage } from '@/hooks/useChat';
import { useAppStore } from '@/store/appStore';
import { AppHaptics } from '@/utils/haptics';
import { CONTACT, isLiveContactEnabled } from '@/config/contact';

export default function ChatScreen() {
  const router = useRouter();
  const { id: bookingId } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const user = useAppStore((state) => state.user);
  const activeRole = useAppStore((state) => state.activeRole);

  const { data: booking, isLoading: isLoadingBooking } = useBooking(bookingId);
  const { data: messages = [], isLoading: isLoadingMessages } = useChatMessages(bookingId);
  const sendMessageMutation = useSendMessage();

  const [inputMessage, setInputMessage] = useState('');
  const scrollViewRef = useRef<any>(null);

  const isUnlocked =
    booking?.status === 'approved' ||
    booking?.status === 'active' ||
    booking?.status === 'completed';

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim() || !bookingId) return;

    AppHaptics.impactLight();
    try {
      await sendMessageMutation.mutateAsync({
        bookingId,
        text: text.trim(),
      });
      setInputMessage('');
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch {
      AppHaptics.error();
      Alert.alert('Error', 'Failed to send message.');
    }
  };

  const handleCall = () => {
    AppHaptics.impactMedium();
    if (!isLiveContactEnabled()) {
      Alert.alert(
        'Direct Call Notice',
        `Direct carrier calling is currently using placeholder credentials in this test environment.`
      );
      return;
    }
    // In production with real counterpart credentials, this pulls counterpart phone from booking
    const phone = CONTACT.whatsappNumber;
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert('Call Error', 'Phone call dialer is unavailable on this device.');
    });
  };

  const handleWhatsApp = () => {
    AppHaptics.impactMedium();
    if (!isLiveContactEnabled()) {
      Alert.alert(
        'WhatsApp Notice',
        `WhatsApp direct channel is currently using placeholder credentials in this test environment.`
      );
      return;
    }
    const phone = CONTACT.whatsappInternational;
    const text = encodeURIComponent(
      `Assalam-o-Alaikum! Connecting regarding Charge.pk booking #${bookingId} for ${booking?.chargerName || 'EV Station'}.`
    );
    Linking.openURL(`https://wa.me/${phone}?text=${text}`).catch(() => {
      Alert.alert('WhatsApp Error', 'Could not open WhatsApp.');
    });
  };

  // Quick reply options tailored for Pakistan EV charging
  const quickReplies =
    activeRole === 'driver'
      ? [
          'Arriving in 10 minutes 🚗',
          'At main gate now 📍',
          'What do I tell gate security?',
          'Starting charging now ⚡',
        ]
      : [
          'Gate code is ready 🔑',
          'Driveway on left is open',
          '22kW cable is mounted on porch',
          'Solar generation is peak! ☀️',
        ];

  const counterpartName =
    activeRole === 'host'
      ? booking?.driverId === 'usr-901'
        ? 'Hamza Khan (Driver)'
        : 'Guest Driver'
      : booking?.hostName || 'Host';

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.responsiveShell, isTablet && styles.responsiveShellTablet]}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
            </TouchableOpacity>

            <View style={styles.headerInfo}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.headerTitle}>{counterpartName}</Text>
                <View style={styles.verifiedDot} />
              </View>
              <Text style={styles.headerSub} numberOfLines={1}>
                {booking?.chargerName} • Booking #{bookingId}
              </Text>
            </View>

            {/* Quick Contact Buttons */}
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.actionBtnCall}
                onPress={handleCall}
                accessibilityLabel="Call counterpart"
              >
                <Ionicons name="call" size={16} color={THEME.colors.primary} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionBtnWa}
                onPress={handleWhatsApp}
                accessibilityLabel="WhatsApp counterpart"
              >
                <Ionicons name="logo-whatsapp" size={17} color="#25D366" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Locked Notice if Booking is Pending */}
          {!isUnlocked ? (
            <View style={styles.lockedContainer}>
              <View style={styles.lockedCircle}>
                <Ionicons name="lock-closed" size={36} color={THEME.colors.solarAmber} />
              </View>
              <Text style={styles.lockedTitle}>Chat Unlocks When Booking is Approved</Text>
              <Text style={styles.lockedSub}>
                To protect host and driver privacy, in-app messaging and contact sharing unlock automatically as soon as the host confirms this booking request.
              </Text>
              <TouchableOpacity
                style={styles.viewBookingBtn}
                onPress={() => router.replace(`/booking/${bookingId}`)}
              >
                <Text style={styles.viewBookingBtnText}>View Booking Status</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flex: 1 }}>
              {/* Gate Pass Quick Reference Banner */}
              {booking?.gateCode && (
                <View style={styles.gateCodeBanner}>
                  <Ionicons name="key" size={14} color={THEME.colors.primaryDark} />
                  <Text style={styles.gateCodeBannerText}>
                    Active Gate Pass PIN: <Text style={styles.gateCodeBold}>#{booking.gateCode}</Text> • Address: {booking.address}
                  </Text>
                </View>
              )}

              {/* Message List */}
              <ScrollView
                ref={scrollViewRef}
                style={styles.messageScroll}
                contentContainerStyle={styles.messageList}
              >
                <View style={styles.securityNotice}>
                  <Ionicons name="shield-checkmark-outline" size={13} color={THEME.colors.textMuted} />
                  <Text style={styles.securityNoticeText}>
                    End-to-end booking thread for {booking?.date} ({booking?.startTime} - {booking?.endTime})
                  </Text>
                </View>

                {messages.map((m) => {
                  const isMe = m.senderRole === activeRole;
                  return (
                    <View
                      key={m.id}
                      style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowThem]}
                    >
                      <View
                        style={[
                          styles.msgBubble,
                          isMe ? styles.msgBubbleMe : styles.msgBubbleThem,
                        ]}
                      >
                        <Text
                          style={[
                            styles.msgSenderName,
                            isMe ? styles.msgSenderMe : styles.msgSenderThem,
                          ]}
                        >
                          {m.senderName}
                        </Text>
                        <Text
                          style={[
                            styles.msgText,
                            isMe ? styles.msgTextMe : styles.msgTextThem,
                          ]}
                        >
                          {m.text}
                        </Text>
                        <View style={styles.msgFooter}>
                          <Text
                            style={[
                              styles.msgTime,
                              isMe ? styles.msgTimeMe : styles.msgTimeThem,
                            ]}
                          >
                            {new Date(m.createdAt).toLocaleTimeString('en-US', {
                              hour: 'numeric',
                              minute: '2-digit',
                              hour12: true,
                            })}
                          </Text>
                          {isMe && (
                            <Ionicons
                              name="checkmark-done"
                              size={12}
                              color="rgba(255, 255, 255, 0.8)"
                            />
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              {/* Pakistani EV Preset Quick Replies */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.quickRepliesScroll}
                contentContainerStyle={styles.quickRepliesContent}
              >
                {quickReplies.map((qr, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.quickReplyPill}
                    onPress={() => handleSend(qr)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.quickReplyText}>{qr}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Chat Input Bar */}
              <View style={styles.inputBar}>
                <TextInput
                  style={styles.textInput}
                  placeholder="Type a message to your host..."
                  value={inputMessage}
                  onChangeText={setInputMessage}
                  multiline
                  maxLength={500}
                />
                <TouchableOpacity
                  style={[
                    styles.sendBtn,
                    !inputMessage.trim() && styles.sendBtnDisabled,
                  ]}
                  onPress={() => handleSend()}
                  disabled={!inputMessage.trim()}
                  accessibilityLabel="Send message"
                >
                  <Ionicons
                    name="send"
                    size={16}
                    color={inputMessage.trim() ? '#FFFFFF' : THEME.colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.surface,
  },
  keyboardContainer: {
    flex: 1,
  },
  responsiveShell: {
    flex: 1,
    width: '100%',
    backgroundColor: THEME.colors.background,
  },
  responsiveShellTablet: {
    maxWidth: 640,
    alignSelf: 'center',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: THEME.colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  verifiedDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: THEME.colors.primary,
  },
  headerSub: {
    fontSize: 11,
    color: THEME.colors.textSecondary,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtnCall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnWa: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateCodeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.primaryLight,
  },
  gateCodeBannerText: {
    fontSize: 11,
    color: THEME.colors.primaryDark,
    fontWeight: '600',
  },
  gateCodeBold: {
    fontWeight: '900',
    color: THEME.colors.primary,
  },
  lockedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  lockedCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: THEME.colors.solarAmberBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: THEME.colors.solarAmberBorder,
  },
  lockedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  lockedSub: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    maxWidth: 340,
  },
  viewBookingBtn: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: THEME.radii.lg,
    minHeight: 44,
  },
  viewBookingBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  messageScroll: {
    flex: 1,
  },
  messageList: {
    padding: 16,
    paddingBottom: 8,
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: THEME.colors.surfaceVariant,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: THEME.radii.full,
    alignSelf: 'center',
    marginBottom: 14,
  },
  securityNoticeText: {
    fontSize: 10,
    color: THEME.colors.textMuted,
  },
  msgRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  msgRowMe: {
    justifyContent: 'flex-end',
  },
  msgRowThem: {
    justifyContent: 'flex-start',
  },
  msgBubble: {
    maxWidth: '80%',
    borderRadius: THEME.radii.xl,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  msgBubbleMe: {
    backgroundColor: THEME.colors.primary,
    borderBottomRightRadius: 4,
  },
  msgBubbleThem: {
    backgroundColor: THEME.colors.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  msgSenderName: {
    fontSize: 9,
    fontWeight: '800',
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  msgSenderMe: {
    color: THEME.colors.primaryLight,
  },
  msgSenderThem: {
    color: THEME.colors.textMuted,
  },
  msgText: {
    fontSize: 13,
    lineHeight: 18,
  },
  msgTextMe: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  msgTextThem: {
    color: THEME.colors.textPrimary,
  },
  msgFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  msgTime: {
    fontSize: 9,
  },
  msgTimeMe: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  msgTimeThem: {
    color: THEME.colors.textMuted,
  },
  quickRepliesScroll: {
    maxHeight: 44,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.borderLight,
    backgroundColor: THEME.colors.surface,
  },
  quickRepliesContent: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
  },
  quickReplyPill: {
    backgroundColor: THEME.colors.surfaceVariant,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radii.full,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  quickReplyText: {
    fontSize: 11,
    color: THEME.colors.textPrimary,
    fontWeight: '600',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: THEME.colors.surface,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: THEME.radii.full,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 13,
    maxHeight: 90,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: THEME.colors.surfaceVariant,
  },
});
