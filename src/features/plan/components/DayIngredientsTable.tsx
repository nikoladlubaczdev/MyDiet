import { Text, View } from 'react-native';
import type { PlanSide } from '../hooks/useOwnPlanSide';
import type { IngredientRow, MealGroup, MealSlotGroup } from '../utils/mealGroups';

interface DayIngredientsTableProps {
  slots: MealSlotGroup[];
  sides: PlanSide[];
  nameFor: (side: PlanSide) => string;
}

const formatAmount = (amount: number | undefined, unit: string) =>
  amount === undefined ? '—' : `${Math.round(amount)} ${unit}`;

/** Only a shared meal is compared: both people must have the product in the same rounded amount. */
const isDifferent = (row: IngredientRow, eaters: PlanSide[]) => {
  const values = eaters.map((side) => (row.amounts[side] === undefined ? null : Math.round(row.amounts[side]!)));
  return values.some((value) => value === null) || new Set(values).size > 1;
};

function RecipeTable({
  group,
  sides,
  nameFor,
}: {
  group: MealGroup;
  sides: PlanSide[];
  nameFor: (side: PlanSide) => string;
}) {
  const columns = sides.filter((side) => group.eatenBy.includes(side));
  const isShared = columns.length > 1;

  return (
    <View className="mt-3 rounded-lg border border-amber-100 bg-amber-50/50">
      <View className="flex-row items-center justify-between border-b border-amber-100 px-3 py-2">
        <Text className="flex-1 pr-2 text-sm font-bold text-amber-900">{group.recipeName}</Text>
        {isShared && <Text className="text-xs font-semibold text-emerald-700">wspólny</Text>}
      </View>

      <View className="flex-row items-center border-b border-amber-100 px-3 py-1">
        <Text className="flex-1 text-xs font-semibold uppercase text-slate-600">Produkt</Text>
        {columns.map((side) => (
          <Text key={side} className="w-16 text-center text-sm font-bold text-amber-900">
            {nameFor(side).charAt(0).toUpperCase()}
          </Text>
        ))}
      </View>

      {group.rows.map((row) => {
        const different = isShared && isDifferent(row, columns);
        return (
          <View key={row.key} className="flex-row items-center px-3 py-2">
            <Text className="flex-1 pr-2 text-sm text-slate-900">{row.product}</Text>
            {columns.map((side) => {
              const amount = row.amounts[side];
              const highlight = different && amount !== undefined;
              return (
                <View key={side} className="w-16 items-center">
                  <Text
                    className={`rounded px-1 text-center text-xs ${
                      highlight ? 'bg-amber-200 font-bold text-amber-900' : 'text-slate-700'
                    }`}
                  >
                    {formatAmount(amount, row.unit)}
                  </Text>
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

export function DayIngredientsTable({ slots, sides, nameFor }: DayIngredientsTableProps) {
  if (slots.length === 0) {
    return null;
  }

  return (
    <View className="mx-2 mt-4 rounded-lg border border-amber-200 bg-white p-3">
      <Text className="text-base font-bold text-amber-900">Składniki na dzień</Text>
      <Text className="mt-1 text-xs text-slate-500">
        Posiłki wspólne są scalone. Pogrubione wartości różnią się między osobami.
      </Text>

      {slots.map(({ slot, groups }) => (
        <View key={slot} className="mt-4">
          <Text className="text-sm font-semibold uppercase text-amber-700">{slot}</Text>
          {groups.map((group) => (
            <RecipeTable key={group.recipeId} group={group} sides={sides} nameFor={nameFor} />
          ))}
        </View>
      ))}
    </View>
  );
}
