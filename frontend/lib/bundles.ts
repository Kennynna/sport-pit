import bundles from "@/data/bundles.json";
import facts from "@/data/bundle-facts.json";
import { getProductsBySlug } from "./catalog";
import type { Product } from "./products";
import type { Audience, BundleMap, Recommendation, Slot } from "./recommendations";

const choices: BundleMap = bundles;
const allowedCategories = new Set(["protein", "gainers", "creatine", "preworkout", "vitamins"]);
const caffeine = new Set(facts.caffeinatedPreworkout.slugs);

type BundleEntry = Slot & {
  number: string;
  product: Product & { price: number };
  caffeine: boolean;
};

export async function getBundle(audience: Audience, goal: Recommendation) {
  const products = await getProductsBySlug();
  const slots = choices[audience]?.[goal.id] ?? {};
  const entries: BundleEntry[] = [];
  const used = new Set<string>();

  for (const [index, slot] of goal.slots.entries()) {
    const slug = slots[slot.id];
    const product = slug ? products.get(slug) : undefined;

    if (!product || product.price === null || product.price <= 0 || !allowedCategories.has(product.category)
      || used.has(product.slug) || (product.gender !== "U" && product.gender !== audience)) continue;

    used.add(product.slug);
    entries.push({
      ...slot,
      number: String(index + 1).padStart(2, "0"),
      product: { ...product, price: product.price },
      caffeine: slot.id === "preworkout" && caffeine.has(product.slug),
    });
  }

  const included = entries.filter(({ optional }) => !optional);
  if (included.length < 2 || included[0].id !== "base") return null;

  const total = included.reduce((sum, { product }) => sum + Math.round(product.price * 100), 0) / 100;
  return { entries, slugs: included.map(({ product }) => product.slug), total };
}
