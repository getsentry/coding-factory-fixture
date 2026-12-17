import assert from "node:assert/strict";
import { test } from "node:test";
import { close, type Event } from "@sentry/node";
import { startTelemetry } from "../src/telemetry.ts";
import { localProbe } from "../scripts/probe.ts";

interface SentSpan {
  span_id: string;
  parent_span_id?: string;
  trace_id: string;
  attributes: Record<string, { value: unknown }>;
}

test("the release links each page and any exception to the incoming request", async () => {
  const events: Event[] = [];
  const spans: SentSpan[] = [];
  startTelemetry({
    dsn: "https://public@example.invalid/1", release: "candidate", environment: "fixture",
    transport: () => ({
      async send([, items]) {
        for (const [header, item] of items) {
          if (typeof item !== "object") continue;
          if (header.type === "span" && "items" in item) {
            for (const span of item.items) if ("is_segment" in span) spans.push(span);
          }
          if (header.type === "event" && "exception" in item) events.push(item);
        }
        return { statusCode: 200 };
      },
      async flush() { return true; },
    }),
  });
  const results = await localProbe();
  await close(5000);
  assert.equal(results[0]?.correct, true);
  for (const { page, correct, status, release } of results) {
    assert.equal(release, "candidate");
    const span = spans.find((s) => s.attributes["books.page"]?.value === page);
    assert.ok(span);
    const request = spans.find((s) => s.span_id === span.parent_span_id);
    assert.equal(request?.attributes["sentry.op"]?.value, "http.server");
    assert.equal(span.attributes["sentry.release"]?.value, "candidate");
    assert.equal(span.attributes["sentry.environment"]?.value, "fixture");
    assert.equal(span.attributes["books.outcome"]?.value, correct ? "correct" : status === 200 ? "incorrect" : "error");
    if (status === 500) assert.ok(events.some((event) => event.contexts?.trace?.trace_id === span.trace_id));
  }
});
