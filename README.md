# Book list fixture

This TypeScript API is the test application for [Coding Factory](https://github.com/getsentry/sentry-agent-tracing-examples/tree/main/examples/coding-factory/js-pi-durable). The [book list](src/books.ts) deliberately reads past the last book. Keep the failing case until a factory ticket fixes it.

Use Node 24.2 or newer. Node runs the TypeScript source directly. Run `npm ci`, `npm run typecheck` and `npm test`. Run `npm start` to serve `GET /books?offset=0&limit=2` on port 3000.

## Check a release

Run `npm run probe` for one local pass or `npm run probe -- https://your-fixture.example` against a running fixture. The [probe](scripts/probe.ts) checks the first two IDs and the last two IDs on an oversized page. It exits 1 for a crash or a wrong answer, including a successful response with an empty list.

To send traces, set `SENTRY_DSN`, `SENTRY_ENVIRONMENT` and `SENTRY_RELEASE` on the server or local probe. Use the full deployed commit SHA as the release. Use the dedicated `coding-factory-fixture-check` project and a separate environment for rehearsals. The production fixture can start paid factory work when its alert fires.

[Sentry setup](src/telemetry.ts) keeps the default integrations and filters HTTP header and query values. Cookie, HTTP body and local variable collection are also disabled. The SDK records each HTTP request. The [handler](src/app.ts) adds one child span for `listBooks` with operation `books.page`. Filter by release and environment, then group by `books.page` (first page, requests extending past the end, other) and `books.outcome` (correct, incorrect, error). An exception shares its request's trace.

## Reproduce a webhook

With the fixture DSN set, use `RUN_ID=sample-1 npm run fire -- b1`. The [generator](scripts/fire.ts) sends the planted exception with the run ID in its fingerprint. Reuse the ID to test a regression. It sends no HTTP page traffic and stops if the bug has already been fixed.

To repeat a rollout, restore only the [planted TypeScript loop](https://github.com/getsentry/coding-factory-fixture/blob/49def366e2a2b4b746dcfe3f31b36429e7340134/src/books.ts#L14-L16) in [the book list](src/books.ts). The historical `baseline` tag predates tracing and still contains JavaScript. From the fixture checkout, select just the pagination change when prompted.

```sh
git fetch origin 49def366e2a2b4b746dcfe3f31b36429e7340134
git restore --patch --source=49def366e2a2b4b746dcfe3f31b36429e7340134 -- src/books.ts
```
