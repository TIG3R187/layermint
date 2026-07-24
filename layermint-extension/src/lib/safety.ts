const SENSITIVE_PATTERNS = [
  /\/(checkout|payment|cart|order|billing|invoice)(\/|$)/i,
  /\/(login|sign-in|signin|sign-up|signup|auth|password|reset)(\/|$)/i,
  /(paypal|stripe|wise|bankofamerica|chase|wellsfargo|discover)\./i,
];

export function isSensitiveUrl(url: string) {
  try {
    const parsed = new URL(url);
    const haystack = `${parsed.hostname}${parsed.pathname}`;
    return SENSITIVE_PATTERNS.some((pattern) => pattern.test(haystack));
  } catch {
    return true;
  }
}

export function getSensitiveReason(url: string) {
  return isSensitiveUrl(url)
    ? `Layermint blocks previews on sensitive flows like billing, authentication, and payment pages. Current URL: ${url}`
    : null;
}

