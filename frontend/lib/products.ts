export type Gender = "M" | "F" | "U";

/** Товар в том виде, в котором его отдаёт API витрины. `price` уже учитывает скидку. */
export type Product = {
  slug: string;
  title: string;
  price: number | null;
  oldPrice: number | null;
  category: string;
  categoryName: string;
  subcategory: string | null;
  gender: Gender;
  images: string[];
};

export type ProductInfo = Product & {
  brand: string;
  description: string;
  details: { label: string; value: string }[];
};

const currency = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 2, minimumFractionDigits: 0 });

export function formatPrice(price: number | null) {
  return price === null ? "Цена по запросу" : currency.format(price);
}
