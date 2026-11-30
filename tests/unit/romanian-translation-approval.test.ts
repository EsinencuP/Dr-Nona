import { afterEach, describe, expect, it, vi } from "vitest";
import sources from "../../src/data/products.json";
import translations from "../../src/data/products-ro.json";
import publicTranslations from "../../src/data/products-ro-public.json";
import review from "../../src/data/products-ro-review.json";


import { hasCurrentTranslationApproval, romanianFields, translationFingerprint } from "../../scripts/romanian-translation-approval-lib.mjs";
import { getProductCopy } from "../../src/claims";
import { isLocalProduct } from "../../src/product-copy-policy.mjs";
import { loadProductData } from "../../src/data";

afterEach(() => {
  vi.doUnmock("../../src/data/runtime-content.json");
  vi.resetModules();
});

describe("Romanian product copy review", () => {
  it("covers every source product and all seven translated fields without Cyrillic", () => {
    expect(Object.keys(translations).sort()).toEqual(sources.map(p => p.slug).sort());
    for (const source of sources) {
      const copy = translations[source.slug as keyof typeof translations];
      // Verbatim Moldova originals await editorial review (P0-LOCALE); owner-added local
      // products carry their own direct approval (D-077).
      const approvedLocally = isLocalProduct(copy);
      expect(hasCurrentTranslationApproval(source, copy, review), source.slug).toBe(approvedLocally);
      if (!approvedLocally) {
        for (const field of ["shortDescription", "longDescription", "ingredients", "howToUse"] as const) {
          expect(review.products[source.slug as keyof typeof review.products][field]).toBe("pending");
        }
      }
      for (const field of romanianFields) {
        const value = copy[field as keyof typeof copy];
        if (value !== null) {
          expect(value, `${source.slug}.${field}`).toEqual(expect.any(String));
          expect(String(value).trim().length).toBeGreaterThan(0);
        }
      }
      expect(JSON.stringify(copy)).not.toMatch(/[А-Яа-яЁё]/u);
    }
  });

  it("invalidates approval when source, translation, display name or source URL changes", () => {
    const source = sources[0], copy = translations[source.slug as keyof typeof translations];
    const approvedReview = { ...review, evidence: { ...review.evidence, [source.slug]: {
      ...review.evidence[source.slug as keyof typeof review.evidence],
      sourceHash: translationFingerprint(source),
      translationHash: translationFingerprint(copy),
    } } };
    expect(hasCurrentTranslationApproval(source, copy, approvedReview)).toBe(true);
    expect(hasCurrentTranslationApproval({ ...source, howToUse: "Changed source" }, copy, approvedReview)).toBe(false);
    expect(hasCurrentTranslationApproval(source, { ...copy, ingredients: "Changed translation" }, approvedReview)).toBe(false);
    expect(hasCurrentTranslationApproval(source, { ...copy, officialName: "Different product" }, approvedReview)).toBe(false);
    expect(hasCurrentTranslationApproval(source, { ...copy, sourceUrl: "https://example.com" }, approvedReview)).toBe(false);
    expect(hasCurrentTranslationApproval(source, copy, { products: review.products })).toBe(false);
  });

  it("keeps missing and ambiguous source data explicit instead of fabricating instructions", () => {
    expect(translations["parfum-faya"].ingredients).toBeNull();
    expect(translations["parfum-faya"].howToUse).toBeNull();
    expect(translations.goldseen.longDescription).toContain("Seleniu");
    expect(translations.goldseen.longDescription).not.toContain("Q10");
    expect(translations["dnd-chewing-gum-tablets"].longDescription).toContain("98%");
    expect(translations["beauty-mask-for-face"].howToUse).toBeNull();
    expect(translations["beauty-mask-for-face"].longDescription).not.toContain("1 minut");
  });

  it("preserves original Romanian fields without promoting editorial or legal status", async () => {
    const { products } = await loadProductData("ro");
    for (const product of products) {
      const source = translations[product.slug as keyof typeof translations];
      // Owner-added local products have no Moldova original; their gate is covered below.
      if (isLocalProduct(source)) continue;
      const copy = publicTranslations[product.slug as keyof typeof publicTranslations];
      for (const field of ["shortDescription", "longDescription", "ingredients", "howToUse"] as const) {
        expect(copy[field], `${product.slug}.${field}`).toBe(
          source[field]
        );
        expect(product[field], `${product.slug}.${field}`).toBe(copy[field]);
        if (field === "shortDescription") {
          expect(getProductCopy(product, field).trim().length).toBeGreaterThan(0);
        } else if (copy[field] === null) {
          expect(getProductCopy(product, field)).toBe("");
        } else {
          expect(getProductCopy(product, field)).toBe(copy[field]);
        }
      }
    }
  });

  it("publishes Romanian copy of owner-added local products only with current approval evidence", () => {
    const local = Object.entries(translations).filter(([, record]) => isLocalProduct(record));
    expect(local.map(([slug]) => slug)).toContain("faya-deodorant");
    for (const [slug, translation] of local) {
      const source = sources.find((item) => item.slug === slug)!;
      const copy = publicTranslations[slug as keyof typeof publicTranslations] as Record<string, unknown>;
      if (hasCurrentTranslationApproval(source, translation, review)) {
        expect(copy.longDescription, slug).toBe(translation.longDescription);
      } else {
        expect(copy.longDescription, slug).toBeNull();
        expect(copy.sourceBlocks, slug).toBeUndefined();
      }
    }
    const faya = sources.find((item) => item.slug === "faya-deodorant")!;
    const edited = { ...translations["faya-deodorant" as keyof typeof translations], longDescription: "Text modificat" };
    expect(hasCurrentTranslationApproval(faya, edited, review)).toBe(false);
  });

  it("keeps a pending Romanian legal claim identifiable independently of source reproduction", async () => {
    const { products } = await loadProductData("ro");
    const product = { ...products.find(product => product.slug === "solaris-body-lotion")!,
      longDescription: translations["solaris-body-lotion"].longDescription };
    expect(product.longDescription).not.toBeNull();
    vi.resetModules();
    vi.doMock("../../src/data/runtime-content.json", () => ({ default: { claims: {
      fieldPublishability: { "product\u001fro:solaris-body-lotion\u001flongDescription": false },
      blockedContent: ["product\u001fro:solaris-body-lotion"],
      blockedScopes: ["product"],
    } } }));
    const guarded = await import("../../src/claims");
    expect(guarded.getProductCopy(product, "longDescription")).toBe(product.longDescription);
    expect(guarded.hasBlockedClaims("product", "ro:solaris-body-lotion")).toBe(true);
  });
});
