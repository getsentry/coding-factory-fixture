# Book list fixture

This is the test application for [Coding Factory](https://github.com/getsentry/sentry-agent-tracing-examples/tree/main/examples/coding-factory/js-pi-durable). It has a deliberate pagination bug. Keep the failing case until a factory ticket fixes it.

Use Node 24.2 or newer. Run `npm ci` and `npm test`. Run `npm start` to serve `GET /books?offset=&limit=` on port 3000.

## Check a release

Run `npm run probe` for one local pass or `npm run probe -- https://your-fixture.example` against a running fixture. The [probe](scripts/probe.mjs) checks the first two IDs and the last two IDs on an oversized page. It exits 1 for a crash or a wrong answer, including a successful response with an empty list.

To send traces, set `SENTRY_DSN`, `SENTRY_ENVIRONMENT` and `SENTRY_RELEASE` on the server or local probe. Use the full deployed commit SHA as the release. Use the dedicated `coding-factory-fixture-check` project and a separate environment for rehearsals. The production fixture can start paid factory work when its alert fires.

The [handler](src/app.js) records one `books.page` span per request. Filter on the release and environment in Sentry. Group by `books.page` (first page, requests extending past the end, other) and `books.outcome` (correct, incorrect, error). An exception shares its request's trace. This tiny catalog is fixed, so the handler can check IDs against an independent slice of the catalog. The probe checks the actual HTTP response against known IDs.

The legacy [error generator](scripts/fire.mjs) sends one event with a repeatable fingerprint for webhook tests. It supplies no request volume. The historical `baseline` tag predates tracing. Restore only the planted change in [the book list](src/books.js) to repeat a rollout while retaining instrumentation.
