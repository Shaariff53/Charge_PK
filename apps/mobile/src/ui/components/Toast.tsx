import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { useReducedMotion } from './Layout';
import { Text } from './Text';

export type ToastTone = 'neutral' | 'success' | 'danger' | 'warning';

export interface ToastOptions {
  message: string;
  tone?: ToastTone;
  icon?: IconName;
  /** ms, default 3200 */
  duration?: number;
}

type ShowToast = (options: ToastOptions | string) => void;
const ToastContext = createContext<ShowToast>(() => undefined);

const DEFAULT_ICON: Record<ToastTone, IconName> = {
  neutral: 'information-circle',
  success: 'checkmark-circle',
  danger: 'alert-circle',
  warning: 'warning',
};

/** Short, non-blocking confirmation at the top of the screen: `useToast()('Saved')`. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(null);
  const counter = useRef(0);

  const show = useCallback<ShowToast>((options) => {
    const opts = typeof options === 'string' ? { message: options } : options;
    counter.current += 1;
    setToast({ ...opts, id: counter.current });
    AccessibilityInfo.announceForAccessibility(opts.message);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast ? <ToastView key={toast.id} {...toast} onDone={() => setToast(null)} /> : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  return useContext(ToastContext);
}

function ToastView({ message, tone = 'neutral', icon, duration = 3200, onDone }: ToastOptions & { onDone: () => void }) {
  const t = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const anim = useState(() => new Animated.Value(0))[0];
  const native = Platform.OS !== 'web';

  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: reduced ? 0 : t.motion.base, useNativeDriver: native }).start();
    const timer = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: reduced ? 0 : t.motion.fast, useNativeDriver: native }).start(onDone);
    }, duration);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const iconTone = tone === 'success' ? 'success' : tone === 'danger' ? 'danger' : tone === 'warning' ? 'warning' : 'primary';

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { paddingTop: insets.top + t.space.sm }]}>
      <Animated.View
        accessibilityLiveRegion="polite"
        style={[
          styles.toast,
          { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }] },
        ]}
      >
        <Icon name={icon ?? DEFAULT_ICON[tone]} size="md" tone={iconTone} />
        <Text variant="subhead" style={styles.text}>
          {message}
        </Text>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  toast: {
    alignSelf: 'center',
    maxWidth: 480,
    marginHorizontal: t.space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingVertical: t.space.md,
    paddingHorizontal: t.space.lg,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surfaceRaised,
    borderWidth: 1,
    borderColor: t.colors.border,
    ...t.elevation(3),
  },
  text: { flexShrink: 1 },
}));
