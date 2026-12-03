import { doc, getFirestore, onSnapshot, setDoc } from '@react-native-firebase/firestore';
import type { ShoppingList } from '../../shopping-list/types/shoppingList';
import type { RemoteSnapshotMeta } from '../types/syncStatus';

interface ShoppingListsSnapshot extends RemoteSnapshotMeta {
  exists: boolean;
  lists: ShoppingList[];
  updatedBy: string | null;
}

function shoppingListsRef(householdId: string) {
  return doc(getFirestore(), 'households', householdId, 'sync', 'shoppingLists');
}

export function subscribeToRemoteShoppingLists(
  householdId: string,
  listener: (snapshot: ShoppingListsSnapshot) => void,
  onError: (error: Error) => void
): () => void {
  return onSnapshot(
    shoppingListsRef(householdId),
    { includeMetadataChanges: true },
    (snapshot) => {
      listener({
        exists: snapshot.exists(),
        lists: (snapshot.data()?.lists as ShoppingList[] | undefined) ?? [],
        updatedBy: (snapshot.data()?.updatedBy as string | undefined) ?? null,
        fromCache: snapshot.metadata.fromCache,
        hasPendingWrites: snapshot.metadata.hasPendingWrites,
      });
    },
    onError
  );
}

export async function saveRemoteShoppingLists(
  householdId: string,
  lists: ShoppingList[],
  updatedBy: string
): Promise<void> {
  // JSON round-trip drops undefined values, which Firestore rejects.
  const payload = JSON.parse(JSON.stringify(lists)) as ShoppingList[];
  await setDoc(shoppingListsRef(householdId), { lists: payload, updatedBy });
}
