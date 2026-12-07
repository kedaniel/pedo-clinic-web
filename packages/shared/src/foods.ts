// The first-foods checklist (docs/rules/medicines.md 8) and the food allergen pick list (medicines.md 6) share
// one fixed list, so the web, mobile and API agree on codes and names.

export const FOODS = [
  { code: "egg", en: "Egg", ar: "البيض" },
  { code: "peanut", en: "Peanut", ar: "الفول السوداني" },
  { code: "cow-milk", en: "Cow's milk", ar: "لبن البقر" },
  { code: "fish", en: "Fish", ar: "السمك" },
  { code: "wheat", en: "Wheat", ar: "القمح" },
  { code: "sesame", en: "Sesame (tahini)", ar: "السمسم (الطحينة)" },
  { code: "soy", en: "Soy", ar: "الصويا" },
  { code: "tree-nuts", en: "Tree nuts", ar: "المكسرات" },
  { code: "shellfish", en: "Shellfish", ar: "المأكولات البحرية القشرية" },
] as const;

export type FoodCode = (typeof FOODS)[number]["code"];

export const FOOD_CODES = FOODS.map((f) => f.code) as [FoodCode, ...FoodCode[]];
