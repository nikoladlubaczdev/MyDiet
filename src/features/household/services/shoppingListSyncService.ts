import { doc, getFirestore, onSnapshot, setDoc } from '@react-native-firebase/firestore';
import type { ShoppingList } from '../../shopping-list/types/shoppingList';

interface ShoppingListsSnapshot {
  exists: boolean;
  lists: ShoppingList[];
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
    (snapshot) => {
      listener({
        exists: snapshot.exists(),
        lists: (snapshot.data()?.lists as ShoppingList[] | undefined) ?? [],
      });
    },
    onError
  );
}

export async function saveRemoteShoppingLists(householdId: string, lists: ShoppingList[]): Promise<void> {
  // JSON round-trip drops undefined values, which Firestore rejects.
  const payload = JSON.parse(JSON.stringify(lists)) as ShoppingList[];
  await setDoc(shoppingListsRef(householdId), { lists: payload });
}
