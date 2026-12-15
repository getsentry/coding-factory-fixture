import assert from "node:assert/strict";
import { test } from "node:test";
import { startTelemetry, flushTelemetry } from "../src/app.js";
import { localProbe } from "../scripts/probe.mjs";

test("the release reports both pages and ties a failed request to its error", async () => {
  const events = [];
  const spans = [];
  startTelemetry({
    dsn: "https://public@example.invalid/1", release: "candidate", environment: "fixture",
    transport: () => ({
      async send([, items]) {
        for (const [header, item] of items) {
          if (header.type === "span") spans.push(...item.items);
          if (header.type === "event") events.push(item);
        }
        return { statusCode: 200 };
      },
      async flush() { return true; },
    }),
  });
  const results = await localProbe();
  await flushTelemetry();
  assert.equal(results[0].correct, true);
  for (const { page, correct, status } of results) {
    const span = spans.find((s) => s.attributes["books.page"].value === page);
    assert.equal(span.attributes["sentry.release"].value, "candidate");
    assert.equal(span.attributes["sentry.environment"].value, "fixture");
    assert.equal(span.attributes["books.outcome"].value, correct ? "correct" : status === 200 ? "incorrect" : "error");
    if (status === 500) assert.ok(events.some((event) => event.exception && event.contexts.trace.trace_id === span.trace_id));
  }
});
