import type { DayPlan } from '../../plan/stores/usePlanStore';
import type { ShoppingList } from '../../shopping-list/types/shoppingList';

const SIDES = ['you', 'partner'] as const;

// Returns the day keys (YYYY-MM-DD) where any meal slot changed: added, replaced or removed.
export function changedMealDates(
  previous: Record<string, DayPlan>,
  next: Record<string, DayPlan>
): string[] {
  const changed: string[] = [];
  const dates = new Set([...Object.keys(previous), ...Object.keys(next)]);
  for (const date of dates) {
    let dayChanged = false;
    for (const side of SIDES) {
      const before = previous[date]?.[side] ?? {};
      const after = next[date]?.[side] ?? {};
      const slots = new Set([...Object.keys(before), ...Object.keys(after)]);
      for (const slot of slots) {
        const a = before[slot as keyof typeof before] ?? null;
        const b = after[slot as keyof typeof after] ?? null;
        if (JSON.stringify(a) !== JSON.stringify(b)) {
          dayChanged = true;
        }
      }
    }
    if (dayChanged) changed.push(date);
  }
  return changed.sort();
}

export interface ShoppingChanges {
  newListIds: string[];
  editedListIds: string[];
  newItemIds: string[];
  checkedItemIds: string[];
  uncheckedItemIds: string[];
}

// Diffs shopping lists by id. Items of brand-new lists are not reported separately,
// so creating a list gives one notification, not one per product.
export function diffShoppingLists(previous: ShoppingList[], next: ShoppingList[]): ShoppingChanges {
  const previousListIds = new Set(previous.map((list) => list.id));
  // Item ids are derived from product and unit, so the same id can appear in several lists.
  const previousItems = new Map(
    previous.flatMap((list) =>
      list.items.map((item) => [`${list.id}:${item.id}`, item] as const)
    )
  );

  const changes: ShoppingChanges = {
    newListIds: [],
    editedListIds: [],
    newItemIds: [],
    checkedItemIds: [],
    uncheckedItemIds: [],
  };

  for (const list of next) {
    if (!previousListIds.has(list.id)) {
      changes.newListIds.push(list.id);
      continue;
    }
    let edited = false;
    for (const item of list.items) {
      const before = previousItems.get(`${list.id}:${item.id}`);
      if (!before) {
        changes.newItemIds.push(item.id);
        edited = true;
      } else if (before.isChecked !== item.isChecked) {
        (item.isChecked ? changes.checkedItemIds : changes.uncheckedItemIds).push(item.id);
        edited = true;
      }
    }
    if (edited) changes.editedListIds.push(list.id);
  }
  return changes;
}

