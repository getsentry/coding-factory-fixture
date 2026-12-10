# coding-factory-fixture

Fixture app for the software factory example in
[getsentry/sentry-agent-tracing-examples](https://github.com/getsentry/sentry-agent-tracing-examples)
(`examples/coding-factory/js-pi-durable`): a small book-list API with planted bugs. Not a real service.

- `npm start` serves `GET /books?offset=&limit=` on port 3000.
- `npm test` runs the tests (Node's built-in runner, no dependencies).
- `scripts/fire.mjs` sends one planted bug's error to a Sentry project, so tests can make an issue on demand.

The `baseline` tag is the state tests reset `main` to before each run.
