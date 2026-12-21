import { isIP } from "node:net";
import path from "node:path";

/**
 * Pure routing surface + client-identity rules for the Cloud Run fallback
 * host (server/cloudrun.ts). Kept free of handler imports so it is
 * unit-testable without loading the function modules.
 */

/** Every API path the fallback host dispatches to a certified handler, in
 *  the same order server/cloudrun.ts binds the handler modules. */
export const ROUTE_PATHS = [
  "/api/g/chat",
  "/api/g/lead",
  "/api/g/tts-gemini",
  "/api/g/tts",
  "/api/g/voice/session",
  "/api/seller/action",
  "/api/seller/property-lookup",
  "/api/seller/preliminary-offer",
  "/api/seller/address-suggestions",
  "/api/marketplace/listings",
] as const;

export type CloudRunRateLimitScope = "propertyLookup" | "addressSuggestions";

/** Rate-limit public property-resolution routes at the Cloud Run host layer.
 * Netlify function config declarations are not enforced by this custom host. */
export function rateLimitScopeForRequest(pathname: string, method: string): CloudRunRateLimitScope | null {
  if (pathname === "/api/seller/property-lookup" && method === "POST") return "propertyLookup";
  if (pathname === "/api/seller/address-suggestions" && method === "GET") return "addressSuggestions";
  return null;
}

/**
 * Client-side page routes the SPA actually defines (client/src/App.tsx),
 * used to answer an honest status for unknown paths: a known page route
 * gets the SPA shell with 200; an unknown non-file path gets the same
 * shell (the client renders its NotFound page) with a real 404 status,
 * so search engines and monitors stop treating every typo as a page.
 * Prefix entries end with "/" and match sub-paths (admin detail routes).
 */
export const PAGE_PATHS = [
  "/",
  "/g",
  "/about",
  "/services",
  "/invest",
  "/strategies",
  "/how-it-works",
  "/how-ocg-works",
  "/marketplace",
  "/lender-network",
  "/case-studies",
  "/contact",
  "/submit-deal",
  "/sell",
  "/privacy",
  "/terms",
  "/404",
  "/admin/",
  "/admin",
] as const;

export function isKnownPagePath(pathname: string): boolean {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return (PAGE_PATHS as readonly string[]).some((p) => {
    const base = p.length > 1 ? p.replace(/\/+$/, "") : p;
    if (normalized === base) return true;
    // Prefix entries ("/admin/") match sub-paths; "/" alone never does.
    return p.length > 1 && p.endsWith("/") && normalized.startsWith(p);
  });
}

/**
 * Cache policy for static responses (P0 §9, 2026-11-01 — assets previously
 * shipped with no Cache-Control at all):
 *  - content-hashed build assets under /assets/ are immutable;
 *  - HTML (including the SPA shell) is never cached, so a deployment is
 *    visible immediately and a rollback is never masked by a stale shell;
 *  - other static files (images, robots, sitemap) get a short cache.
 */
export function cacheControlFor(pathname: string): string {
  if (pathname.startsWith("/assets/")) return "public, max-age=31536000, immutable";
  if (pathname.endsWith(".html") || pathname === "/" || !pathname.includes(".")) return "no-cache";
  return "public, max-age=3600";
}

export function hasRoute(pathname: string): boolean {
  return (ROUTE_PATHS as readonly string[]).includes(pathname);
}

/** Health endpoints the fallback host answers directly, before static
 *  serving. "/health" is the externally reachable path on Cloud Run:
 *  Google Front End reserves the exact path "/healthz" on run.app
 *  domains and answers it with its own 404 before the request reaches
 *  the container (QUINCEY live finding, staging certification
 *  2026-10-29). "/healthz" is kept for hosts without that reservation. */
export const HEALTH_PATHS = ["/health", "/healthz"] as const;

export function isHealthPath(pathname: string): boolean {
  return (HEALTH_PATHS as readonly string[]).includes(pathname);
}

/**
 * Security response headers applied by the Cloud Run harness to EVERY
 * response (health, API, static, SPA fallback, errors). Policy notes:
 * - script-src has NO 'unsafe-inline': the app ships only external module
 *   scripts plus a non-executable JSON-LD block.
 * - style-src keeps 'unsafe-inline' for React inline style attributes.
 * - style-src / font-src allow Google Fonts (the site loads Cormorant
 *   Garamond + Inter from fonts.googleapis.com / fonts.gstatic.com).
 * - img-src allows the two image CDNs the client actually uses
 *   (CloudFront asset host + Wikimedia Commons landmark photos, which
 *   redirect to upload.wikimedia.org).
 * - connect-src allows the one Supabase project host the admin client
 *   code references (pinned exactly, no wildcard) and the Hugging Face
 *   hosts the opt-in Supertonic on-device voice engine downloads its
 *   ONNX models from (huggingface.co + its CDN, *.cdn.hf.co — the
 *   redirect target QUINCEY measured live for every .onnx asset).
 * - script-src adds 'wasm-unsafe-eval' ONLY so ONNX Runtime Web can
 *   compile its WebAssembly; JavaScript eval stays forbidden.
 * - media-src allows blob: so fetched TTS WAVs can play via object URLs.
 * - Permissions-Policy keeps microphone on self (G voice input) and
 *   disables camera / geolocation / payment / usb.
 * The dormant components/Map.tsx (Google Maps via a Forge proxy) is not
 * imported by any page; if it is ever wired in, this policy must gain
 * the Maps allowances in the same change.
 */
export const SECURITY_HEADERS = [
  ["Strict-Transport-Security", "max-age=31536000; includeSubDomains"],
  [
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "img-src 'self' data: https://d2xsxph8kpxj0f.cloudfront.net https://commons.wikimedia.org https://upload.wikimedia.org; " +
      "font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://lsaerludzkxjewqgbvkg.supabase.co https://huggingface.co https://*.cdn.hf.co; " +
      "media-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; " +
      "base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  ],
  ["X-Content-Type-Options", "nosniff"],
  ["X-Frame-Options", "DENY"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["Permissions-Policy", "microphone=(self), camera=(), geolocation=(), payment=(), usb=()"],
] as const;

/** The platform-trusted client IP on Cloud Run: the LAST X-Forwarded-For
 *  entry (appended by Google's front end). Earlier entries are
 *  client-supplied and never trusted. Falls back to the socket peer. */
export function trustedClientIp(xForwardedFor: string | string[] | undefined, remoteAddress?: string): string {
  const raw = Array.isArray(xForwardedFor) ? xForwardedFor.join(",") : xForwardedFor || "";
  const parts = raw.split(",").map((p) => p.trim()).filter(Boolean);
  // Validate only the platform-appended hop. Invalid values cannot promote
  // a preceding, client-supplied address into the trusted rate-limit key.
  const supplied = parts.at(-1);
  const address = supplied && isIP(supplied)
    ? supplied
    : remoteAddress && isIP(remoteAddress) ? remoteAddress : "unknown";
  const mappedV4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  return mappedV4 && isIP(mappedV4[1]) === 4 ? mappedV4[1] : address;
}

/**
 * Resolve a request pathname to a file inside the static root, or null when
 * the path must not be served. Hardened traversal rules:
 *  - the pathname is URI-decoded first (a malformed escape rejects);
 *  - any literal ".." segment rejects the path outright;
 *  - the resolved absolute target must be the root itself or strictly
 *    beneath it (separator-aware prefix, so a sibling like
 *    "/srv/public-evil" can never satisfy the check).
 */
export function staticFilePath(staticDir: string, pathname: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const segments = decoded.split("/").filter((seg) => seg.length > 0 && seg !== ".");
  if (segments.some((seg) => seg === "..")) return null;
  const rel = segments.length ? segments.join("/") : "index.html";
  const base = path.resolve(staticDir);
  const target = path.resolve(base, rel);
  if (target !== base && !target.startsWith(base + path.sep)) return null;
  return target;
}
