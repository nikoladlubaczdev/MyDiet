import FontAwesome from '@expo/vector-icons/FontAwesome';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { useHouseholdStore } from '../stores/useHouseholdStore';
import type { SyncState } from '../types/syncStatus';

type IconName = ComponentProps<typeof FontAwesome>['name'];

const STATUS_VIEW: Record<SyncState, { icon: IconName; color: string; label: string }> = {
  synced: { icon: 'check-circle', color: '#15803d', label: 'Zsynchronizowano' },
  pending: { icon: 'cloud-upload', color: '#b45309', label: 'Wysyłanie zmian' },
  offline: { icon: 'exclamation-triangle', color: '#b45309', label: 'Offline - zmiany wyślą się później' },
};

// Offline wins over pending, so the more important problem is shown first.
function combine(planState: SyncState, shoppingState: SyncState): SyncState {
  if (planState === 'offline' || shoppingState === 'offline') {
    return 'offline';
  }
  if (planState === 'pending' || shoppingState === 'pending') {
    return 'pending';
  }
  return 'synced';
}

export function SyncStatusIndicator() {
  const householdId = useHouseholdStore((state) => state.householdId);
  const syncError = useHouseholdStore((state) => state.syncError);
  const planSyncState = useHouseholdStore((state) => state.planSyncState);
  const shoppingSyncState = useHouseholdStore((state) => state.shoppingSyncState);

  if (!householdId) {
    return null;
  }

  const status = syncError
    ? { icon: 'exclamation-circle' as IconName, color: '#b91c1c', label: `Błąd synchronizacji: ${syncError}` }
    : STATUS_VIEW[combine(planSyncState, shoppingSyncState)];

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={status.label} className="ml-4">
      <FontAwesome name={status.icon} color={status.color} size={20} />
    </View>
  );
}
