export function addCrmProtectionHeader(headers: Headers, endpoint: URL, secret: string | undefined) {
  if (secret && endpoint.protocol === "https:" && endpoint.hostname.endsWith(".vercel.app")) {
    headers.set("x-vercel-protection-bypass", secret);
    return true;
  }
  return false;
}
