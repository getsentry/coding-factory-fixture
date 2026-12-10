// GET /books?offset=&limit= serves one page of the list.
import { createServer } from "node:http";
import { listBooks } from "./books.js";

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  if (request.method !== "GET" || url.pathname !== "/books") {
    response.writeHead(404).end();
    return;
  }
  try {
    const page = listBooks({
      offset: Number(url.searchParams.get("offset") ?? 0),
      limit: Number(url.searchParams.get("limit") ?? 10),
    });
    response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(page));
  } catch (error) {
    console.error(error);
    response.writeHead(500).end();
  }
});

server.listen(Number(process.env.PORT ?? 3000));
