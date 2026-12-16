import assert from "node:assert/strict";
import { test } from "node:test";
import { listBooks } from "../src/books.ts";

test("the first page lists books in order with a byline", () => {
  const page = listBooks({ offset: 0, limit: 2 });
  assert.equal(page.total, 5);
  assert.deepEqual(page.items, [
    { id: 1, title: "The Left Hand of Darkness", byline: "Ursula K. Le Guin, 1969" },
    { id: 2, title: "Kindred", byline: "Octavia E. Butler, 1979" },
  ]);
});

test("a page running past the end of the list is shortened instead of throwing", () => {
  const page = listBooks({ offset: 3, limit: 10 });
  assert.deepEqual(page.items.map((b) => b.id), [4, 5]);
  assert.deepEqual(listBooks({ offset: 9, limit: 2 }).items, []);
});

test("fractional and negative offsets use slice semantics", () => {
  assert.deepEqual(listBooks({ offset: 0.5, limit: 2 }).items.map((b) => b.id), [1, 2]);
  assert.deepEqual(listBooks({ offset: -2, limit: 10 }).items.map((b) => b.id), [4, 5]);
  assert.deepEqual(listBooks({ offset: Number.NaN, limit: 2 }).items, []);
});
