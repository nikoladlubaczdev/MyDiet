import type { WeightUnit } from "@/shared/types/recipe";
import type { ProductCategoryId } from "../data/productCategories";

export type ShoppingItemUnit = WeightUnit | "szt";

export interface ShoppingListItem {
  id: string;
  product: string;
  weight: number;
  unit: ShoppingItemUnit;
  isChecked: boolean;
  categoryId?: ProductCategoryId;
  sourceMeals?: string[];
  isManual?: boolean;
}

export interface ShoppingList {
  id: string;
  name: string;
  dates: string[];
  items: ShoppingListItem[];
  createdAt: string;
}
