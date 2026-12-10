import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { PlanSide } from '../hooks/useOwnPlanSide';
import type { IngredientRow, MacroTotals, MealGroup, MealSlotGroup } from '../utils/mealGroups';

interface DayIngredientsTableProps {
  slots: MealSlotGroup[];
  sides: PlanSide[];
  nameFor: (side: PlanSide) => string;
}

const formatAmount = (amount: number | undefined, unit: string) =>
  amount === undefined ? '—' : `${Math.round(amount)} ${unit}`;

/** Only a shared meal is compared: both people must have the value and the rounded values must match. */
const isDifferent = (values: (number | undefined)[]) => {
  const rounded = values.map((value) => (value === undefined ? null : Math.round(value)));
  return rounded.some((value) => value === null) || new Set(rounded).size > 1;
};

const MACRO_ROWS: { label: string; unit: string; read: (macros: MacroTotals) => number }[] = [
  { label: 'Kalorie', unit: 'kcal', read: (macros) => macros.kcal },
  { label: 'Białko', unit: 'g', read: (macros) => macros.protein },
  { label: 'Tłuszcze', unit: 'g', read: (macros) => macros.fat },
  { label: 'Węglowodany', unit: 'g', read: (macros) => macros.carbs },
];

function CellValue({ value, highlight }: { value: string; highlight: boolean }) {
  return (
    <Text
      className={`rounded px-1 text-center text-xs ${
        highlight ? 'bg-amber-200 font-bold text-amber-900' : 'text-slate-700'
      }`}
    >
      {value}
    </Text>
  );
}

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
  const [isRecipeVisible, setIsRecipeVisible] = useState(true);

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

      {group.rows.map((row: IngredientRow) => {
        const different = isShared && isDifferent(columns.map((side) => row.amounts[side]));
        return (
          <View key={row.key} className="flex-row items-center px-3 py-2">
            <Text className="flex-1 pr-2 text-sm text-slate-900">{row.product}</Text>
            {columns.map((side) => {
              const amount = row.amounts[side];
              return (
                <View key={side} className="w-16 items-center">
                  <CellValue
                    value={formatAmount(amount, row.unit)}
                    highlight={different && amount !== undefined}
                  />
                </View>
              );
            })}
          </View>
        );
      })}

      <View className="border-t border-amber-100 px-3 py-2">
        <Text className="mb-1 text-xs font-semibold uppercase text-slate-600">Makro</Text>
        {MACRO_ROWS.map(({ label, unit, read }) => {
          const values = columns.map((side) => {
            const macros = group.macros[side];
            return macros ? read(macros) : undefined;
          });
          const different = isShared && isDifferent(values);
          return (
            <View key={label} className="flex-row items-center py-1">
              <Text className="flex-1 pr-2 text-xs text-slate-700">{label}</Text>
              {values.map((value, index) => (
                <View key={columns[index]} className="w-16 items-center">
                  <CellValue
                    value={formatAmount(value, unit)}
                    highlight={different && value !== undefined}
                  />
                </View>
              ))}
            </View>
          );
        })}
      </View>

      <View className="border-t border-amber-100 px-3 py-2">
        <Pressable
          onPress={() => setIsRecipeVisible((visible) => !visible)}
          accessibilityRole="button"
          accessibilityState={{ expanded: isRecipeVisible }}
          accessibilityLabel={`${isRecipeVisible ? 'Ukryj' : 'Pokaż'} przygotowanie: ${group.recipeName}`}
          className="flex-row items-center justify-between py-1"
        >
          <Text className="text-xs font-semibold uppercase text-slate-600">Przygotowanie</Text>
          <Text className="text-xs font-semibold text-amber-700">{isRecipeVisible ? 'Ukryj' : 'Pokaż'}</Text>
        </Pressable>

        {isRecipeVisible && (
          <View className="mt-1">
            {group.instructions.map((step, index) => (
              <Text key={index} className="mt-1 text-sm text-slate-800">
                {index + 1}. {step}
              </Text>
            ))}
            {group.tips.map((tip, index) => (
              <Text key={`tip-${index}`} className="mt-2 text-xs italic text-slate-600">
                Wskazówka: {tip}
              </Text>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

export function DayIngredientsTable({ slots, sides, nameFor }: DayIngredientsTableProps) {
  if (slots.length === 0) {
    return null;
  }

  return (
    <View className="mx-2 mt-4 rounded-lg border border-amber-200 bg-white p-3">
      <Text className="text-base font-bold text-amber-900">Składniki i makra na dzień</Text>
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
