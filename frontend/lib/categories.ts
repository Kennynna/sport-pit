type Child = { slug: string; name: string };
export type Category = Child & { children: Child[] };

function category(slug: string, name: string, children: [string, string][] = []): Category {
  return { slug, name, children: children.map(([childSlug, childName]) => ({ slug: childSlug, name: childName })) };
}

export const categories = [
  category("protein", "Протеины", [["whey", "Сывороточный"], ["isolate", "Изолят"], ["hydro", "Гидролизат"], ["casein", "Казеин"], ["plant", "Растительный"], ["blends", "Многокомпонентный"]]),
  category("gainers", "Гейнеры", [["mass", "Для набора массы"]]),
  category("bcaa", "BCAA", [["classic", "Классические"], ["electrolytes", "С электролитами"]]),
  category("creatine", "Креатин", [["monohydrate", "Моногидрат"], ["complexes", "Другие формы и комплексы"]]),
  category("amino", "Аминокислоты", [["eaa", "EAA"], ["single", "Отдельные аминокислоты"], ["complexes", "Аминокислотные комплексы"]]),
  category("donors", "Донаторы азота", [["arginine", "Аргинин и AAKG"]]),
  category("carnitine", "L-карнитин", [["acetyl", "Ацетил L-карнитин"]]),
  category("preworkout", "Предтренировочные комплексы"),
  category("weight", "Жиросжигатели", [["complexes", "Комплексы"]]),
  category("energy", "Энергетики", [["stimulants", "Кофеин и гуарана"], ["gels", "Энергетические гели"]]),
  category("hydration", "Изотоники и углеводы", [["isotonic", "Изотоники и электролиты"]]),
  category("vitamins", "Витамины и минералы", [["complexes", "Витамины и комплексы"], ["minerals", "Минералы"], ["omega", "Омега-3"]]),
  category("joints", "Суставы и связки", [["collagen", "Коллаген"], ["complexes", "Комплексы для суставов"]]),
  category("wellness", "Здоровье и красота", [["daily", "Добавки для здоровья"], ["botanicals", "Растительные экстракты"]]),
  category("testosterone", "Тестобустеры"),
  category("peptides", "Пептиды"),
  category("other", "Другие добавки"),
];

export function categoryHref(category: string, subcategory?: string | null) {
  return `/catalog/${category}${subcategory ? `/${subcategory}` : ""}`;
}
