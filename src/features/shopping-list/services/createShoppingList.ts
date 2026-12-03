import type { DayPlan } from '@/features/plan/stores/usePlanStore';
import { getRecipeVariant, type PersonId, type Recipe, type WeightUnit } from '@/shared/types/recipe';
import { normalizeProductName } from '@/shared/utils/normalizeProductName';
import type { ShoppingListItem } from '../types/shoppingList';

interface AggregatedItem {
  product: string;
  weight: number;
  unit: WeightUnit;
  sourceMeals: string[];
}

const formatSourceDate = (dateKey: string) => {
  const [, month, day] = dateKey.split('-');
  return `${day}.${month}`;
};

export function createShoppingListItems(
  plan: Record<string, DayPlan>,
  dates: string[],
  recipes: Recipe[],
  personBySide: Record<string, PersonId>
): ShoppingListItem[] {
  const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const aggregatedItems = new Map<string, AggregatedItem>();

  dates.forEach((date) => {
    const dayPlan = plan[date];
    if (!dayPlan) {
      return;
    }

    (Object.entries(dayPlan) as [string, DayPlan[string]][]).forEach(([side, personPlan]) => {
      const personId = personBySide[side];
      if (!personId) {
        return;
      }

      Object.entries(personPlan).forEach(([mealSlot, meal]) => {
        if (!meal) {
          return;
        }

        const recipe = recipesById.get(meal.recipeId);
        const variant = recipe ? getRecipeVariant(recipe, personId) : undefined;
        if (!variant || !recipe) {
          return;
        }

        const sourceMeal = `${formatSourceDate(date)} · ${mealSlot} · ${recipe.name}`;

        variant.ingredients.forEach((ingredient) => {
          const normalizedProduct = normalizeProductName(ingredient.product);
          const itemId = `${normalizedProduct}-${ingredient.unit}`;
          const existingItem = aggregatedItems.get(itemId);
          const weight = ingredient.weight * meal.servings;

          aggregatedItems.set(itemId, {
            product: existingItem?.product ?? ingredient.product,
            weight: (existingItem?.weight ?? 0) + weight,
            unit: ingredient.unit,
            sourceMeals: existingItem?.sourceMeals.includes(sourceMeal)
              ? existingItem.sourceMeals
              : [...(existingItem?.sourceMeals ?? []), sourceMeal],
          });
        });
      });
    });
  });

  return [...aggregatedItems.entries()]
    .map(([id, item]) => ({
      id,
      ...item,
      isChecked: false,
    }))
    .sort((firstItem, secondItem) =>
      firstItem.product.localeCompare(secondItem.product, 'pl')
    );
}
