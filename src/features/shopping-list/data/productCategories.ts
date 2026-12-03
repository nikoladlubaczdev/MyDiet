import { normalizeProductName } from "@/shared/utils/normalizeProductName";

export const PRODUCT_CATEGORIES = [
  { id: "vegetables", label: "Warzywa", icon: "🥕" },
  { id: "fruits", label: "Owoce", icon: "🍎" },
  { id: "grains", label: "Zboża i pieczywo", icon: "🌾" },
  { id: "dairy", label: "Nabiał i jaja", icon: "🥛" },
  { id: "meatFish", label: "Mięso i ryby", icon: "🍗" },
  { id: "fats", label: "Tłuszcze i oleje", icon: "🫒" },
  { id: "spices", label: "Przyprawy i dodatki", icon: "🧂" },
  { id: "legumesNuts", label: "Strączki i orzechy", icon: "🥜" },
  { id: "household", label: "Chemia i dom", icon: "🧴" },
  { id: "other", label: "Inne", icon: "📦" },
] as const;

export type ProductCategoryId = (typeof PRODUCT_CATEGORIES)[number]["id"];

const PRODUCTS_BY_CATEGORY: Record<ProductCategoryId, string[]> = {
  vegetables: [
    "Bazylia (świeża)",
    "Brokuły, mrożone",
    "Buraki, gotowane w wodzie",
    "Cebula dymka",
    "Cukinia",
    "Czosnek",
    "Dynia",
    "Kiełki brokuła",
    "Kukurydza, konserwowa",
    "Kurki",
    "Marchew",
    "Ogórek",
    "Papryka czerwona",
    "Pieczarka uprawna, świeża",
    "Pietruszka, liście",
    "Pomidor",
    "Pomidory koktajlowe",
    "Roszponka",
    "Rukola",
    "Rzodkiewka",
    "Szpinak",
    "Ziemniaki",
  ],
  fruits: [
    "Awokado",
    "Banan",
    "Borówki amerykańskie",
    "Brzoskwinia",
    "Cytryna",
    "Figi świeże",
    "Maliny",
    "Mango, mrożone",
    "Śliwki",
  ],
  grains: [
    "Bajgiel pełnoziarnisty",
    "Bułka mleczna, Lidl",
    "Bułki grahamki",
    "Chleb graham",
    "Kasza jęczmienna, pęczak",
    "Makaron penne (pełnoziarnisty)",
    "Makaron spaghetti pełnoziarnisty",
    "Mąka owsiana (pełnoziarnista)",
    "Płatki owsiane",
    "Ryż basmati",
    "Tortilla pełnoziarnista",
  ],
  dairy: [
    "Jaja kurze całe",
    "Jogurt naturalny",
    "Jogurt naturalny - Skyr",
    "Masło ekstra",
    "Mleko spożywcze, 1,5 % tłuszczu",
    "Napój migdałowy",
    "Pudding high protein, czekoladowy, Pilos",
    "Ser twarogowy tłusty",
    "Ser, feta",
    "Ser, mozzarella (bez laktozy)",
    "Ser, parmezan",
    "Serek naturalny do smarowania (lekki)",
    "Skyr waniliowy, Piątnica",
    "Twarożek domowy grani, Piątnica",
  ],
  meatFish: [
    "Krewetki",
    "Mięso z piersi kurczaka, bez skóry",
    "Szynka z indyka",
    "Wołowina, rozbratel",
    "Łosoś, wędzony",
  ],
  fats: [
    "Majonez wegański Go Vege",
    "Mleczko kokosowe (12%)",
    "Oliwa z oliwek",
  ],
  spices: [
    "Budyń w proszku",
    "Bulion warzywny (domowy)",
    "Cynamon",
    "Ekstrakt waniliowy (bez alkoholu)",
    "Erytrol / Erytrytol",
    "Kakao 16%, proszek",
    "Ketchup sycylijski keto, Roleski",
    "Koncentrat pomidorowy, 30%",
    "Musztarda",
    "Oliwki czarne",
    "Pesto zielone z bazylii",
    "Proszek do pieczenia",
    "Suszone pomidory",
    "Syrop klonowy",
  ],
  legumesNuts: [
    "Dynia, pestki, łuskane",
    "Len, nasiona",
    "Masło orzechowe",
    "Migdały w płatkach",
    "Nasiona chia",
    "Orzechy włoskie",
    "Sezam, nasiona",
  ],
  household: [],
  other: ["Czekolada gorzka", "Odżywka białkowa - izolat", "Woda"],
};

const categoryByProduct = new Map<string, ProductCategoryId>(
  (Object.keys(PRODUCTS_BY_CATEGORY) as ProductCategoryId[]).flatMap(
    (categoryId) =>
      PRODUCTS_BY_CATEGORY[categoryId].map(
        (product) => [normalizeProductName(product), categoryId] as const,
      ),
  ),
);

function getDefaultProductCategoryId(product: string): ProductCategoryId {
  return categoryByProduct.get(normalizeProductName(product)) ?? "other";
}

export function getProductCategory(item: {
  product: string;
  categoryId?: ProductCategoryId;
}): (typeof PRODUCT_CATEGORIES)[number] {
  const categoryId =
    item.categoryId ?? getDefaultProductCategoryId(item.product);
  return PRODUCT_CATEGORIES.find((category) => category.id === categoryId)!;
}

export function getProductCategoryOrder(item: {
  product: string;
  categoryId?: ProductCategoryId;
}): number {
  return PRODUCT_CATEGORIES.indexOf(getProductCategory(item));
}
