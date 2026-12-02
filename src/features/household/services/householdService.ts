import {
  arrayUnion,
  collection,
  doc,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from '@react-native-firebase/firestore';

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

export function subscribeToUserHouseholdId(uid: string, listener: (householdId: string | null) => void): () => void {
  return onSnapshot(doc(getFirestore(), 'users', uid), (snapshot) => {
    listener((snapshot.data()?.householdId as string | undefined) ?? null);
  });
}

export function subscribeToHouseholdMembers(householdId: string, listener: (memberIds: string[]) => void): () => void {
  return onSnapshot(doc(getFirestore(), 'households', householdId), (snapshot) => {
    listener((snapshot.data()?.memberIds as string[] | undefined) ?? []);
  });
}

export async function createHousehold(uid: string): Promise<void> {
  const db = getFirestore();
  const householdRef = doc(collection(db, 'households'));
  const batch = writeBatch(db);

  batch.set(householdRef, { memberIds: [uid], createdAt: serverTimestamp() });
  batch.set(doc(db, 'users', uid), { householdId: householdRef.id });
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

    if (currentHouseholdId === householdId) {
      return;
    }
    if (currentHouseholdId) {
      throw new HouseholdError('Masz już inne gospodarstwo.');
    }

    const householdRef = doc(db, 'households', householdId);
    const householdSnapshot = await transaction.get(householdRef);
    const memberIds = (householdSnapshot.data()?.memberIds as string[] | undefined) ?? [];

    if (memberIds.length >= MAX_HOUSEHOLD_MEMBERS) {
      throw new HouseholdError('To gospodarstwo ma już dwóch członków.');
    }

    transaction.update(householdRef, { memberIds: arrayUnion(uid) });
    transaction.set(userRef, { householdId });
  });
}
