type Child = { slug: string; name: string };
export type Category = Child & { children: Child[] };

// Категории хранятся в базе и меняются в админке. Здесь порядок разделов в меню и названия подкатегорий.
const sections: Record<string, [slug: string, name: string][]> = {
  protein: [["whey", "Сывороточный"], ["isolate", "Изолят"], ["hydro", "Гидролизат"], ["casein", "Казеин"], ["plant", "Растительный"], ["blends", "Многокомпонентный"]],
  gainers: [["mass", "Для набора массы"]],
  bcaa: [["classic", "Классические"], ["electrolytes", "С электролитами"]],
  creatine: [["monohydrate", "Моногидрат"], ["complexes", "Другие формы и комплексы"]],
  amino: [["eaa", "EAA"], ["single", "Отдельные аминокислоты"], ["complexes", "Аминокислотные комплексы"]],
  donors: [["arginine", "Аргинин и AAKG"]],
  carnitine: [["acetyl", "Ацетил L-карнитин"]],
  preworkout: [],
  weight: [["complexes", "Комплексы"]],
  energy: [["stimulants", "Кофеин и гуарана"], ["gels", "Энергетические гели"]],
  hydration: [["isotonic", "Изотоники и электролиты"]],
  vitamins: [["complexes", "Витамины и комплексы"], ["minerals", "Минералы"], ["omega", "Омега-3"]],
  joints: [["collagen", "Коллаген"], ["complexes", "Комплексы для суставов"]],
  wellness: [["daily", "Добавки для здоровья"], ["botanicals", "Растительные экстракты"]],
  testosterone: [],
  peptides: [],
  other: [],
};
const order = Object.keys(sections);

/** Известные разделы идут в порядке `sections`, созданные в админке — после них по алфавиту. */
export function buildCategoryTree(rows: Child[]): Category[] {
  const rank = (slug: string) => order.includes(slug) ? order.indexOf(slug) : order.length;
  return rows
    .map(({ slug, name }) => ({ slug, name, children: (sections[slug] ?? []).map(([childSlug, childName]) => ({ slug: childSlug, name: childName })) }))
    .sort((a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name, "ru"));
}

export function categoryHref(category: string, subcategory?: string | null) {
  return `/catalog/${category}${subcategory ? `/${subcategory}` : ""}`;
}
