import { useAuthStore } from '../../auth/stores/useAuthStore';
import { useHouseholdStore } from '../../household/stores/useHouseholdStore';
import { PEOPLE, getPersonName } from '../../../shared/data/people';
import type { PersonId } from '../../../shared/types/recipe';

export type PlanSide = 'you' | 'partner';

const DEFAULT_PERSON_BY_SIDE: Record<PlanSide, PersonId> = { you: 'nikola', partner: 'bartek' };

/**
 * Plan data is shared by the household and keyed by 'you' (household creator, first member)
 * and 'partner' (second member). Returns which key belongs to the current user, the person
 * (Nikola / Bartek) each side represents, and the display name for each column.
 */
export function useOwnPlanSide() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const memberIds = useHouseholdStore((state) => state.memberIds);
  const memberNames = useHouseholdStore((state) => state.memberNames);
  const memberPersons = useHouseholdStore((state) => state.memberPersons);

  const isCurrentUserPartner = memberIds.length > 1 && memberIds[0] !== uid;
  const ownSide: PlanSide = isCurrentUserPartner ? 'partner' : 'you';

  // The member's name is what they chose, so it wins over the stored person id,
  // which can be stale and make both columns show the same person.
  const personForMember = (memberUid: string): PersonId | undefined => {
    const name = memberNames[memberUid]?.trim().toLowerCase();
    const byName = name ? PEOPLE.find((person) => person.name.toLowerCase() === name) : undefined;
    return byName?.id ?? memberPersons[memberUid];
  };

  const explicitPersonFor = (side: PlanSide): PersonId | undefined => {
    const memberUid = side === 'you' ? memberIds[0] : memberIds[1];
    return memberUid ? personForMember(memberUid) : undefined;
  };

  // Fallback for a side without an assigned person (e.g. partner not joined yet).
  // Never picks the person already taken by the other side.
  const personFor = (side: PlanSide): PersonId => {
    const explicit = explicitPersonFor(side);
    if (explicit) return explicit;
    const otherSide: PlanSide = side === 'you' ? 'partner' : 'you';
    const preferred = DEFAULT_PERSON_BY_SIDE[side];
    return explicitPersonFor(otherSide) === preferred ? DEFAULT_PERSON_BY_SIDE[otherSide] : preferred;
  };

  const nameFor = (side: PlanSide): string => getPersonName(personFor(side));

  return {
    ownSide,
    sides: ownSide === 'you' ? (['you', 'partner'] as PlanSide[]) : (['partner', 'you'] as PlanSide[]),
    personFor,
    nameFor,
  };
}
