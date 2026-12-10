export type MealCategory = 'ś' | 'o' | 'k' | 'p' | 'sm';

export type WeightUnit = 'g' | 'ml';

export interface Ingredient {
  product: string;
  weight: number;
  unit: WeightUnit;
  hint?: string; // np. "0.5 x Szklanka", "2 x Łyżka"
}

export interface Macros {
  K: number; // kalorie
  B: number; // białko
  T: number; // tłuszcze
  WP: number; // węglowodany proste
  F: number; // włókno
  WW: number; // węglowodany złożone
}

export type PersonId = 'nikola' | 'bartek';

export interface Person {
  id: PersonId;
  name: string;
}

export interface RecipeVariant {
  ingredients: Ingredient[];
  macros: Macros;
  // Skąd pochodzi posiłek: dzień tygodnia + lista, np. ["Wt V"] (dzień 2, lista V).
  sources?: string[];
}

export interface Recipe {
  id: string;
  name: string;
  categories: MealCategory[];
  instructions: string[]; // kroki przygotowania
  tips?: string[];
  prepTimeMinutes: number; // w minutach
  // Wariant per osoba; brak wpisu oznacza, że przepis nie jest dla tej osoby.
  variants: Partial<Record<PersonId, RecipeVariant>>;
}

export function getRecipeVariant(recipe: Recipe, personId: PersonId): RecipeVariant | undefined {
  return recipe.variants[personId];
}
