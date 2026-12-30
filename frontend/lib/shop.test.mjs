import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const saved = new Map();
globalThis.localStorage = {
  getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value), removeItem: (key) => saved.delete(key),
};
const { restore, syncShop, useShop } = await import("./shop.ts");
const shop = () => useShop.getState();
const product = (slug, price = 100) => ({ slug, title: slug, price });
const stored = () => JSON.parse(saved.get("groz-pit-shop")).state;

beforeEach(() => { saved.clear(); useShop.setState({ ...useShop.getInitialState() }, true); });

test("повторное добавление увеличивает количество, а не создаёт дубликат", () => {
  shop().addToCart("a"); shop().addToCart("b"); shop().addToCart("a");
  assert.deepEqual(shop().cart, [{ slug: "a", quantity: 2 }, { slug: "b", quantity: 1 }]);
  assert.deepEqual(stored().cart, shop().cart);
});

test("комплекс попадает в корзину целиком, уже лежащие товары увеличиваются", () => {
  shop().addToCart("b");
  shop().addToCart("a", "b", "c");
  assert.deepEqual(shop().cart, [{ slug: "b", quantity: 2 }, { slug: "a", quantity: 1 }, { slug: "c", quantity: 1 }]);
  assert.deepEqual(stored().cart, shop().cart);
});

test("клик до чтения сохранённой корзины её не затирает", () => {
  saved.set("groz-pit-shop", JSON.stringify({ state: { cart: [{ slug: "old", quantity: 4 }], favorites: ["f"] }, version: 1 }));
  shop().addToCart("new");
  assert.deepEqual(shop().cart, [{ slug: "old", quantity: 4 }, { slug: "new", quantity: 1 }]);
  assert.deepEqual(stored(), { cart: shop().cart, favorites: ["f"] });
});

test("количество держится в пределах, удаление не трогает остальные позиции", () => {
  shop().addToCart("a"); shop().addToCart("b");
  shop().setQuantity("a", 0); assert.equal(shop().cart[0].quantity, 1);
  shop().setQuantity("a", 5000); assert.equal(shop().cart[0].quantity, 999);
  shop().removeFromCart("a"); assert.deepEqual(shop().cart, [{ slug: "b", quantity: 1 }]);
});

test("избранное переключается и не зависит от корзины", () => {
  shop().toggleFavorite("a"); shop().addToCart("a"); shop().clearCart();
  assert.deepEqual(shop().favorites, ["a"]);
  shop().toggleFavorite("a"); assert.deepEqual(shop().favorites, []);
});

test("испорченные данные отбрасываются", () => {
  assert.deepEqual(restore({ cart: [{ slug: "a", quantity: 2 }, { slug: "a", quantity: 1 }, { slug: 5 }, null, { slug: "b", quantity: -1 }], favorites: ["x", "x", 1] }),
    { cart: [{ slug: "a", quantity: 3 }], favorites: ["x"] });
  assert.deepEqual(restore("мусор"), { cart: [], favorites: [] });
});

test("удалённый в админке товар исчезает из корзины и избранного", async () => {
  shop().addToCart("a"); shop().addToCart("gone"); shop().toggleFavorite("gone");
  globalThis.fetch = async () => Response.json([product("a", 250)]);
  await syncShop();
  assert.deepEqual(shop().cart, [{ slug: "a", quantity: 1 }]);
  assert.deepEqual(shop().favorites, []);
  assert.equal(shop().removed, 1);
  assert.equal(shop().products.a.price, 250);
});

test("сбой сервера не очищает корзину", async () => {
  shop().addToCart("a");
  for (const response of [() => new Response("", { status: 502 }), () => new Response("<html>"), () => { throw new Error("сеть"); }]) {
    globalThis.fetch = async () => response();
    await syncShop();
    assert.deepEqual(shop().cart, [{ slug: "a", quantity: 1 }]);
    assert.equal(shop().failed, true);
  }
});
