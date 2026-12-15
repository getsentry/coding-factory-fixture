// A fresh RUN_ID creates a separate issue. Reuse it to exercise a regression.
import { randomUUID } from "node:crypto";
import * as Sentry from "@sentry/node";
import { listBooks } from "../src/books.ts";

const bug = process.argv[2] ?? "b1";
if (bug !== "b1") throw new Error(`unknown bug ${bug}`);
const dsn = process.env.SENTRY_DSN;
if (!dsn) throw new Error("Set SENTRY_DSN to the fixture project");
const runId = process.env.RUN_ID ?? randomUUID().slice(0, 8);

function reproduce() {
  try {
    listBooks({ offset: 3, limit: 5 });
  } catch (error) {
    if (error instanceof Error) return error;
    throw error;
  }
  throw new Error(`${bug} did not raise. Is it fixed on this branch?`);
}

const error = reproduce();
Sentry.init({ dsn, environment: "fixture", release: process.env.SENTRY_RELEASE });
let status: number | undefined;
Sentry.getClient()?.on("afterSendEvent", (_, response) => { status = response.statusCode; });
Sentry.getCurrentScope().setTransactionName("GET /books");
const eventId = Sentry.captureException(error, {
  fingerprint: [bug, runId],
  tags: { bug, run_id: runId },
});
if (!await Sentry.close(5000)) throw new Error("Timed out flushing the fixture event");
console.log(JSON.stringify({ status, bug, runId, eventId }));
if (!status || status >= 400) process.exitCode = 1;
