import { readFileSync, writeFileSync } from "node:fs";
import type { Product } from "../lib/products";
import type { BundleMap, GoalId, SlotId } from "../lib/recommendations";

type Candidate = Product & {
  servings?: number;
  inStock?: boolean;
  nutritionPerServing?: { protein?: number; sugars?: number; fat?: number };
};

type Rule = {
  category: string;
  types?: readonly string[];
  name?: RegExp;
  label: string;
  single?: RegExp;
  nutrition?: "lean" | "protein";
};

const wheyName = /whey|сывороточ|iso(?:late| advanced|tope|\b)|изолят|gold standard|концентрат|pro.?blend|protein complex|многокомпонент/i;
const whey = { category: "protein", types: ["whey", "isolate"], name: wheyName, label: "Сывороточный протеин" };
const isolateFirst = { ...whey, types: ["isolate", "whey", "blends"], nutrition: "lean" as const, label: "Изолят → сывороточный концентрат → многокомпонентный протеин" };
const casein = { category: "protein", types: ["casein"], name: /casein|казеин/i, label: "Казеиновый протеин" };
const creatine = {
  category: "creatine", types: ["monohydrate"], name: /monohydrate|моногидрат/i,
  single: /100\s*%|(?:monohydrate|моногидрат)(?:\s*micronized)?(?:\s*[/\d]|$)/i,
  label: "Креатин моногидрат",
};
const preworkout = {
  category: "preworkout", name: /pre[ -]?workout|предтрен|blood\s*&\s*guts|pump|r-weiler|skull crusher|scatterbrain|psychotic|shotgun|esp extreme|\babe\b/i,
  label: "Предтренировочный комплекс",
};
const gainer = { category: "gainers", types: ["mass"], name: /gainer|gainabolic|гейнер|\bmass\b/i, label: "Гейнер", nutrition: "protein" as const };

const goals: Record<GoalId, readonly [SlotId, Rule][]> = {
  "weight-loss": [["base", isolateFirst], ["casein", casein], ["creatine", creatine]],
  "muscle-gain": [["base", whey], ["creatine", creatine], ["preworkout", preworkout], ["casein", casein]],
  "mass-gain": [["base", gainer], ["creatine", creatine], ["whey", whey]],
};

function read<T>(name: string): T {
  return JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8")) as T;
}

const products = read<Candidate[]>("products");
const overrides = read<Partial<BundleMap>>("bundles-overrides");
const facts = read<{ caffeinatedPreworkout: { slugs: string[]; source: string; servings: number } }>("bundle-facts");
const verifiedPreworkouts = new Set(facts.caffeinatedPreworkout.slugs);
const bySlug = new Map(products.map((product) => [product.slug, product]));
const currency = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", minimumFractionDigits: 0 });
const disallowed = /proprietary\s*blend|matrix\s*blend|патентованн\w*\s+смес/i;
const combination = /\+|\bcomplex\b|\bblend\b|комплекс|матрица|transport|delivery|transportn/i;

function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function allowed(p: Candidate) {
  return ["protein", "gainers", "creatine", "preworkout"].includes(p.category)
    && positive(p.price) && !disallowed.test(p.title);
}

function servings(p: Candidate) {
  if (positive(p.servings)) return p.servings;
  if (verifiedPreworkouts.has(p.slug)) return facts.caffeinatedPreworkout.servings;
  const count = Number(p.title.match(/\b(\d+)\s*(?:serv(?:ings?)?|порц\w*)\b/i)?.[1]);
  return positive(count) ? count : undefined;
}

function grams(p: Candidate) {
  const size = p.attributes["Вес / объём"] ?? "";
  const match = size.match(/^(\d+(?:[.,]\d+)?)\s*(kg|кг|g|гр|г|lb|oz)$/i);
  if (!match || /\d\s*[xх×]\s*\d/i.test(p.title)) return undefined;
  const [amount, unit] = match.slice(1);
  const conversion: Record<string, number> = { kg: 1000, кг: 1000, g: 1, гр: 1, г: 1, lb: 453.59237, oz: 28.349523 };
  return Number(amount.replace(",", ".")) * conversion[unit.toLowerCase()];
}

function nutritionScore(p: Candidate, rule: Rule) {
  const nutrients = p.nutritionPerServing;
  if (rule.nutrition === "lean" && typeof nutrients?.sugars === "number" && typeof nutrients.fat === "number") {
    return nutrients.sugars + nutrients.fat;
  }
  if (rule.nutrition === "protein" && typeof nutrients?.protein === "number") return -nutrients.protein;
}

function candidateTier(p: Candidate, rule: Rule) {
  return [
    rule === whey ? 0 : (rule.types?.indexOf(p.subcategory ?? "") ?? 0),
    rule.single?.test(p.title) ? 0 : 1,
    p.inStock === true ? 0 : 1,
  ];
}

function compareTiers(a: number[], b: number[]) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function ranked(rule: Rule, used: Set<string>) {
  const eligible = products.filter((p) => allowed(p) && !used.has(p.slug) && p.category === rule.category
    && (!rule.types || rule.types.includes(p.subcategory ?? ""))
    && (!rule.name || rule.name.test(p.title))
    && (rule !== creatine || !combination.test(p.title))
    && (rule !== preworkout || verifiedPreworkouts.has(p.slug))
    && p.inStock !== false);
  eligible.sort((a, b) => Number(a.gender !== "U") - Number(b.gender !== "U")
    || compareTiers(candidateTier(a, rule), candidateTier(b, rule)));

  const groups: Candidate[][] = [];
  for (const p of eligible) {
    const current = groups.at(-1);
    if (current && (p.gender === "U") === (current[0].gender === "U")
      && compareTiers(candidateTier(p, rule), candidateTier(current[0], rule)) === 0) current.push(p);
    else groups.push([p]);
  }

  return groups.flatMap((group) => {
    const byPortion = group.every((p) => positive(servings(p)));
    const byWeight = !byPortion && group.every((p) => positive(grams(p)));
    const value = (p: Candidate) => p.price! / (byPortion ? servings(p)! : byWeight ? grams(p)! / 100 : 1);
    const center = median(group.map(value));
    const metric = byPortion ? "цена за порцию" : byWeight ? "цена за 100 г" : "розничная цена";
    const useNutrition = group.every((p) => nutritionScore(p, rule) !== undefined);
    group.sort((a, b) =>
      (useNutrition ? nutritionScore(a, rule)! - nutritionScore(b, rule)! : 0)
      || Math.abs(value(a) - center) - Math.abs(value(b) - center)
      || a.slug.localeCompare(b.slug, "ru"));
    return group.map((p) => ({
      product: p,
      reason: [
        rule.label,
        p.subcategory === "isolate" ? "изолят" : null,
        rule === creatine && rule.single?.test(p.title) ? "моногидрат указан в названии" : null,
        rule === preworkout && verifiedPreworkouts.has(p.slug) ? "кофеин, цитруллин и бета-аланин подтверждены производителем" : null,
        p.gender === "U" ? "универсальная позиция" : null,
        useNutrition ? "учтены данные о составе на порцию" : null,
        group.length > 1 ? `${metric} ближе к медиане среди равных` : "единственная позиция на этом уровне приоритета",
      ].filter(Boolean).join(", "),
    }));
  });
}

const report = [
  "# Отчёт по подбору комплексов",
  "",
  "Цены взяты из розничного каталога. В текущем прайсе нет БЖУ и остатков. Для сравнения использованы порции или масса упаковки, если данные сопоставимы для всей группы равного приоритета.",
  "",
  `В авторекомендации попадают предтренировочные комплексы с подтверждённым составом. Для текущих позиций источник — [DY Nutrition](${facts.caffeinatedPreworkout.source}).`,
  "",
];
const bundles = {} as BundleMap;

function describe(p: Candidate) {
  return `${p.title} (${currency.format(p.price!)})`;
}

for (const goal of Object.keys(goals) as GoalId[]) {
  const chosen: Partial<Record<SlotId, string>> = {};
  const used = new Set<string>();
  const missing: SlotId[] = [];
  let total = 0;
  let count = 0;
  report.push(`## ${goal}`, "", "| Слот | Товар | Доступные альтернативы | Причина выбора |", "| --- | --- | --- | --- |");

  for (const [slot, rule] of goals[goal]) {
    const auto = ranked(rule, used);
    const override = overrides[goal]?.[slot];
    const target = override ? bySlug.get(override) : auto[0]?.product;
    const product = target && allowed(target) && !used.has(target.slug) ? target : undefined;
    if (override || product) chosen[slot] = override ?? product!.slug;

    if (!product) missing.push(slot);
    else {
      used.add(product.slug);
      total += Math.round(product.price! * 100);
      count++;
    }

    const remaining = auto.map((row) => row.product).filter((p) => p.slug !== product?.slug && p.gender === (product?.gender ?? p.gender));
    const alternatives: Candidate[] = [];
    for (const candidate of remaining) {
      if (candidate.attributes.Бренд === product?.attributes.Бренд || alternatives.some((p) => p.attributes.Бренд === candidate.attributes.Бренд)) continue;
      alternatives.push(candidate);
      if (alternatives.length === 2) break;
    }
    for (const candidate of remaining) {
      if (alternatives.length === 2) break;
      if (!alternatives.includes(candidate)) alternatives.push(candidate);
    }
    const reason = override ? (product ? "Ручной выбор" : "Ручная позиция недоступна") : auto[0]?.reason ?? "Нет подходящих товаров";
    report.push(`| ${slot} | ${product ? describe(product) : "—"} | ${alternatives.map(describe).join("<br>") || "Нет"} | ${reason} |`);
  }

  bundles[goal] = chosen;
  const visible = !missing.includes("base") && count >= 2;
  report.push("", `**Итого:** ${visible ? `${currency.format(total / 100)} за ${count} товара` : "комплекс скоро появится"}.`);
  if (missing.length) report.push(`**Без товара:** ${missing.join(", ")}.`);
  report.push("");
}

writeFileSync(new URL("../data/bundles.json", import.meta.url), JSON.stringify(bundles, null, 2) + "\n");
writeFileSync(new URL("../data/bundles-report.md", import.meta.url), report.join("\n"));
console.log("Комплексы и отчёт обновлены.");
