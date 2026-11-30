export async function submitLead(fields: URLSearchParams): Promise<void> {
  const response = await fetch("/", {
    method: "POST",
    body: fields,
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  });
  const receipt = response.headers.get("X-OCG-Intake");
  if (!response.ok || (receipt !== "created" && receipt !== "duplicate")) {
    throw new Error("The site could not confirm receipt of this request.");
  }
}
