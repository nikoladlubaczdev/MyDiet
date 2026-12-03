import { useEffect } from 'react';
import { useAuthStore } from '../../auth/stores/useAuthStore';
import { useHouseholdStore } from '../stores/useHouseholdStore';
import { useShoppingListStore } from '../../shopping-list/stores/useShoppingListStore';
import type { ShoppingList } from '../../shopping-list/types/shoppingList';
import {
  saveRemoteShoppingLists,
  subscribeToRemoteShoppingLists,
} from '../services/shoppingListSyncService';
import { describeError } from '../utils/describeError';
import { toSyncState } from '../types/syncStatus';
import { diffShoppingLists } from '../utils/remoteChanges';
import { reportRemoteChange } from '../stores/useRemoteChangeStore';

export function useShoppingListSync() {
  const householdId = useHouseholdStore((state) => state.householdId);

  useEffect(() => {
    if (!householdId) {
      return;
    }

    let lastSyncedJson: string | null = null;
    let hasRemoteSnapshot = false;
    let previousRemoteLists: ShoppingList[] | null = null;

    const push = (lists: ShoppingList[]) => {
      const uid = useAuthStore.getState().user?.uid;
      const json = JSON.stringify(lists);
      if (!uid || json === lastSyncedJson) {
        return;
      }
      lastSyncedJson = json;
      saveRemoteShoppingLists(householdId, lists, uid)
        .then(() => useHouseholdStore.getState().setSyncError(null))
        .catch((error: unknown) => {
          console.error('Shopping list sync failed:', error);
          useHouseholdStore.getState().setSyncError(`Listy zakupów: ${describeError(error)}`);
        });
    };

    const unsubscribeRemote = subscribeToRemoteShoppingLists(
      householdId,
      ({ exists, lists, updatedBy, fromCache, hasPendingWrites }) => {
        hasRemoteSnapshot = true;
        useHouseholdStore.getState().setSyncError(null);
        useHouseholdStore.getState().setShoppingSyncState(toSyncState({ fromCache, hasPendingWrites }));

        if (!exists) {
          push(useShoppingListStore.getState().lists);
          return;
        }

        const previous = previousRemoteLists;
        // Cached snapshots can be older than the server, so they must not become the baseline.
        const isServerSnapshot = !fromCache && !hasPendingWrites;
        if (isServerSnapshot) {
          previousRemoteLists = lists;
        }
        const myUid = useAuthStore.getState().user?.uid;
        if (previous && isServerSnapshot && updatedBy && updatedBy !== myUid) {
          const changes = diffShoppingLists(previous, lists);
          const namesFor = (listIds: string[]) =>
            lists.filter((list) => listIds.includes(list.id)).map((list) => list.name);
          reportRemoteChange(updatedBy, 'shoppingLists', namesFor(changes.newListIds));
          reportRemoteChange(updatedBy, 'shoppingEdited', namesFor(changes.editedListIds));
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
