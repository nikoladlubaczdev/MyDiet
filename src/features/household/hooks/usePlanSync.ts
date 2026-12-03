import { useEffect } from 'react';
import { useAuthStore } from '../../auth/stores/useAuthStore';
import { useHouseholdStore } from '../stores/useHouseholdStore';
import { usePlanStore, type DayPlan } from '../../plan/stores/usePlanStore';
import { saveRemotePlan, subscribeToRemotePlan } from '../services/planSyncService';
import { describeError } from '../utils/describeError';
import { toSyncState } from '../types/syncStatus';
import { changedMealDates } from '../utils/remoteChanges';
import { reportRemoteChange } from '../stores/useRemoteChangeStore';

export function usePlanSync() {
  const householdId = useHouseholdStore((state) => state.householdId);

  useEffect(() => {
    if (!householdId) {
      return;
    }

    let lastSyncedJson: string | null = null;
    let hasRemoteSnapshot = false;
    let previousRemotePlan: Record<string, DayPlan> | null = null;

    const push = (plan: ReturnType<typeof usePlanStore.getState>['plan']) => {
      const uid = useAuthStore.getState().user?.uid;
      const json = JSON.stringify(plan);
      if (!uid || json === lastSyncedJson) {
        return;
      }
      lastSyncedJson = json;
      saveRemotePlan(householdId, plan, uid)
        .then(() => useHouseholdStore.getState().setSyncError(null))
        .catch((error: unknown) => {
          console.error('Plan sync failed:', error);
          useHouseholdStore.getState().setSyncError(`Plan posiłków: ${describeError(error)}`);
        });
    };

    const unsubscribeRemote = subscribeToRemotePlan(
      householdId,
      ({ exists, plan, updatedBy, fromCache, hasPendingWrites }) => {
        hasRemoteSnapshot = true;
        useHouseholdStore.getState().setSyncError(null);
        useHouseholdStore.getState().setPlanSyncState(toSyncState({ fromCache, hasPendingWrites }));

        if (!exists) {
          push(usePlanStore.getState().plan);
          return;
        }

        const previous = previousRemotePlan;
        // Cached snapshots can be older than the server, so they must not become the baseline.
        const isServerSnapshot = !fromCache && !hasPendingWrites;
        if (isServerSnapshot) {
          previousRemotePlan = plan;
        }
        const myUid = useAuthStore.getState().user?.uid;
        if (previous && isServerSnapshot && updatedBy && updatedBy !== myUid) {
          reportRemoteChange(updatedBy, 'meals', changedMealDates(previous, plan));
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
