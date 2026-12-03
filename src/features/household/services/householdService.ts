import type { PersonId } from '../../../shared/types/recipe';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteField,
  doc,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from '@react-native-firebase/firestore';

export interface HouseholdSnapshot {
  memberIds: string[];
  name: string | null;
  memberNames: Record<string, string | null>;
  memberPersons: Record<string, PersonId>;
}

const ALL_PERSON_IDS: PersonId[] = ['nikola', 'bartek'];
const INVITE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_HOUSEHOLD_MEMBERS = 2;
export const INVITE_URL_PREFIX = 'mojadietka://join?invite=';

export class HouseholdError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HouseholdError';
  }
}

export function getHouseholdErrorMessage(error: unknown): string {
  if (error instanceof HouseholdError) {
    return error.message;
  }

  const code = (error as { code?: string } | null)?.code;
  console.error('Household error:', error);
  return code ? `Błąd Firebase: ${code}` : 'Coś poszło nie tak. Spróbuj ponownie.';
}

export interface UserProfile {
  householdId: string | null;
  displayName: string | null;
}

export function subscribeToUserProfile(uid: string, listener: (profile: UserProfile) => void): () => void {
  return onSnapshot(doc(getFirestore(), 'users', uid), (snapshot) => {
    listener({
      householdId: (snapshot.data()?.householdId as string | undefined) ?? null,
      displayName: (snapshot.data()?.displayName as string | undefined) ?? null,
    });
  });
}

export function subscribeToHousehold(householdId: string, listener: (household: HouseholdSnapshot) => void): () => void {
  return onSnapshot(doc(getFirestore(), 'households', householdId), (snapshot) => {
    listener({
      memberIds: (snapshot.data()?.memberIds as string[] | undefined) ?? [],
      name: (snapshot.data()?.name as string | undefined) ?? null,
      memberNames: (snapshot.data()?.memberNames as Record<string, string | null> | undefined) ?? {},
      memberPersons: (snapshot.data()?.memberPersons as Record<string, PersonId> | undefined) ?? {},
    });
  });
}

export async function createHousehold(
  uid: string,
  name: string,
  displayName: string | null,
  personId: PersonId,
): Promise<void> {
  const db = getFirestore();
  const householdRef = doc(collection(db, 'households'));
  const batch = writeBatch(db);

  batch.set(householdRef, {
    name,
    memberIds: [uid],
    memberNames: { [uid]: displayName },
    memberPersons: { [uid]: personId },
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', uid), { householdId: householdRef.id }, { merge: true });
  await batch.commit();
}

export async function leaveHousehold(uid: string, householdId: string): Promise<void> {
  const db = getFirestore();
  const householdRef = doc(db, 'households', householdId);

  // Transaction, so a concurrent join or leave can't be lost when we decide to delete.
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(householdRef);
    const memberIds = (snapshot.data()?.memberIds as string[] | undefined) ?? [];

    if (memberIds.filter((id) => id !== uid).length === 0) {
      // Last member: Firestore doesn't cascade subcollections, so delete the synced data too.
      transaction.delete(doc(db, 'households', householdId, 'sync', 'plan'));
      transaction.delete(doc(db, 'households', householdId, 'sync', 'shoppingLists'));
      transaction.delete(householdRef);
    } else {
      transaction.update(householdRef, {
        memberIds: arrayRemove(uid),
        [`memberNames.${uid}`]: deleteField(),
        [`memberPersons.${uid}`]: deleteField(),
      });
    }
    transaction.update(doc(db, 'users', uid), { householdId: null });
  });
}

export async function setDisplayName(uid: string, householdId: string | null, displayName: string): Promise<void> {
  const db = getFirestore();
  const batch = writeBatch(db);

  batch.set(doc(db, 'users', uid), { displayName }, { merge: true });
  if (householdId) {
    batch.update(doc(db, 'households', householdId), { [`memberNames.${uid}`]: displayName });
  }
  await batch.commit();
}

export async function createInviteUrl(householdId: string, uid: string): Promise<string> {
  const inviteRef = doc(collection(getFirestore(), 'invites'));

  await setDoc(inviteRef, {
    householdId,
    createdBy: uid,
    expiresAt: Timestamp.fromMillis(Date.now() + INVITE_TTL_MS),
  });

  return `${INVITE_URL_PREFIX}${inviteRef.id}`;
}

export async function joinHousehold(inviteId: string, uid: string): Promise<void> {
  const db = getFirestore();

  await runTransaction(db, async (transaction) => {
    const inviteSnapshot = await transaction.get(doc(db, 'invites', inviteId));
    const invite = inviteSnapshot.data();

    if (!invite) {
      throw new HouseholdError('Zaproszenie nie istnieje.');
    }
    if ((invite.expiresAt as Timestamp).toMillis() < Date.now()) {
      throw new HouseholdError('Zaproszenie wygasło. Poproś o nowe.');
    }

    const householdId = invite.householdId as string;
    const userRef = doc(db, 'users', uid);
    const userSnapshot = await transaction.get(userRef);
    const currentHouseholdId = userSnapshot.data()?.householdId as string | undefined;
    const displayName = (userSnapshot.data()?.displayName as string | undefined) ?? null;

    if (currentHouseholdId === householdId) {
      return;
    }
    if (currentHouseholdId) {
      throw new HouseholdError('Masz już inne gospodarstwo.');
    }

    const householdRef = doc(db, 'households', householdId);
    const householdSnapshot = await transaction.get(householdRef);
    const memberIds = (householdSnapshot.data()?.memberIds as string[] | undefined) ?? [];
    const memberPersons = (householdSnapshot.data()?.memberPersons as Record<string, PersonId> | undefined) ?? {};

    if (memberIds.length >= MAX_HOUSEHOLD_MEMBERS) {
      throw new HouseholdError('To gospodarstwo ma już dwóch członków.');
    }

    // Dołączający dostaje drugą osobę, której nie wybrał twórca.
    const takenPersons = Object.values(memberPersons);
    const personId = ALL_PERSON_IDS.find((id) => !takenPersons.includes(id));
    if (!personId) {
      throw new HouseholdError('Nie udało się przypisać osoby w gospodarstwie.');
    }

    transaction.update(householdRef, {
      memberIds: arrayUnion(uid),
      [`memberNames.${uid}`]: displayName,
      [`memberPersons.${uid}`]: personId,
    });
    transaction.set(userRef, { householdId }, { merge: true });
  });
}
