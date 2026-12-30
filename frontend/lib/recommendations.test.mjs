import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { audiences, recommendations } from "./recommendations.ts";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const bundles = read("bundles");
const products = new Map(read("products").map((product) => [product.slug, product]));

test("каждый комплекс собран из товаров каталога, подходящих по полу", () => {
  for (const { id: audience } of audiences) for (const goal of recommendations[audience]) {
    const slugs = goal.slots.map((slot) => bundles[audience][goal.id][slot.id]);
    assert.equal(new Set(slugs).size, goal.slots.length, `${audience}/${goal.id}: пустой или повторный слот`);
    for (const slug of slugs) {
      const product = products.get(slug);
      assert.ok(product?.price > 0, `${audience}/${goal.id}: ${slug}`);
      assert.ok(["U", audience].includes(product.gender), `${slug} не подходит для ${audience}`);
    }
  }
});

test("у него и у неё одинаковый порядок целей, но разные комплексы", () => {
  const ids = (audience) => recommendations[audience].map(({ id }) => id);
  assert.deepEqual(ids("M"), ids("F"));
  for (const id of ids("M")) assert.notDeepEqual(bundles.M[id], bundles.F[id]);
});

test("железо предлагается только женщинам и вне суммы", () => {
  const iron = audiences.flatMap(({ id }) => recommendations[id].flatMap(({ slots }) => slots.filter((slot) => slot.id === "iron").map((slot) => [id, slot.optional])));
  assert.deepEqual(iron, [["F", true]]);
});
