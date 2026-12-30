export type Measure = { value: number | string; unit: string };
export type AdminProduct = {
  slug: string;
  title: string;
  brand: string;
  description: string;
  category: string;
  price: string | number | null;
  sale_price: string | number | null;
  form: string;
  active: boolean;
  images: string[];
  attributes: Record<string, string | Measure>;
};
export type AdminCategory = { slug: string; name: string; products: number };
type Field = { label: string; units?: string[]; integer?: boolean; zero?: boolean; suggest: string[] };
export type AdminCatalog = { categories: AdminCategory[]; fields: Record<string, Field>; forms: string[]; products: AdminProduct[] };

/** Запрос к API от имени администратора. При ошибке бросает Error с текстом для показа. */
export type AdminRequest = <T = unknown>(path: string, method?: "GET" | "POST" | "PATCH" | "DELETE", body?: unknown) => Promise<T>;

export const errorText = (error: unknown) => error instanceof Error ? error.message : "Ошибка запроса";

export function packLabel(product: AdminProduct) {
  return ["flavor", "weight", "volume", "capsules", "tablets", "pieces"].map((key) => {
    const value = product.attributes[key];
    return typeof value === "string" ? value : value ? `${value.value} ${value.unit}` : "";
  }).filter(Boolean).join(" · ");
}
