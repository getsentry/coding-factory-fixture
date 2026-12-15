import { booksServer, startTelemetry } from "./app.js";

startTelemetry({
  dsn: process.env.SENTRY_DSN,
  release: process.env.SENTRY_RELEASE,
  environment: process.env.SENTRY_ENVIRONMENT,
});
booksServer().listen(Number(process.env.PORT ?? 3000));
