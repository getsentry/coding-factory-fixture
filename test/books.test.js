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
