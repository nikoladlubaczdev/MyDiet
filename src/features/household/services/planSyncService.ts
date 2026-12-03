import { doc, getFirestore, onSnapshot, setDoc } from '@react-native-firebase/firestore';
import type { DayPlan } from '../../plan/stores/usePlanStore';
import type { RemoteSnapshotMeta } from '../types/syncStatus';

interface PlanSnapshot extends RemoteSnapshotMeta {
  exists: boolean;
  plan: Record<string, DayPlan>;
  updatedBy: string | null;
}

function planRef(householdId: string) {
  return doc(getFirestore(), 'households', householdId, 'sync', 'plan');
}

export function subscribeToRemotePlan(
  householdId: string,
  listener: (snapshot: PlanSnapshot) => void,
  onError: (error: Error) => void
): () => void {
  return onSnapshot(
    planRef(householdId),
    { includeMetadataChanges: true },
    (snapshot) => {
      listener({
        exists: snapshot.exists(),
        plan: (snapshot.data()?.plan as Record<string, DayPlan> | undefined) ?? {},
        updatedBy: (snapshot.data()?.updatedBy as string | undefined) ?? null,
        fromCache: snapshot.metadata.fromCache,
        hasPendingWrites: snapshot.metadata.hasPendingWrites,
      });
    },
    onError
  );
}

export async function saveRemotePlan(
  householdId: string,
  plan: Record<string, DayPlan>,
  updatedBy: string
): Promise<void> {
  // JSON round-trip drops undefined values, which Firestore rejects.
  const payload = JSON.parse(JSON.stringify(plan)) as Record<string, DayPlan>;
  await setDoc(planRef(householdId), { plan: payload, updatedBy });
}
