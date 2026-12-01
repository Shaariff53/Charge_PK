import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { makeStyles, useTheme } from '../theme';
import { Button, type ButtonVariant } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface DialogAction {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
}

export interface DialogProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  icon?: IconName;
  tone?: 'default' | 'danger';
  actions: DialogAction[];
  children?: React.ReactNode;
}

/** Centred dialog for decisions. Use `useConfirm()` for a simple yes/no question. */
export function Dialog({ visible, onClose, title, message, icon, tone = 'default', actions, children }: DialogProps) {
  const t = useTheme();
  const styles = useStyles();
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.scrim }]} onPress={onClose} accessibilityLabel="Close dialog" />
        <View style={styles.card} accessibilityViewIsModal accessibilityRole="alert">
          {icon ? (
            <View style={[styles.iconWrap, { backgroundColor: tone === 'danger' ? t.colors.dangerSoft : t.colors.primarySoft }]}>
              <Icon name={icon} size="lg" tone={tone === 'danger' ? 'danger' : 'primary'} />
            </View>
          ) : null}
          <Text variant="title3" align="center" accessibilityRole="header">
            {title}
          </Text>
          {message ? (
            <Text variant="callout" tone="secondary" align="center">
              {message}
            </Text>
          ) : null}
          {children}
          <View style={styles.actions}>
            {actions.map((a) => (
              <Button key={a.label} title={a.label} variant={a.variant ?? 'primary'} onPress={a.onPress} fullWidth />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  icon?: IconName;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<ConfirmFn>(async () => false);

/**
 * Cross-platform confirmation. React Native's Alert does nothing on web, so every
 * "Are you sure?" goes through this instead:
 *
 *   const confirm = useConfirm();
 *   if (await confirm({ title: 'Log out?', destructive: true, confirmLabel: 'Log out' })) { ... }
 */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    resolver.current?.(false);
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = (value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options ? (
        <Dialog
          visible
          onClose={() => settle(false)}
          title={options.title}
          message={options.message}
          icon={options.icon ?? (options.destructive ? 'alert-circle-outline' : undefined)}
          tone={options.destructive ? 'danger' : 'default'}
          actions={[
            { label: options.confirmLabel ?? 'Confirm', variant: options.destructive ? 'danger' : 'primary', onPress: () => settle(true) },
            { label: options.cancelLabel ?? 'Cancel', variant: 'ghost', onPress: () => settle(false) },
          ]}
        />
      ) : null}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  return useContext(ConfirmContext);
}

const useStyles = makeStyles((t) => ({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.space.xxl },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: t.colors.surfaceRaised,
    borderRadius: t.radius.xl,
    padding: t.space.xxl,
    gap: t.space.md,
    alignItems: 'center',
    ...t.elevation(3),
  },
  iconWrap: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: t.space.xs },
  actions: { alignSelf: 'stretch', gap: t.space.sm, marginTop: t.space.sm },
}));
