import { create } from 'zustand';

interface ShoppingNavStore {
  selectedListId: string | null;
  setSelectedListId: (listId: string | null) => void;
}

export const useShoppingNavStore = create<ShoppingNavStore>()((set) => ({
  selectedListId: null,
  setSelectedListId: (listId) => set({ selectedListId: listId }),
}));
