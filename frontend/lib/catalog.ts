import { connection } from "next/server";
import { cache } from "react";
import { buildCategoryTree } from "./categories";
import type { Product, ProductInfo } from "./products";

const origin = process.env.API_ORIGIN || "http://127.0.0.1:14070";

// Каталог читается при каждом запросе: удалённое или изменённое в админке сразу видно на витрине.
async function load<T>(path: string): Promise<T | null> {
  await connection();
  const response = await fetch(`${origin}/api/${path}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Сервис каталога ответил ${response.status}`);
  return response.json() as Promise<T>;
}

const getAllProducts = cache(async () => await load<Product[]>("products") ?? []);

export const getProductsBySlug = cache(async () => new Map((await getAllProducts()).map((product) => [product.slug, product])));

export const getProduct = cache((slug: string) => load<ProductInfo>(`products/${encodeURIComponent(slug)}`));

export const getCategoryTree = cache(async () => buildCategoryTree(await load<{ slug: string; name: string }[]>("categories") ?? []));

export async function getProducts(category?: string, subcategory?: string) {
  const products = await getAllProducts();
  if (!category) return products;
  return products.filter((p) => p.category === category && (!subcategory || p.subcategory === subcategory));
}

export async function getRelated(product: Product, limit = 4) {
  return (await getProducts(product.category)).filter((p) => p.slug !== product.slug).slice(0, limit);
}

/** Next.js передаёт кириллицу в адресе закодированной. */
export function decodeSegment(segment: string) {
  try { return decodeURIComponent(segment); } catch { return segment; }
}
