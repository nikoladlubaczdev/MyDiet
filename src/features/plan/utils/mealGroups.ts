import { getRecipeVariant, type PersonId, type Recipe, type WeightUnit } from '@/shared/types/recipe';
import { normalizeProductName } from '@/shared/utils/normalizeProductName';
import type { PlanSide } from '../hooks/useOwnPlanSide';
import type { DayPlan } from '../stores/usePlanStore';

export const MEAL_SLOTS = ['Śniadanie', 'II Śniadanie', 'Obiad', 'Podwieczorek', 'Kolacja'];

export interface IngredientRow {
  key: string;
  product: string;
  unit: WeightUnit;
  // Ilość dla każdej osoby, która je ten przepis (z uwzględnieniem porcji).
  amounts: Partial<Record<PlanSide, number>>;
}

// Makra jednej porcji przepisu pomnożone przez liczbę porcji. Te same pola co kafelki podsumowania.
export interface MacroTotals {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface MealGroup {
  recipeId: string;
  recipeName: string;
  // Kto je ten przepis w tym slocie. Dwie osoby oznaczają posiłek wspólny.
  eatenBy: PlanSide[];
  rows: IngredientRow[];
  macros: Partial<Record<PlanSide, MacroTotals>>;
  instructions: string[];
  tips: string[];
}

export interface MealSlotGroup {
  slot: string;
  groups: MealGroup[];
}

interface PendingGroup {
  recipeName: string;
  eatenBy: PlanSide[];
  rowsByKey: Map<string, IngredientRow>;
  macros: Partial<Record<PlanSide, MacroTotals>>;
  instructions: string[];
  tips: string[];
}

const byProduct = (a: IngredientRow, b: IngredientRow) => a.product.localeCompare(b.product, 'pl');

/**
 * Groups the day's meals by slot, then by recipe. When both people eat the same
 * recipe in the same slot, it becomes one group with an amount for each of them.
 */
export function buildMealSlotGroups(
  dayPlan: DayPlan | undefined,
  sides: PlanSide[],
  personFor: (side: PlanSide) => PersonId,
  recipes: Recipe[]
): MealSlotGroup[] {
  return MEAL_SLOTS.map((slot) => {
    const pending = new Map<string, PendingGroup>();

    sides.forEach((side) => {
      const meal = dayPlan?.[side]?.[slot];
      if (!meal) {
        return;
      }

      const recipe = recipes.find((item) => item.id === meal.recipeId);
      const variant = recipe ? getRecipeVariant(recipe, personFor(side)) : undefined;
      if (!recipe || !variant) {
        return;
      }

      const group = pending.get(recipe.id) ?? {
        recipeName: recipe.name,
        eatenBy: [],
        rowsByKey: new Map<string, IngredientRow>(),
        macros: {},
        instructions: recipe.instructions,
        tips: recipe.tips ?? [],
      };
      group.eatenBy.push(side);
      group.macros[side] = {
        kcal: variant.macros.K * meal.servings,
        protein: variant.macros.B * meal.servings,
        fat: variant.macros.T * meal.servings,
        carbs: (variant.macros.WP + variant.macros.WW) * meal.servings,
      };

      variant.ingredients.forEach((ingredient) => {
        const key = `${normalizeProductName(ingredient.product)}-${ingredient.unit}`;
        const row = group.rowsByKey.get(key) ?? {
          key,
          product: ingredient.product,
          unit: ingredient.unit,
          amounts: {},
        };
        row.amounts[side] = (row.amounts[side] ?? 0) + ingredient.weight * meal.servings;
        group.rowsByKey.set(key, row);
      });
      pending.set(recipe.id, group);
    });

    const groups: MealGroup[] = [...pending.entries()].map(([recipeId, group]) => ({
      recipeId,
      recipeName: group.recipeName,
      eatenBy: group.eatenBy,
      rows: [...group.rowsByKey.values()].sort(byProduct),
      macros: group.macros,
      instructions: group.instructions,
      tips: group.tips,
    }));

    return { slot, groups };
  }).filter((slotGroup) => slotGroup.groups.length > 0);
}
