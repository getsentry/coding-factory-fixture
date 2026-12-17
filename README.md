# Book list fixture

This TypeScript API is the test application for [Coding Factory](https://github.com/getsentry/sentry-agent-tracing-examples/tree/main/examples/coding-factory/js-pi-durable). To start a ticket, restore the planted bug in the [book list](src/books.ts) as described below. It makes requests past the last book throw.

Use Node 24.2 or newer. Node runs the TypeScript source directly. Run `npm ci`, `npm run typecheck` and `npm test`. Run `npm start` to serve `GET /books?offset=0&limit=2` on port 3000.

## Check a release

Run `npm run probe` for one local pass or `npm run probe -- https://your-fixture.example` against a running fixture. The [probe](scripts/probe.ts) checks the first two IDs and the last two IDs on an oversized page. It exits 1 for a crash or a wrong answer, including a successful response with an empty list.

To send traces, set `SENTRY_DSN`, `SENTRY_ENVIRONMENT` and `SENTRY_RELEASE` on the server or local probe. Use the full deployed commit SHA as the release. Use the dedicated `coding-factory-fixture-check` project and a separate environment for rehearsals. The production fixture can start paid factory work when its alert fires.

[Sentry setup](src/telemetry.ts) keeps the default integrations and filters HTTP header and query values. Cookie, HTTP body and local variable collection are also disabled. The SDK records each HTTP request. The [handler](src/app.ts) adds one child span for `listBooks` with operation `books.page`. Filter by release and environment, then group by `books.page` (first page, requests extending past the end, other) and `books.outcome` (correct, incorrect, error). An exception shares its request's trace.

## Deploy the private fixture

Use a clean checkout, Docker and a Cloudflare account with Containers enabled. Set `CLOUDFLARE_ACCOUNT_ID` and sign in to Wrangler. Put `SENTRY_DSN` and a random `PROBE_KEY` in a JSON file outside the checkout and set `FIXTURE_SECRETS` to its path. Use the same key for each release. The [Worker](deploy/worker.ts) accepts only the two authenticated page requests.

```sh
npm ci
rev=$(git rev-parse HEAD)
tag="coding-factory-books-prod-books:$rev"
docker build --platform linux/amd64 --provenance=false --build-arg RELEASE="$rev" -f deploy/Dockerfile -t "$tag" .
npx wrangler@4.171.0 containers push "$tag"
node deploy/config.ts "registry.cloudflare.com/$CLOUDFLARE_ACCOUNT_ID/$tag" > deploy/wrangler.json
npx wrangler@4.171.0 deploy --config deploy/wrangler.json --secrets-file "$FIXTURE_SECRETS"
```

The [deployment](deploy/config.ts) allows two containers so the outgoing release can finish serving while the new one starts. Each commit gets a separate Durable Object. Wait for the [rollout](https://developers.cloudflare.com/containers/configuration/rollouts/) to finish and the old instance to sleep after two idle minutes before deploying again.

Set `PROBE_ORIGIN` to the deployed HTTPS origin and export the same `PROBE_KEY` securely. Run `SENTRY_RELEASE="$rev" npm run probe -- --private`. The probe checks the release reported by the book service and both page results. Passing a URL directly to the probe sends no credentials.

## Reproduce a webhook

With the fixture DSN set, use `RUN_ID=sample-1 npm run fire -- b1`. The [generator](scripts/fire.ts) sends the planted exception with the run ID in its fingerprint. Reuse the ID to test a regression. It sends no HTTP page traffic and stops if the bug has already been fixed.

To repeat a rollout, restore only the [planted TypeScript loop](https://github.com/getsentry/coding-factory-fixture/blob/49def366e2a2b4b746dcfe3f31b36429e7340134/src/books.ts#L14-L16) in [the book list](src/books.ts). The historical `baseline` tag predates tracing and still contains JavaScript. From the fixture checkout, select just the pagination change when prompted.

```sh
git fetch origin 49def366e2a2b4b746dcfe3f31b36429e7340134
git restore --patch --source=49def366e2a2b4b746dcfe3f31b36429e7340134 -- src/books.ts
```
