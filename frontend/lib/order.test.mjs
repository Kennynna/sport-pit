import assert from "node:assert/strict";
import { test } from "node:test";
import { lineTotal, orderText, orderTotals } from "./order.ts";

const line = (title, price, quantity) => ({ product: { title, price }, quantity });

test("текст заказа совпадает с форматом из ТЗ", () => {
  assert.equal(orderText([
    line("Протеин Whey", 3500, 2), line("Креатин Monohydrate", 1800, 1), line("BCAA", 2200, 1),
  ]), `Мой заказ

1. Протеин Whey — 2 шт. × 3 500 ₽ = 7 000 ₽
2. Креатин Monohydrate — 1 шт. × 1 800 ₽ = 1 800 ₽
3. BCAA — 1 шт. × 2 200 ₽ = 2 200 ₽

Итого: 11 000 ₽`);
});

test("дробные цены складываются без ошибок округления", () => {
  assert.equal(lineTotal(line("A", 0.1, 3)), 0.3);
  assert.deepEqual(orderTotals([line("A", 19.99, 3), line("B", 0.1, 1)]), { units: 4, total: 60.07, unpriced: false });
});

test("товар без цены не ломает итог", () => {
  const lines = [line("A", null, 2), line("B", 100, 1)];
  assert.deepEqual(orderTotals(lines), { units: 3, total: 100, unpriced: true });
  assert.match(orderText(lines), /1\. A — 2 шт\. × Цена по запросу\n/);
  assert.match(orderText(lines), /Итого: 100 ₽ \+ товары с ценой по запросу$/);
});

test("пустая корзина", () => assert.deepEqual(orderTotals([]), { units: 0, total: 0, unpriced: false }));
