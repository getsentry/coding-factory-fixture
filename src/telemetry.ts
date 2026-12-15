import * as Sentry from "@sentry/node";

export function startTelemetry({
  dsn, release, environment, transport,
}: Pick<Sentry.NodeOptions, "dsn" | "release" | "environment" | "transport">) {
  if (!dsn) return;
  if (!release || !environment) throw new Error("Set SENTRY_RELEASE and SENTRY_ENVIRONMENT for this deployment");
  Sentry.init({
    dsn, release, environment, transport,
    tracesSampleRate: 1,
    dataCollection: {
      httpHeaders: false,
      urlQueryParams: false,
      cookies: false,
      httpBodies: [],
      stackFrameVariables: false,
    },
  });
}
