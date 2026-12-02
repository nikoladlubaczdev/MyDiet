import { create } from 'zustand';

interface HouseholdStore {
  householdId: string | null;
  memberIds: string[];
  pendingInviteId: string | null;
  setHouseholdId: (householdId: string | null) => void;
  setMemberIds: (memberIds: string[]) => void;
  setPendingInviteId: (inviteId: string | null) => void;
}

export const useHouseholdStore = create<HouseholdStore>()((set) => ({
  householdId: null,
  memberIds: [],
  pendingInviteId: null,
  setHouseholdId: (householdId) => set({ householdId }),
  setMemberIds: (memberIds) => set({ memberIds }),
  setPendingInviteId: (pendingInviteId) => set({ pendingInviteId }),
}));
