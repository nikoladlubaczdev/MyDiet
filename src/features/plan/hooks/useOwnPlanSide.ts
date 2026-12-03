import { useAuthStore } from '../../auth/stores/useAuthStore';
import { useHouseholdStore } from '../../household/stores/useHouseholdStore';

export type PlanSide = 'you' | 'partner';

/**
 * Plan data is shared by the household and keyed by 'you' (household creator, first member)
 * and 'partner' (second member). Returns which key belongs to the current user and the
 * display name for each column.
 */
export function useOwnPlanSide() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const memberIds = useHouseholdStore((state) => state.memberIds);
  const memberNames = useHouseholdStore((state) => state.memberNames);
  const displayName = useHouseholdStore((state) => state.displayName);

  const isCurrentUserPartner = memberIds.length > 1 && memberIds[0] !== uid;
  const ownSide: PlanSide = isCurrentUserPartner ? 'partner' : 'you';

  const nameFor = (side: PlanSide): string => {
    const memberUid = side === 'you' ? memberIds[0] : memberIds[1];
    if (memberUid && memberUid === uid) return displayName ?? 'Ty';
    if (memberUid) return memberNames[memberUid] ?? 'Bez nazwy';
    return side === 'you' ? 'NIKOLA' : 'BARTEK';
  };

  return {
    ownSide,
    sides: ownSide === 'you' ? (['you', 'partner'] as PlanSide[]) : (['partner', 'you'] as PlanSide[]),
    nameFor,
  };
}
