import { startTelemetry } from "./telemetry.ts";

startTelemetry({
  dsn: process.env.SENTRY_DSN,
  release: process.env.SENTRY_RELEASE,
  environment: process.env.SENTRY_ENVIRONMENT,
});

// Load node:http after Sentry installs its server instrumentation.
const { booksServer } = await import("./app.ts");
booksServer().listen(Number(process.env.PORT ?? 3000));
