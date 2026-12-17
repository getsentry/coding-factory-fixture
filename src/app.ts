import { createServer } from "node:http";
import * as Sentry from "@sentry/node";
import { BOOKS, listBooks } from "./books.ts";

// HTTP 200 can still hide a missing book. Compare against the fixed catalog.
function matchesPage(page: ReturnType<typeof listBooks>, offset: number, limit: number) {
  const expected = BOOKS.slice(offset, offset + limit);
  return page.total === BOOKS.length && page.items.length === expected.length &&
    page.items.every((book, i) => book.id === expected[i]?.id);
}

export function booksServer() {
  return createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (request.method !== "GET" || url.pathname !== "/books") {
      response.writeHead(404).end();
      return;
    }
    const release = Sentry.getClient()?.getOptions().release ?? process.env.SENTRY_RELEASE;
    if (release) response.setHeader("x-fixture-release", release);
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number(url.searchParams.get("limit") ?? 10);
    const path = offset + limit > BOOKS.length ? "last" : offset === 0 ? "first" : "other";
    try {
      const page = Sentry.startSpan({
        name: "listBooks",
        op: "books.page",
        attributes: { "books.page": path, "books.outcome": "error" },
      }, (span) => {
        const result = listBooks({ offset, limit });
        span.setAttribute("books.outcome", matchesPage(result, offset, limit) ? "correct" : "incorrect");
        return result;
      });
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(page));
    } catch (error) {
      if (Sentry.isInitialized()) Sentry.captureException(error);
      else console.error(error);
      response.writeHead(500).end();
    }
  });
}
