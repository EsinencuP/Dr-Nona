// Self-hosted runtime for the prerendered catalogue and its same-origin CRM proxy.
// It reproduces the Vercel contract (vercel.json headers, directory routes, localized
// 404, /main redirect, malformed-URL guard) so the VPS and the preview gates match.
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, resolve, sep } from "node:path";
import applicationsHandler from "../../api/applications.js";
import consultationSlotsHandler from "../../api/consultation-slots.js";
import reviewsHandler from "../../api/reviews.js";
import { renderNotFoundHtml } from "../../scripts/render-not-found.mjs";
import { resolveSiteOriginFromEnvironment } from "../../src/seo-core.mjs";

type FetchHandler = { fetch: (request: Request) => Promise<Response> | Response };
type HeaderRule = { source: string; headers: Array<{ key: string; value: string }> };

export type CatalogServerOptions = {
  distRoot: string;
  siteOrigin: string;
  headerRules: HeaderRule[];
  apiHandlers?: Record<string, FetchHandler>;
};

const MAX_API_BODY_BYTES = 64 * 1024;

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".map": "application/json; charset=utf-8",
};

const DEFAULT_API_HANDLERS: Record<string, FetchHandler> = {
  "/api/applications": applicationsHandler,
  "/api/reviews": reviewsHandler,
  "/api/consultation-slots": consultationSlotsHandler,
};

// vercel.json sources used here are either "/prefix/(.*)" or an exact path.
function ruleMatches(source: string, pathname: string) {
  if (source.endsWith("(.*)")) return pathname.startsWith(source.slice(0, -"(.*)".length));
  return pathname === source;
}

export function headersForPath(rules: HeaderRule[], pathname: string) {
  const headers: Record<string, string> = {};
  for (const rule of rules) {
    if (!ruleMatches(rule.source, pathname)) continue;
    for (const { key, value } of rule.headers) headers[key] = value;
  }
  return headers;
}

async function readBody(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.byteLength;
    if (size > MAX_API_BODY_BYTES) return null;
    chunks.push(buffer);
  }
  return Buffer.concat(chunks);
}

async function isFile(path: string) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

export function createCatalogRequestHandler(options: CatalogServerOptions) {
  const distRoot = resolve(options.distRoot);
  const apiHandlers = options.apiHandlers ?? DEFAULT_API_HANDLERS;
  const notFoundTemplate = readFile(resolve(distRoot, "404.html"), "utf8");

  function insideDist(path: string) {
    return path.startsWith(`${distRoot}${sep}`);
  }

  async function resolveStaticFile(pathname: string) {
    const relative = pathname.replace(/^\/+/, "");
    if (relative.split("/").some((segment) => segment.startsWith("."))) return null;
    const direct = resolve(distRoot, relative);
    if (!insideDist(direct) && direct !== distRoot) return null;
    if (!pathname.endsWith("/") && insideDist(direct) && (await isFile(direct))) return direct;
    const index = resolve(direct, "index.html");
    if (insideDist(index) && (await isFile(index))) return index;
    return null;
  }

  async function handleApi(request: IncomingMessage, response: ServerResponse, handler: FetchHandler) {
    const method = request.method ?? "GET";
    const headers = new Headers();
    for (const [name, value] of Object.entries(request.headers)) {
      if (Array.isArray(value)) for (const item of value) headers.append(name, item);
      else if (value !== undefined) headers.set(name, value);
    }
    let body: Uint8Array<ArrayBuffer> | undefined;
    if (method !== "GET" && method !== "HEAD") {
      const read = await readBody(request);
      if (!read) {
        sendJson(response, 413, { ok: false, code: "PAYLOAD_TOO_LARGE" });
        return;
      }
      body = new Uint8Array(read);
    }
    // The public origin is configuration, never the client-supplied Host header.
    const url = new URL(request.url ?? "/", options.siteOrigin);
    const result = await handler.fetch(new Request(url, { method, headers, body }));
    response.statusCode = result.status;
    result.headers.forEach((value, name) => response.setHeader(name, value));
    response.end(Buffer.from(await result.arrayBuffer()));
  }

  return async function handle(request: IncomingMessage, response: ServerResponse) {
    const method = request.method ?? "GET";
    const rawPath = (request.url ?? "/").split("?", 1)[0] || "/";
    for (const [key, value] of Object.entries(headersForPath(options.headerRules, "/"))) {
      response.setHeader(key, value);
    }

    if (rawPath === "/healthz") {
      response.setHeader("Cache-Control", "no-store");
      response.setHeader("Content-Type", "text/plain; charset=utf-8");
      response.end("ok");
      return;
    }

    const apiHandler = apiHandlers[rawPath];
    if (apiHandler) {
      await handleApi(request, response, apiHandler);
      return;
    }
    if (rawPath === "/api" || rawPath.startsWith("/api/")) {
      sendJson(response, 404, { ok: false, code: "NOT_FOUND" });
      return;
    }

    if (method !== "GET" && method !== "HEAD") {
      response.statusCode = 405;
      response.setHeader("Allow", "GET, HEAD");
      response.setHeader("Cache-Control", "no-store");
      response.end();
      return;
    }

    let pathname: string;
    try {
      pathname = decodeURI(rawPath);
    } catch {
      response.statusCode = 302;
      response.setHeader("Location", "/bad-request");
      response.setHeader("Cache-Control", "no-store");
      response.end();
      return;
    }

    if (pathname === "/main" || pathname === "/main/") {
      response.statusCode = 308;
      response.setHeader("Location", "/");
      response.setHeader("Cache-Control", "public, max-age=3600");
      response.end();
      return;
    }

    const file = await resolveStaticFile(pathname);
    if (!file) {
      const locale = /^\/ro(?:\/|$)/.test(pathname) ? "ro" : "ru";
      const html = renderNotFoundHtml(await notFoundTemplate, pathname, locale, options.siteOrigin);
      response.statusCode = 404;
      response.setHeader("Content-Type", "text/html; charset=utf-8");
      response.setHeader("X-Robots-Tag", "noindex, follow");
      response.setHeader("Cache-Control", "no-store");
      response.end(method === "HEAD" ? undefined : html);
      return;
    }

    const extension = extname(file).toLowerCase();
    const info = await stat(file);
    response.statusCode = 200;
    response.setHeader("Content-Type", CONTENT_TYPES[extension] ?? "application/octet-stream");
    response.setHeader("Content-Length", info.size);
    response.setHeader("Last-Modified", info.mtime.toUTCString());
    if (extension === ".html") response.setHeader("Cache-Control", "no-cache");
    for (const [key, value] of Object.entries(headersForPath(options.headerRules, pathname))) {
      response.setHeader(key, value);
    }
    if (method === "HEAD") {
      response.end();
      return;
    }
    await new Promise<void>((done, fail) => {
      createReadStream(file).on("error", fail).on("end", done).pipe(response);
    });
  };
}

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.end(JSON.stringify(body));
}

export async function startCatalogServer(environment: NodeJS.ProcessEnv = process.env) {
  const root = resolve(environment.CATALOG_ROOT ?? process.cwd());
  const configuration = JSON.parse(await readFile(resolve(root, "vercel.json"), "utf8")) as {
    headers?: HeaderRule[];
  };
  const handle = createCatalogRequestHandler({
    distRoot: resolve(root, "dist"),
    siteOrigin: resolveSiteOriginFromEnvironment(environment),
    headerRules: configuration.headers ?? [],
  });
  const server = createServer((request, response) => {
    handle(request, response).catch((error: unknown) => {
      console.error("[catalog-server] request failed", error instanceof Error ? error.message : error);
      if (!response.headersSent) sendJson(response, 500, { ok: false, code: "SERVER_ERROR" });
      else response.destroy();
    });
  });
  const port = Number(environment.PORT ?? 4173);
  const host = environment.HOST ?? "0.0.0.0";
  await new Promise<void>((done) => server.listen(port, host, done));
  console.log(`[catalog-server] listening on http://${host}:${port}`);
  const shutdown = () => server.close(() => process.exit(0));
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
  return server;
}
