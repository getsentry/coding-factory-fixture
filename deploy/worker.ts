import { Container } from "@cloudflare/containers";

interface Bindings {
  BOOKS: DurableObjectNamespace<Books>;
  PROBE_KEY: string;
  SENTRY_DSN: string;
  RELEASE: string;
}

export class Books extends Container<Bindings> {
  override defaultPort = 3000;
  override sleepAfter = "2m";
  override enableInternet = true;
  override envVars = { SENTRY_DSN: this.env.SENTRY_DSN, SENTRY_ENVIRONMENT: "production" };
}

export default {
  async fetch(request: Request, env: Bindings) {
    const url = new URL(request.url);
    if (!env.PROBE_KEY || request.headers.get("authorization") !== "Bearer " + env.PROBE_KEY ||
        request.method !== "GET" || url.pathname !== "/books" ||
        !["?offset=0&limit=2", "?offset=3&limit=5"].includes(url.search)) {
      return new Response(null, { status: 404 });
    }
    const response = await env.BOOKS.getByName(env.RELEASE).fetch("http://books/books" + url.search);
    return new Response(response.body, {
      status: response.status,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
        "x-fixture-release": response.headers.get("x-fixture-release") ?? "unknown",
      },
    });
  },
} satisfies ExportedHandler<Bindings>;
