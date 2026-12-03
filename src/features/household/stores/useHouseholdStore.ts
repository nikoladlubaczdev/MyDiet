import { create } from 'zustand';

interface HouseholdStore {
  householdId: string | null;
  householdName: string | null;
  memberIds: string[];
  memberNames: Record<string, string | null>;
  displayName: string | null;
  pendingInviteId: string | null;
  syncError: string | null;
  setHouseholdId: (householdId: string | null) => void;
  setHousehold: (household: { memberIds: string[]; name: string | null; memberNames: Record<string, string | null> }) => void;
  setDisplayName: (displayName: string | null) => void;
  setPendingInviteId: (inviteId: string | null) => void;
  setSyncError: (message: string | null) => void;
}

export const useHouseholdStore = create<HouseholdStore>()((set) => ({
  householdId: null,
  householdName: null,
  memberIds: [],
  memberNames: {},
  displayName: null,
  pendingInviteId: null,
  syncError: null,
  setHouseholdId: (householdId) => set({ householdId }),
  setHousehold: ({ memberIds, name, memberNames }) => set({ memberIds, householdName: name, memberNames }),
  setDisplayName: (displayName) => set({ displayName }),
  setPendingInviteId: (pendingInviteId) => set({ pendingInviteId }),
  setSyncError: (syncError) => set({ syncError }),
}));
