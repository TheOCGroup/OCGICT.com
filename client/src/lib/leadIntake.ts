const RETRY_WINDOW_MS = 15 * 60 * 1000;
const MAX_PENDING_REFERENCES = 32;
const pendingReferences = new Map<string, { id: string; expiresAt: number }>();

async function referenceFor(fields: URLSearchParams) {
  const canonical = new URLSearchParams(fields);
  canonical.sort();
  const bytes = new TextEncoder().encode(canonical.toString());
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const fingerprint = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
  const now = Date.now();
  const prior = pendingReferences.get(fingerprint);
  if (prior && prior.expiresAt > now) return { fingerprint, id: prior.id };

  pendingReferences.forEach((entry, key) => {
    if (entry.expiresAt <= now) pendingReferences.delete(key);
  });
  if (pendingReferences.size >= MAX_PENDING_REFERENCES) {
    const oldest = pendingReferences.keys().next().value;
    if (oldest) pendingReferences.delete(oldest);
  }
  const id = crypto.randomUUID();
  pendingReferences.set(fingerprint, { id, expiresAt: now + RETRY_WINDOW_MS });
  return { fingerprint, id };
}

export type LeadIntakeReceipt = {
  reference: string;
  receipt: "created" | "duplicate";
};

export async function submitLead(fields: URLSearchParams): Promise<LeadIntakeReceipt> {
  const body = new URLSearchParams(fields);
  const retry = body.has("reference") ? undefined : await referenceFor(body);
  if (retry) body.set("reference", retry.id);
  const reference = body.get("reference") || "";

  const response = await fetch("/", {
    method: "POST",
    body,
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  });
  const receipt = response.headers.get("X-OCG-Intake");
  if (!response.ok || (receipt !== "created" && receipt !== "duplicate")) {
    throw new Error("The site could not confirm receipt of this request.");
  }
  if (retry && pendingReferences.get(retry.fingerprint)?.id === retry.id) {
    pendingReferences.delete(retry.fingerprint);
  }
  return { reference, receipt };
}
