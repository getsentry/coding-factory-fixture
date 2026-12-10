// Sends the error a real request would raise to the fixture's Sentry project, as an app's SDK
// would. Tests use it to make an issue on demand: `SENTRY_DSN=… RUN_ID=… node scripts/fire.mjs b1`.
// RUN_ID goes into the fingerprint, so each run makes a new issue; the same RUN_ID again is a
// new event on that issue (a regression once the issue is resolved).
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { listBooks } from "../src/books.js";

const BUGS = {
  // A client asks for a page that runs past the end of the list.
  b1: () => listBooks({ offset: 3, limit: 5 }),
};

const bug = process.argv[2] ?? "b1";
const dsn = new URL(process.env.SENTRY_DSN ?? "");
const runId = process.env.RUN_ID ?? randomUUID().slice(0, 8);
if (!BUGS[bug]) throw new Error(`unknown bug ${bug}`);

let error;
try {
  BUGS[bug]();
  throw new Error(`${bug} did not raise; is it fixed on this branch?`);
} catch (caught) {
  error = caught;
}

const root = fileURLToPath(new URL("..", import.meta.url));
const frames = error.stack
  .split("\n")
  .slice(1)
  .map((line) => /at (?:(.+?) \()?(?:file:\/\/)?(.+?):(\d+):(\d+)\)?$/.exec(line.trim()))
  .filter(Boolean)
  .map(([, fn, file, line, col]) => ({
    function: fn ?? "<anonymous>",
    filename: file.startsWith(root) ? file.slice(root.length) : file,
    abs_path: file,
    lineno: Number(line),
    colno: Number(col),
    in_app: file.startsWith(root) && !file.includes("node_modules") && !file.includes("/scripts/"),
  }))
  .reverse();

const eventId = randomUUID().replaceAll("-", "");
const event = {
  event_id: eventId,
  timestamp: Date.now() / 1000,
  platform: "node",
  level: "error",
  environment: "fixture",
  transaction: "GET /books",
  fingerprint: [bug, runId],
  tags: { bug, run_id: runId },
  request: { method: "GET", url: "http://localhost:3000/books?offset=3&limit=5" },
  exception: { values: [{ type: error.name, value: error.message, stacktrace: { frames } }] },
  sdk: { name: "coding-factory-fixture.fire", version: "1.0.0" },
};

const projectId = dsn.pathname.replace(/\//g, "");
const envelope = [
  JSON.stringify({ event_id: eventId, dsn: dsn.href, sent_at: new Date().toISOString() }),
  JSON.stringify({ type: "event" }),
  JSON.stringify(event),
].join("\n");
const response = await fetch(`${dsn.protocol}//${dsn.host}/api/${projectId}/envelope/`, {
  method: "POST",
  headers: {
    "content-type": "application/x-sentry-envelope",
    "x-sentry-auth": `Sentry sentry_version=7, sentry_key=${dsn.username}, sentry_client=coding-factory-fixture.fire/1.0.0`,
  },
  body: envelope,
});
console.log(JSON.stringify({ status: response.status, bug, runId, eventId }));
