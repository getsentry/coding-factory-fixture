import assert from "node:assert/strict";
import { test } from "node:test";
import { listBooks } from "../src/books.js";

test("the first page lists books in order with a byline", () => {
  const page = listBooks({ offset: 0, limit: 2 });
  assert.equal(page.total, 5);
  assert.deepEqual(page.items, [
    { id: 1, title: "The Left Hand of Darkness", byline: "Ursula K. Le Guin, 1969" },
    { id: 2, title: "Kindred", byline: "Octavia E. Butler, 1979" },
  ]);
});

test("a page that runs past the end of the list returns only the remaining books", () => {
  const page = listBooks({ offset: 3, limit: 10 });
  assert.deepEqual(page.items.map((b) => b.id), [4, 5]);
  assert.deepEqual(listBooks({ offset: 10, limit: 10 }).items, []);
});

test("a negative offset is treated as 0", () => {
  const page = listBooks({ offset: -2, limit: 2 });
  assert.equal(page.offset, 0);
  assert.deepEqual(page.items.map((b) => b.id), [1, 2]);
});
