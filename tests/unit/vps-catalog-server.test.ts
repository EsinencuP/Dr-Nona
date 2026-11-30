import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCatalogRequestHandler, headersForPath } from "../../server/vps/catalog-server";

const headerRules = [
  { source: "/(.*)", headers: [{ key: "X-Frame-Options", value: "DENY" }] },
  { source: "/assets/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
  { source: "/robots.txt", headers: [{ key: "Cache-Control", value: "public, max-age=3600" }] },
];

let root: string;
let server: Server;
let origin: string;
const received: Request[] = [];

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "catalog-server-"));
  const dist = join(root, "dist");
  await mkdir(join(dist, "ro", "products"), { recursive: true });
  await mkdir(join(dist, "assets"), { recursive: true });
  await writeFile(join(dist, "index.html"), "<html><head></head><body>home</body></html>");
  await writeFile(join(dist, "ro", "products", "index.html"), "<html><body>ro catalogue</body></html>");
  await writeFile(join(dist, "assets", "app-abc.js"), "console.log(1)");
  await writeFile(join(dist, "robots.txt"), "User-agent: *");
  await writeFile(join(dist, ".secret"), "SECRET-TOKEN-7F3");
  await writeFile(join(root, "outside.txt"), "OUTSIDE-TOKEN-9C1");
  await writeFile(
    join(dist, "404.html"),
    '<!doctype html><html><head><title>x</title></head><body><div id="root"></div></body></html>',
  );
  const handle = createCatalogRequestHandler({
    distRoot: dist,
    siteOrigin: "https://catalog.example",
    headerRules,
    apiHandlers: {
      "/api/applications": {
        fetch: async (request) => {
          received.push(request);
          return Response.json({ ok: true, body: await request.text() }, { status: 201 });
        },
      },
    },
  });
  server = createServer((request, response) => void handle(request, response));
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise((done) => server.close(done));
  await rm(root, { recursive: true, force: true });
});

describe("VPS catalogue server", () => {
  it("serves prerendered directory routes with and without a trailing slash", async () => {
    for (const path of ["/", "/ro/products", "/ro/products/"]) {
      const response = await fetch(`${origin}${path}`);
      expect(response.status, path).toBe(200);
      expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
      expect(response.headers.get("cache-control")).toBe("no-cache");
      expect(response.headers.get("x-frame-options")).toBe("DENY");
    }
  });

  it("applies path-specific cache rules from the deployment configuration", async () => {
    const asset = await fetch(`${origin}/assets/app-abc.js`);
    expect(asset.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(asset.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    expect(headersForPath(headerRules, "/robots.txt")["Cache-Control"]).toBe("public, max-age=3600");
    expect(headersForPath(headerRules, "/robots.txt.bak")["Cache-Control"]).toBeUndefined();
  });

  it("returns a localized noindex 404 and never exposes dotfiles or files outside dist", async () => {
    for (const path of ["/missing", "/ro/missing", "/.secret", "/%2e%2e/outside.txt"]) {
      const response = await fetch(`${origin}${path}`);
      expect(response.status, path).toBe(404);
      expect(response.headers.get("x-robots-tag")).toBe("noindex, follow");
      expect(await response.text()).not.toMatch(/SECRET-TOKEN|OUTSIDE-TOKEN/);
    }
    const romanian = await fetch(`${origin}/ro/missing`);
    expect(await romanian.text()).toContain('lang="ro"');
  });

  it("keeps the legacy and malformed-URL redirects", async () => {
    const legacy = await fetch(`${origin}/main`, { redirect: "manual" });
    expect(legacy.status).toBe(308);
    expect(legacy.headers.get("location")).toBe("/");
    const malformed = await fetch(`${origin}/%E0%A4%A`, { redirect: "manual" });
    expect(malformed.status).toBe(302);
    expect(malformed.headers.get("location")).toBe("/bad-request");
  });

  it("forwards API calls with the configured public origin instead of the Host header", async () => {
    const response = await fetch(`${origin}/api/applications`, {
      method: "POST",
      headers: { "content-type": "application/json", host: "attacker.example" },
      body: '{"a":1}',
    });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true, body: '{"a":1}' });
    expect(new URL(received.at(-1)!.url).origin).toBe("https://catalog.example");
  });

  it("rejects oversized API bodies, unknown API routes and non-read methods on pages", async () => {
    const large = await fetch(`${origin}/api/applications`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "x".repeat(70 * 1024),
    });
    expect(large.status).toBe(413);
    expect((await fetch(`${origin}/api/unknown`)).status).toBe(404);
    const post = await fetch(`${origin}/ro/products`, { method: "POST" });
    expect(post.status).toBe(405);
    expect(post.headers.get("allow")).toBe("GET, HEAD");
  });
});
