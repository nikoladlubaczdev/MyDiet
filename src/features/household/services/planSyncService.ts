import { doc, getFirestore, onSnapshot, setDoc } from '@react-native-firebase/firestore';
import type { DayPlan } from '../../plan/stores/usePlanStore';

interface PlanSnapshot {
  exists: boolean;
  plan: Record<string, DayPlan>;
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
    (snapshot) => {
      listener({
        exists: snapshot.exists(),
        plan: (snapshot.data()?.plan as Record<string, DayPlan> | undefined) ?? {},
      });
    },
    onError
  );
}

export async function saveRemotePlan(householdId: string, plan: Record<string, DayPlan>): Promise<void> {
  // JSON round-trip drops undefined values, which Firestore rejects.
  const payload = JSON.parse(JSON.stringify(plan)) as Record<string, DayPlan>;
  await setDoc(planRef(householdId), { plan: payload });
}
