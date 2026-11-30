// Owner decision 2026-10-30: reproduce Moldova originals without editorial
// shortening. This is a provenance policy, never medical/legal approval.
export function hasVerbatimMoldovaCopy(product) {
  return product.sourceCopy?.method === "verbatim-md-no-emoji" &&
    product.sourceCopy.sourceUrl === product.sourceUrl &&
    /^https:\/\/www\.drnona\.md\/[^/?#]+$/u.test(product.sourceUrl) &&
    Array.isArray(product.sourceBlocks) && product.sourceBlocks.length > 0 &&
    product.sourceBlocks.flatMap(block => block.type === "list" ? block.items : [block.text]).join("\n\n") === product.longDescription;
}

// Owner decision 2026-11-30 (D-074): products the owner adds before drnona.md lists them.
// They are excluded from drnona.md sync and never count as verbatim originals.
export const LOCAL_SOURCE_METHOD = "owner-authored-from-official-source";
export function isLocalProduct(product) {
  return product?.localSource?.method === LOCAL_SOURCE_METHOD;
}
