import { create } from 'zustand';
import type { PersonId } from '../../../shared/types/recipe';

interface HouseholdStore {
  householdId: string | null;
  householdName: string | null;
  memberIds: string[];
  memberNames: Record<string, string | null>;
  memberPersons: Record<string, PersonId>;
  displayName: string | null;
  pendingInviteId: string | null;
  syncError: string | null;
  setHouseholdId: (householdId: string | null) => void;
  setHousehold: (household: {
    memberIds: string[];
    name: string | null;
    memberNames: Record<string, string | null>;
    memberPersons: Record<string, PersonId>;
  }) => void;
  setDisplayName: (displayName: string | null) => void;
  setPendingInviteId: (inviteId: string | null) => void;
  setSyncError: (message: string | null) => void;
}

export const useHouseholdStore = create<HouseholdStore>()((set) => ({
  householdId: null,
  householdName: null,
  memberIds: [],
  memberNames: {},
  memberPersons: {},
  displayName: null,
  pendingInviteId: null,
  syncError: null,
  setHouseholdId: (householdId) => set({ householdId }),
  setHousehold: ({ memberIds, name, memberNames, memberPersons }) =>
    set({ memberIds, householdName: name, memberNames, memberPersons }),
  setDisplayName: (displayName) => set({ displayName }),
  setPendingInviteId: (pendingInviteId) => set({ pendingInviteId }),
  setSyncError: (syncError) => set({ syncError }),
}));
