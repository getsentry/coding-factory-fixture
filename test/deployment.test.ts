import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { deployment } from "../deploy/config.ts";

test("every locked package uses the npm registry allowed by the Factory sandbox", () => {
  const lock = JSON.parse(readFileSync(new URL("../package-lock.json", import.meta.url), "utf8"));
  for (const [name, entry] of Object.entries<{ resolved?: string }>(lock.packages)) {
    if (name) assert.equal(new URL(entry.resolved ?? "").origin, "https://registry.npmjs.org", name);
  }
});

test("the rollout reserves room for both releases", () => {
  const image = "registry.cloudflare.com/" + "0".repeat(32) + "/coding-factory-books-prod-books:";
  const before = deployment(image + "a".repeat(40));
  const after = deployment(image + "b".repeat(40));
  assert.notEqual(before.vars.RELEASE, after.vars.RELEASE);
  assert.ok(after.containers[0]!.max_instances >= 2);
});
