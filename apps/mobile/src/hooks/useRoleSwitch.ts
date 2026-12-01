import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { authRepository } from '@/services';
import { useAppStore } from '@/store/appStore';
import type { UserRole } from '@/types';
import { useConfirm, useToast } from '@/ui';

const HOME: Record<UserRole, '/(driver)/(tabs)/explore' | '/(host)/(tabs)/dashboard'> = {
  driver: '/(driver)/(tabs)/explore',
  host: '/(host)/(tabs)/dashboard',
};

/**
 * Switch between driver and host mode. Switching to a role the user does not have yet asks
 * first, then saves the new role on the server (never only in the app's local state).
 */
export function useRoleSwitch() {
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const user = useAppStore((s) => s.user);
  const activeRole = useAppStore((s) => s.activeRole);
  const setUser = useAppStore((s) => s.setUser);
  const switchActiveRole = useAppStore((s) => s.switchActiveRole);
  const [switching, setSwitching] = useState(false);

  const switchTo = useCallback(
    async (role: UserRole) => {
      if (!user || switching) return;
      if (user.roles.includes(role)) {
        switchActiveRole(role);
        router.replace(HOME[role]);
        return;
      }
      const ok = await confirm({
        title: role === 'host' ? 'Start hosting?' : 'Start driving?',
        message:
          role === 'host'
            ? 'List your charger and earn when EV drivers charge with you. Listings go live after a quick verification.'
            : 'Find and book chargers across Pakistan.',
        confirmLabel: role === 'host' ? 'Become a host' : 'Continue',
        icon: role === 'host' ? 'home-outline' : 'car-sport-outline',
      });
      if (!ok) return;
      setSwitching(true);
      try {
        const updated = await authRepository.setUserRoles(user.id, [...user.roles, role], role);
        setUser(updated);
        router.replace(HOME[role]);
      } catch (err: unknown) {
        toast({ message: err instanceof Error ? err.message : 'Could not switch mode. Try again.', tone: 'danger' });
      } finally {
        setSwitching(false);
      }
    },
    [user, switching, switchActiveRole, router, confirm, setUser, toast]
  );

  const toggle = useCallback(() => switchTo(activeRole === 'host' ? 'driver' : 'host'), [activeRole, switchTo]);

  return { activeRole, switchTo, toggle, switching };
}
