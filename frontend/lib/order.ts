import { formatPrice, type Product } from "./products.ts";

export type OrderLine = { product: Pick<Product, "title" | "price">; quantity: number };

/** Считаем в копейках, чтобы не накапливать ошибки дробных чисел. */
const lineKopecks = ({ product, quantity }: OrderLine) => Math.round((product.price ?? 0) * 100) * quantity;

export function lineTotal(line: OrderLine) {
  return line.product.price === null ? null : lineKopecks(line) / 100;
}

export function orderTotals(lines: OrderLine[]) {
  return {
    units: lines.reduce((sum, { quantity }) => sum + quantity, 0),
    total: lines.reduce((sum, line) => sum + lineKopecks(line), 0) / 100,
    unpriced: lines.some(({ product }) => product.price === null),
  };
}

export function orderText(lines: OrderLine[]) {
  const { total, unpriced } = orderTotals(lines);
  const rows = lines.map((line, index) => {
    const price = formatPrice(line.product.price);
    const sum = lineTotal(line);
    return `${index + 1}. ${line.product.title} — ${line.quantity} шт. × ${price}${sum === null ? "" : ` = ${formatPrice(sum)}`}`;
  });
  return ["Мой заказ", "", ...rows, "", `Итого: ${formatPrice(total)}${unpriced ? " + товары с ценой по запросу" : ""}`]
    .join("\n")
    .replace(/[\u00a0\u202f]/g, " ");
}
