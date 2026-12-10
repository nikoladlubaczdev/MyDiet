import { getRecipeVariant, type PersonId, type Recipe, type WeightUnit } from '@/shared/types/recipe';
import { normalizeProductName } from '@/shared/utils/normalizeProductName';
import type { PlanSide } from '../hooks/useOwnPlanSide';
import type { DayPlan } from '../stores/usePlanStore';

export interface DayIngredientRow {
  key: string;
  product: string;
  unit: WeightUnit;
  // Ilość dla każdej strony planu (suma z całego dnia, z uwzględnieniem porcji).
  amounts: Partial<Record<PlanSide, number>>;
}

/**
 * Sums every ingredient of the day per side. A meal eaten by both people
 * (same recipe in the same slot) contributes to both sides of the same row,
 * so it appears once in the table.
 */
export function aggregateDayIngredients(
  dayPlan: DayPlan | undefined,
  sides: PlanSide[],
  personFor: (side: PlanSide) => PersonId,
  recipes: Recipe[]
): DayIngredientRow[] {
  const rows = new Map<string, DayIngredientRow>();

  sides.forEach((side) => {
    const personId = personFor(side);

    Object.values(dayPlan?.[side] ?? {}).forEach((meal) => {
      if (!meal) {
        return;
      }

      const recipe = recipes.find((item) => item.id === meal.recipeId);
      const variant = recipe ? getRecipeVariant(recipe, personId) : undefined;
      if (!variant) {
        return;
      }

      variant.ingredients.forEach((ingredient) => {
        const key = `${normalizeProductName(ingredient.product)}-${ingredient.unit}`;
        const row = rows.get(key) ?? {
          key,
          product: ingredient.product,
          unit: ingredient.unit,
          amounts: {},
        };
        row.amounts[side] = (row.amounts[side] ?? 0) + ingredient.weight * meal.servings;
        rows.set(key, row);
      });
    });
  });

  return [...rows.values()].sort((a, b) => a.product.localeCompare(b.product, 'pl'));
}
