// Exercise the deployed endpoint, or this checkout on an ephemeral loopback port.
import { once } from "node:events";
import { close } from "@sentry/node";
import { startTelemetry } from "../src/telemetry.ts";

export async function probe(origin: string, key?: string, expectedRelease?: string) {
  if (key && new URL(origin).protocol !== "https:") throw new Error("The authenticated probe requires HTTPS");
  const results = [];
  for (const [page, query, ids] of [
    ["first", "offset=0&limit=2", [1, 2]],
    ["last", "offset=3&limit=5", [4, 5]],
  ] as const) {
    const response = await fetch(new URL("/books?" + query, origin), {
      headers: key ? { authorization: "Bearer " + key } : {},
      redirect: "error",
      signal: AbortSignal.timeout(60000),
    });
    const release = response.headers.get("x-fixture-release");
    if (expectedRelease && release !== expectedRelease) {
      throw new Error(`Expected release ${expectedRelease}, got ${release} (HTTP ${response.status})`);
    }
    const body = response.ok ? await response.json() as { total?: number; items?: { id: number }[] } : null;
    const correct = body?.total === 5 && body.items?.length === ids.length &&
      ids.every((id, i) => body.items?.[i]?.id === id);
    results.push({ page, status: response.status, correct, release });
  }
  return results;
}

export async function localProbe() {
  const { booksServer } = await import("../src/app.ts");
  const server = booksServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing probe port");
    return await probe("http://127.0.0.1:" + address.port);
  } finally {
    await server[Symbol.asyncDispose]();
  }
}

if (import.meta.main) {
  const authenticated = process.argv[2] === "--private";
  const origin = authenticated ? process.env.PROBE_ORIGIN : process.argv[2];
  const key = authenticated ? process.env.PROBE_KEY : undefined;
  if (authenticated && (!origin || !key || !process.env.SENTRY_RELEASE)) {
    throw new Error("Set PROBE_ORIGIN, PROBE_KEY and SENTRY_RELEASE to verify a private deployment");
  }
  if (!origin) startTelemetry({
    dsn: process.env.SENTRY_DSN, release: process.env.SENTRY_RELEASE, environment: process.env.SENTRY_ENVIRONMENT,
  });
  try {
    const results = origin
      ? await probe(origin, key, authenticated ? process.env.SENTRY_RELEASE : undefined)
      : await localProbe();
    console.log(JSON.stringify(results));
    if (results.some((item) => !item.correct)) process.exitCode = 1;
  } finally {
    if (!origin) await close(5000);
  }
}
