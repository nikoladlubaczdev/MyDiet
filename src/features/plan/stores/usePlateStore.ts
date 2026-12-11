import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PlateStoreState {
  // Key: date|slot|recipeId|product. Present with `true` when the product is crossed off.
  // Kept on this device only; it is not synced with the household.
  checked: Record<string, boolean>;
  toggle: (key: string) => void;
}

export const usePlateStore = create<PlateStoreState>()(
  persist(
    (set) => ({
      checked: {},

      toggle: (key) => {
        set((state) => {
          const next = { ...state.checked };
          if (next[key]) {
            delete next[key];
          } else {
            next[key] = true;
          }
          return { checked: next };
        });
      },
    }),
    {
      name: 'plate-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
