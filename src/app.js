import { createServer } from "node:http";
import * as Sentry from "@sentry/node";
import { BOOKS, listBooks } from "./books.js";

export function startTelemetry({ dsn, release, environment, transport }) {
  if (!dsn) return;
  if (!release || !environment) throw new Error("Set SENTRY_RELEASE and SENTRY_ENVIRONMENT for this deployment");
  Sentry.init({
    dsn, release, environment, transport,
    // A small fixture with one explicit server span. Keep HTTP headers and query strings out.
    defaultIntegrations: false, tracesSampleRate: 1,
  });
}

// The catalog is fixed, so the API can check that the requested page was actually served.
// An empty 200 on the last page is a failure even though it raises no exception.
function matchesPage(items, offset, limit) {
  const expected = BOOKS.slice(offset, offset + limit);
  return items.length === expected.length && items.every((book, i) => book.id === expected[i].id);
}

export function booksServer() {
  return createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (request.method !== "GET" || url.pathname !== "/books") {
      response.writeHead(404).end();
      return;
    }
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number(url.searchParams.get("limit") ?? 10);
    const path = offset + limit > BOOKS.length ? "last" : offset === 0 ? "first" : "other";
    Sentry.startSpan({ name: "GET /books", op: "books.page", attributes: { "books.page": path } }, (span) => {
      try {
        const page = listBooks({ offset, limit });
        const correct = matchesPage(page.items, offset, limit);
        span.setAttribute("books.outcome", correct ? "correct" : "incorrect");
        Sentry.setHttpStatus(span, 200);
        response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(page));
      } catch (error) {
        span.setAttribute("books.outcome", "error");
        Sentry.setHttpStatus(span, 500);
        if (Sentry.isInitialized()) Sentry.captureException(error);
        else console.error(error);
        response.writeHead(500).end();
      }
    });
  });
}

export const flushTelemetry = () => Sentry.close(5000);
