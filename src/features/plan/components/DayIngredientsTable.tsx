import { Text, View } from 'react-native';
import type { PlanSide } from '../hooks/useOwnPlanSide';
import type { DayIngredientRow } from '../utils/aggregateDayIngredients';

interface DayIngredientsTableProps {
  rows: DayIngredientRow[];
  sides: PlanSide[];
  nameFor: (side: PlanSide) => string;
}

const formatAmount = (amount: number | undefined, unit: string) =>
  amount === undefined ? '—' : `${Math.round(amount)} ${unit}`;

/** Two people eat a product in the same amount only when both sides have it and the rounded amounts match. */
const isDifferent = (row: DayIngredientRow, sides: PlanSide[]) => {
  const values = sides.map((side) => (row.amounts[side] === undefined ? null : Math.round(row.amounts[side]!)));
  return values.some((value) => value === null) || new Set(values).size > 1;
};

export function DayIngredientsTable({ rows, sides, nameFor }: DayIngredientsTableProps) {
  if (rows.length === 0) {
    return null;
  }

  return (
    <View className="mx-2 mt-4 rounded-lg border border-amber-200 bg-white">
      <View className="border-b border-amber-200 px-3 py-3">
        <Text className="text-base font-bold text-amber-900">Składniki na dzień</Text>
        <Text className="mt-1 text-xs text-slate-500">Pogrubione i podświetlone wartości różnią się między osobami.</Text>
      </View>

      <View className="flex-row items-center border-b border-amber-100 px-3 py-2">
        <Text className="flex-1 text-xs font-semibold uppercase text-slate-600">Produkt</Text>
        {sides.map((side) => (
          <Text key={side} className="w-20 text-center text-sm font-bold text-amber-900">
            {nameFor(side).charAt(0).toUpperCase()}
          </Text>
        ))}
      </View>

      {rows.map((row) => {
        const different = isDifferent(row, sides);
        return (
          <View key={row.key} className="flex-row items-center border-b border-amber-100 px-3 py-2">
            <Text className="flex-1 pr-2 text-sm text-slate-900">{row.product}</Text>
            {sides.map((side) => {
              const amount = row.amounts[side];
              const highlight = different && amount !== undefined;
              return (
                <View key={side} className="w-20 items-center">
                  <Text
                    className={`rounded px-1 text-center text-sm ${
                      highlight ? 'bg-amber-100 font-bold text-amber-800' : 'text-slate-700'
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
