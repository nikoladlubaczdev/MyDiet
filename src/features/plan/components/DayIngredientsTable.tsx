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
        highlight ? 'bg-amber-200 font-bold text-amber-900' : 'text-slate-800'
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
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <Pressable
      onPress={() => setIsExpanded((expanded) => !expanded)}
      accessibilityRole="button"
      accessibilityState={{ expanded: isExpanded }}
      accessibilityLabel={`${isExpanded ? 'Zwiń' : 'Rozwiń'} przepis: ${group.recipeName}`}
      className="mt-2 rounded-lg border border-amber-100 bg-amber-50/50"
    >
      <View className="flex-row items-center justify-between border-b border-amber-100 px-3 py-1.5">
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
          <View key={row.key} className="flex-row items-center px-3 py-1.5">
            <Text className="flex-1 pr-2 text-sm text-slate-800">{row.product}</Text>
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

      {isExpanded && (
        <>
          <View className="border-t border-l-4 border-t-amber-100 border-l-emerald-400 bg-emerald-50 px-3 py-1.5">
            <Text className="mb-1 text-xs font-bold uppercase text-emerald-800">Przygotowanie</Text>
            {group.instructions.map((step, index) => (
              <Text key={index} className="mt-1 text-sm text-slate-800">
                {index + 1}. {step}
              </Text>
            ))}
            {group.tips.map((tip, index) => (
              <Text key={`tip-${index}`} className="mt-2 text-xs italic text-slate-800">
                Wskazówka: {tip}
              </Text>
            ))}
          </View>

          <View className="border-t border-amber-100">
            <View className="flex-row items-center border-b border-amber-100 px-3 py-1">
              <Text className="flex-1 text-xs font-semibold uppercase text-slate-600">Makro</Text>
              {columns.map((side) => (
                <Text key={side} className="w-16 text-center text-sm font-bold text-amber-900">
                  {nameFor(side).charAt(0).toUpperCase()}
                </Text>
              ))}
            </View>
            {MACRO_ROWS.map(({ label, unit, read }) => (
              <View key={label} className="flex-row items-center px-3 py-1.5">
                <Text className="flex-1 pr-2 text-sm text-slate-800">{label}</Text>
                {columns.map((side) => {
                  const macros = group.macros[side];
                  return (
                    <View key={side} className="w-16 items-center">
                      <CellValue value={formatAmount(macros ? read(macros) : undefined, unit)} highlight={false} />
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </>
      )}
    </Pressable>
  );
}

export function DayIngredientsTable({ slots, sides, nameFor }: DayIngredientsTableProps) {
  if (slots.length === 0) {
    return null;
  }

  return (
    <View className="mx-2 mt-4 rounded-lg border border-amber-200 bg-white p-3">
      {slots.map(({ slot, groups }) => (
        <View key={slot} className="mt-2">
          <Text className="py-1 text-center text-sm font-bold uppercase tracking-wide text-amber-700">{slot}</Text>
          {groups.map((group) => (
            <RecipeTable key={group.recipeId} group={group} sides={sides} nameFor={nameFor} />
          ))}
        </View>
      ))}
    </View>
  );
}
