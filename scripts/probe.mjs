// Exercise the deployed endpoint, or this checkout on an ephemeral loopback port.
import { once } from "node:events";
import { booksServer, startTelemetry, flushTelemetry } from "../src/app.js";

export async function probe(origin) {
  const results = [];
  for (const [page, query, ids] of [
    ["first", "offset=0&limit=2", [1, 2]],
    ["last", "offset=3&limit=5", [4, 5]],
  ]) {
    const response = await fetch(new URL("/books?" + query, origin), { signal: AbortSignal.timeout(5000) });
    const body = response.ok ? await response.json() : null;
    const correct = body?.total === 5 && body.items?.length === ids.length &&
      ids.every((id, i) => body.items[i].id === id);
    results.push({ page, status: response.status, correct });
  }
  return results;
}

export async function localProbe() {
  const server = booksServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    return await probe("http://127.0.0.1:" + server.address().port);
  } finally {
    await server[Symbol.asyncDispose]();
  }
}

if (import.meta.main) {
  const origin = process.argv[2];
  if (!origin) startTelemetry({
    dsn: process.env.SENTRY_DSN, release: process.env.SENTRY_RELEASE, environment: process.env.SENTRY_ENVIRONMENT,
  });
  try {
    const results = await (origin ? probe(origin) : localProbe());
    console.log(JSON.stringify(results));
    if (results.some((item) => !item.correct)) process.exitCode = 1;
  } finally {
    if (!origin) await flushTelemetry();
  }
}
