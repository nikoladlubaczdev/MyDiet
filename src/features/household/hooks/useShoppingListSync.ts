import { useEffect } from 'react';
import { useHouseholdStore } from '../stores/useHouseholdStore';
import { useShoppingListStore } from '../../shopping-list/stores/useShoppingListStore';
import type { ShoppingList } from '../../shopping-list/types/shoppingList';
import {
  saveRemoteShoppingLists,
  subscribeToRemoteShoppingLists,
} from '../services/shoppingListSyncService';
import { describeError } from '../utils/describeError';
import { toSyncState } from '../types/syncStatus';

export function useShoppingListSync() {
  const householdId = useHouseholdStore((state) => state.householdId);

  useEffect(() => {
    if (!householdId) {
      return;
    }

    let lastSyncedJson: string | null = null;
    let hasRemoteSnapshot = false;

    const push = (lists: ShoppingList[]) => {
      const json = JSON.stringify(lists);
      if (json === lastSyncedJson) {
        return;
      }
      lastSyncedJson = json;
      saveRemoteShoppingLists(householdId, lists)
        .then(() => useHouseholdStore.getState().setSyncError(null))
        .catch((error: unknown) => {
          console.error('Shopping list sync failed:', error);
          useHouseholdStore.getState().setSyncError(`Listy zakupów: ${describeError(error)}`);
        });
    };

    const unsubscribeRemote = subscribeToRemoteShoppingLists(
      householdId,
      ({ exists, lists, fromCache, hasPendingWrites }) => {
        hasRemoteSnapshot = true;
        useHouseholdStore.getState().setSyncError(null);
        useHouseholdStore.getState().setShoppingSyncState(toSyncState({ fromCache, hasPendingWrites }));

        if (!exists) {
          push(useShoppingListStore.getState().lists);
          return;
        }

        const remoteJson = JSON.stringify(lists);
        if (remoteJson === lastSyncedJson) {
          return;
        }
        lastSyncedJson = remoteJson;
        useShoppingListStore.getState().replaceLists(lists);
      },
      (error) => {
        console.error('Shopping list listener failed:', error);
        useHouseholdStore.getState().setSyncError(`Listy zakupów: ${describeError(error)}`);
      }
    );

    const unsubscribeLocal = useShoppingListStore.subscribe((state) => {
      if (hasRemoteSnapshot) {
        push(state.lists);
      }
    });

    return () => {
      unsubscribeRemote();
      unsubscribeLocal();
    };
  }, [householdId]);
}
