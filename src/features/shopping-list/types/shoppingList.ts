import type { WeightUnit } from "@/shared/types/recipe";
import type { ProductCategoryId } from "../data/productCategories";

export interface ShoppingListItem {
  id: string;
  product: string;
  weight: number;
  unit: WeightUnit;
  isChecked: boolean;
  categoryId?: ProductCategoryId;
  sourceMeals?: string[];
}

export interface ShoppingList {
  id: string;
  name: string;
  dates: string[];
  items: ShoppingListItem[];
  createdAt: string;
}
