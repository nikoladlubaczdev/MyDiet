import { Text, View } from 'react-native';
import { calculateTotals } from './DaySummary';
import { MealCard } from './MealCard';
import { usePlanStore } from '../stores/usePlanStore';
import { useOwnPlanSide } from '../hooks/useOwnPlanSide';
import { useRecipes } from '../../recipes/hooks/useRecipes';
import { getRecipeVariant, type PersonId, type Recipe } from '@/shared/types/recipe';
import { normalizeProductName } from '@/shared/utils/normalizeProductName';

const MEAL_TYPES = ['Śniadanie', 'II Śniadanie', 'Obiad', 'Podwieczorek', 'Kolacja'];

interface SplitViewProps {
  selectedDate: string;
  onAddRecipe?: (slot: string, person: 'you' | 'partner') => void;
}

interface RecipeComparison {
  yourDifferences: Record<string, 'product' | 'amount'>;
  partnerDifferences: Record<string, 'product' | 'amount'>;
}

function compareRecipes(
  yourRecipe: Recipe | undefined,
  partnerRecipe: Recipe | undefined,
  yourPersonId: PersonId,
  partnerPersonId: PersonId,
  yourServings: number,
  partnerServings: number
): RecipeComparison {
  const emptyComparison: RecipeComparison = {
    yourDifferences: {},
    partnerDifferences: {},
  };

  const yourVariant = yourRecipe && getRecipeVariant(yourRecipe, yourPersonId);
  const partnerVariant = partnerRecipe && getRecipeVariant(partnerRecipe, partnerPersonId);
  if (!yourVariant || !partnerVariant) {
    return emptyComparison;
  }

  const yourIngredients = new Map(
    yourVariant.ingredients.map((ingredient) => [
      normalizeProductName(ingredient.product),
      ingredient,
    ])
  );
  const partnerIngredients = new Map(
    partnerVariant.ingredients.map((ingredient) => [
      normalizeProductName(ingredient.product),
      ingredient,
    ])
  );
  const allProducts = new Set([...yourIngredients.keys(), ...partnerIngredients.keys()]);
  const sharedProductCount = [...yourIngredients.keys()].filter((product) =>
    partnerIngredients.has(product)
  ).length;
  const smallerRecipeSize = Math.min(yourIngredients.size, partnerIngredients.size);

  if (smallerRecipeSize === 0 || sharedProductCount / smallerRecipeSize < 0.5) {
    return emptyComparison;
  }

  const yourDifferences: Record<string, 'product' | 'amount'> = {};
  const partnerDifferences: Record<string, 'product' | 'amount'> = {};

  allProducts.forEach((product) => {
    const yourIngredient = yourIngredients.get(product);
    const partnerIngredient = partnerIngredients.get(product);

    if (!yourIngredient || !partnerIngredient) {
      if (yourIngredient) {
        yourDifferences[yourIngredient.product] = 'product';
      }
      if (partnerIngredient) {
        partnerDifferences[partnerIngredient.product] = 'product';
      }
      return;
    }

    const yourAmount = yourIngredient.weight * yourServings;
    const partnerAmount = partnerIngredient.weight * partnerServings;
    if (yourIngredient.unit !== partnerIngredient.unit || yourAmount !== partnerAmount) {
      yourDifferences[yourIngredient.product] = 'amount';
      partnerDifferences[partnerIngredient.product] = 'amount';
    }
  });

  return {
    yourDifferences,
    partnerDifferences,
  };
}

export function SplitView({ selectedDate, onAddRecipe }: SplitViewProps) {
  const dayPlan = usePlanStore((state) => state.plan[selectedDate]);
  const { recipes } = useRecipes();
  const { sides, nameFor, personFor } = useOwnPlanSide();
  const yourPersonId = personFor('you');
  const partnerPersonId = personFor('partner');
  const yourTotals = calculateTotals(dayPlan?.you, yourPersonId, recipes);
  const partnerTotals = calculateTotals(dayPlan?.partner, partnerPersonId, recipes);
  const totalsBySide = { you: yourTotals, partner: partnerTotals };

  return (
    <View className="gap-2 px-2 py-4">
      <View className="flex-row gap-2">
        {sides.map((side) => (
          <Text key={side} className="flex-1 px-2 text-center text-base font-bold text-amber-900">
            {nameFor(side).toUpperCase()}
            {onAddRecipe && (
              <Text className="text-xs font-normal text-slate-500"> · {Math.round(totalsBySide[side].kcal)} kcal</Text>
            )}
          </Text>
        ))}
      </View>

      {MEAL_TYPES.map((mealType) => {
        const yourMeal = dayPlan?.you?.[mealType];
        const partnerMeal = dayPlan?.partner?.[mealType];
        const isSharedRecipe = Boolean(
          yourMeal && partnerMeal && yourMeal.recipeId === partnerMeal.recipeId
        );
        const yourRecipe = recipes.find((recipe) => recipe.id === yourMeal?.recipeId);
        const partnerRecipe = recipes.find((recipe) => recipe.id === partnerMeal?.recipeId);
        const comparison = compareRecipes(
          yourRecipe,
          partnerRecipe,
          yourPersonId,
          partnerPersonId,
          yourMeal?.servings ?? 1,
          partnerMeal?.servings ?? 1
        );

        return (
          <View key={mealType}>
            <View className="mb-1 flex-row gap-2">
            {sides.map((side) => (
              <Text key={side} className="flex-1 px-2 text-center text-xs font-semibold text-slate-600">
                {mealType}
              </Text>
            ))}
          </View>

          <View className="flex-row items-stretch gap-2">
            {sides.map((side) => (
              <View key={side} className="flex-1">
                <MealCard
                  key={selectedDate}
                  date={selectedDate}
                  person={side}
                  mealSlot={mealType}
                  readonly={!onAddRecipe}
                  isSharedRecipe={isSharedRecipe}
                  ingredientDifferences={side === 'you' ? comparison.yourDifferences : comparison.partnerDifferences}
                  onAddRecipe={onAddRecipe ? () => onAddRecipe(mealType, side) : undefined}
                />
              </View>
            ))}
          </View>
          </View>
        );
      })}
    </View>
  );
}
