import { createHash, createHmac } from "node:crypto";
import { describe, expect, test, vi } from "vitest";
import { createApplicationsProxy } from "../../api/applications";

const applicationBody = {
  locale: "ru-MD",
  type: "order",
  firstName: "Ana",
  lastName: "Popescu",
  phone: "069123456",
  city: "Кишинёв",
  consentAccepted: true,
  productSlugs: ["lord-deodorant"],
};
const proxySecret = "test-shared-secret-at-least-32-bytes";

function request(
  body: unknown = applicationBody,
  overrides: { method?: string; headers?: Record<string, string> } = {}
) {
  const method = overrides.method ?? "POST";
  return new Request("https://catalog.example/api/applications", {
    method,
    headers: {
      Origin: "https://catalog.example",
      "Content-Type": "application/json",
      "Idempotency-Key": "attempt-1",
      "x-forwarded-for": "203.0.113.20",
      ...overrides.headers,
    },
    ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
  });
}

describe("POST /api/applications proxy", () => {
  test("adds the server credential only for the protected Vercel endpoint", async () => {
    const upstream = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ ok: true }));
    for (const host of ["crm-preview.vercel.app", "crm.example"]) {
      const handler = createApplicationsProxy({
        endpoint: () => `https://${host}/api/applications`,
        proxySecret: () => proxySecret,
        protectionSecret: () => "server-only",
        fetch: upstream,
      });
      await handler(request(applicationBody, {
        headers: { "x-vercel-protection-bypass": "client-value" },
      }));
    }
    const protectedOptions = upstream.mock.calls[0][1];
    expect(new Headers(protectedOptions?.headers).get("x-vercel-protection-bypass")).toBe("server-only");
    expect(protectedOptions?.redirect).toBe("error");
    expect(new Headers(upstream.mock.calls[1][1]?.headers).get("x-vercel-protection-bypass")).toBeNull();
  });

  test("forwards only the application contract to the configured CRM endpoint", async () => {
    let forwarded:
      | {
          input: Parameters<typeof fetch>[0];
          init: Parameters<typeof fetch>[1];
        }
      | undefined;
    let callCount = 0;
    const upstreamFetch: typeof fetch = async (input, init) => {
      callCount += 1;
      forwarded = { input, init };
      return Response.json(
        {
          ok: true,
          requestId: "request-1",
          delivery: { telegram: "sent" },
        },
        { status: 201 }
      );
    };
    const handler = createApplicationsProxy({
      endpoint: () => "https://crm.example/api/applications",
      proxySecret: () => proxySecret,
      fetch: upstreamFetch,
      now: () => 1_800_000_000_000,
    });

    const response = await handler(request());

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      ok: true,
      requestId: "request-1",
    });
    expect(callCount).toBe(1);
    expect(forwarded).toBeDefined();
    const { input, init } = forwarded!;
    expect(String(input)).toBe("https://crm.example/api/applications");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("origin")).toBe(
      "https://catalog.example"
    );
    expect(new Headers(init?.headers).get("idempotency-key")).toBe(
      "attempt-1"
    );
    expect(new Headers(init?.headers).get("x-forwarded-for")).toBeNull();
    expect(new Headers(init?.headers).get("x-dr-nona-proxy-version")).toBe("1");
    expect(new Headers(init?.headers).get("x-dr-nona-proxy-timestamp")).toBe("1800000000");
    expect(new Headers(init?.headers).get("x-dr-nona-client-key")).toBe(
      "tF6F8G4h8B5npHadMGeGvVvVoCOVu5u4JLz-UAIars8"
    );
    const forwardedBody = init?.body as ArrayBuffer;
    const digest = createHash("sha256").update(Buffer.from(forwardedBody)).digest("base64url");
    const payload = `1:1800000000:tF6F8G4h8B5npHadMGeGvVvVoCOVu5u4JLz-UAIars8:${digest}`;
    expect(new Headers(init?.headers).get("x-dr-nona-proxy-signature")).toBe(createHmac("sha256", proxySecret).update(payload).digest("base64url"));
    expect(JSON.parse(new TextDecoder().decode(forwardedBody))).toMatchObject({ ...applicationBody,
      items: [{ slug: "lord-deodorant", quantity: 1, officialName: "Deodorant ( LORD )", sku: "324001", url: "https://catalog.example/ru/product/lord-deodorant" }],
    });
  });

  test("returns a controlled error when the CRM endpoint is unavailable", async () => {
    const handler = createApplicationsProxy({
      endpoint: () => "https://crm.example/api/applications",
      proxySecret: () => proxySecret,
      fetch: vi.fn(async () => {
        throw new Error("offline");
      }) as typeof fetch,
    });

    const response = await handler(request());
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      ok: false,
      code: "UPSTREAM_UNAVAILABLE",
    });
  });

  test("fails closed when the CRM destination is missing or invalid", async () => {
    for (const endpoint of [undefined, "file:///tmp/applications"]) {
      const response = await createApplicationsProxy({ endpoint: () => endpoint, proxySecret: () => proxySecret })(
        request()
      );
      expect(response.status).toBe(503);
    }
  });

  test("rejects unsupported methods, content types and oversized bodies", async () => {
    const handler = createApplicationsProxy({
      endpoint: () => "https://crm.example/api/applications",
      proxySecret: () => proxySecret,
    });
    const methodResponse = await handler(
      request(undefined, { method: "GET" })
    );
    expect(methodResponse.status).toBe(405);
    expect(methodResponse.headers.get("Allow")).toBe("POST");

    const contentTypeResponse = await handler(
      request(applicationBody, { headers: { "Content-Type": "text/plain" } })
    );
    expect(contentTypeResponse.status).toBe(400);

    const oversizedResponse = await handler(
      request({ value: "x".repeat(17 * 1024) })
    );
    expect(oversizedResponse.status).toBe(413);
  });

  test("fails closed when the shared proxy secret is missing", async () => {
    const response = await createApplicationsProxy({
      endpoint: () => "https://crm.example/api/applications",
      proxySecret: () => undefined,
    })(request());
    expect(response.status).toBe(503);
  });
});

 test.each(["consultation", "masterclass"])("rejects retired %s requests without forwarding", async type => {
  const upstream = vi.fn();
  const handler = createApplicationsProxy({ endpoint: () => "https://crm.example/api/applications", proxySecret: () => proxySecret, fetch: upstream });
  const response = await handler(request({ ...applicationBody, type }));
  expect(response.status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
});
