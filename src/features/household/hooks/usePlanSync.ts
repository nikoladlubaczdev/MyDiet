import { useEffect } from 'react';
import { useHouseholdStore } from '../stores/useHouseholdStore';
import { usePlanStore } from '../../plan/stores/usePlanStore';
import { saveRemotePlan, subscribeToRemotePlan } from '../services/planSyncService';
import { describeError } from '../utils/describeError';
import { toSyncState } from '../types/syncStatus';

export function usePlanSync() {
  const householdId = useHouseholdStore((state) => state.householdId);

  useEffect(() => {
    if (!householdId) {
      return;
    }

    let lastSyncedJson: string | null = null;
    let hasRemoteSnapshot = false;

    const push = (plan: ReturnType<typeof usePlanStore.getState>['plan']) => {
      const json = JSON.stringify(plan);
      if (json === lastSyncedJson) {
        return;
      }
      lastSyncedJson = json;
      saveRemotePlan(householdId, plan)
        .then(() => useHouseholdStore.getState().setSyncError(null))
        .catch((error: unknown) => {
          console.error('Plan sync failed:', error);
          useHouseholdStore.getState().setSyncError(`Plan posiłków: ${describeError(error)}`);
        });
    };

    const unsubscribeRemote = subscribeToRemotePlan(
      householdId,
      ({ exists, plan, fromCache, hasPendingWrites }) => {
        hasRemoteSnapshot = true;
        useHouseholdStore.getState().setSyncError(null);
        useHouseholdStore.getState().setPlanSyncState(toSyncState({ fromCache, hasPendingWrites }));

        if (!exists) {
          push(usePlanStore.getState().plan);
          return;
        }

        const remoteJson = JSON.stringify(plan);
        if (remoteJson === lastSyncedJson) {
          return;
        }
        lastSyncedJson = remoteJson;
        usePlanStore.setState({ plan });
      },
      (error) => {
        console.error('Plan listener failed:', error);
        useHouseholdStore.getState().setSyncError(`Plan posiłków: ${describeError(error)}`);
      }
    );

    const unsubscribeLocal = usePlanStore.subscribe((state) => {
      if (hasRemoteSnapshot) {
        push(state.plan);
      }
    });

    return () => {
      unsubscribeRemote();
      unsubscribeLocal();
    };
  }, [householdId]);
}
