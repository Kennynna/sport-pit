import bundles from "@/data/bundles.json";
import facts from "@/data/bundle-facts.json";
import { getProductBySlug, type Product } from "./products";
import type { BundleMap, Recommendation, SlotId } from "./recommendations";

const choices: BundleMap = bundles;
const allowedCategories = new Set(["protein", "gainers", "creatine", "preworkout"]);
const caffeine = new Set(facts.caffeinatedPreworkout.slugs);

type BundleEntry = {
  id: SlotId;
  label: string;
  number: string;
  product: Product & { price: number };
  caffeine: boolean;
};

export function getBundle(goal: Recommendation) {
  const slots = choices[goal.id] ?? {};
  const entries: BundleEntry[] = [];
  const used = new Set<string>();

  for (const [index, slot] of goal.slots.entries()) {
    const slug = slots[slot.id];
    const product = slug ? getProductBySlug(slug) : undefined;

    if (!product || product.price === null || product.price <= 0 || !allowedCategories.has(product.category)
      || used.has(product.slug)) continue;

    used.add(product.slug);
    entries.push({
      ...slot,
      number: String(index + 1).padStart(2, "0"),
      product: { ...product, price: product.price },
      caffeine: slot.id === "preworkout" && caffeine.has(product.slug),
    });
  }

  if (entries.length < 2 || entries[0].id !== "base") return null;

  const total = entries.reduce((sum, { product }) => sum + Math.round(product.price * 100), 0) / 100;
  return { entries, total };
}
