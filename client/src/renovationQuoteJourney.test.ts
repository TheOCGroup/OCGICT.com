import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { submitLead } from "./lib/leadIntake";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("Unified Renovation Quotation Journey", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("wires Rule70Calculator handoff to /contact with explicit non-binding estimate label", () => {
    const calcSrc = readFileSync(path.join(ROOT, "src/components/Calculators.tsx"), "utf8");
    expect(calcSrc).toContain("Request Renovation Quote With These Numbers");
    expect(calcSrc).toContain("Illustrative Renovation Quote Request (Non-Binding Estimate):");
    expect(calcSrc).toContain('sessionStorage.setItem("ocg:g-contact-handoff"');
    expect(calcSrc).toContain('setLocation("/contact")');

    const contactSrc = readFileSync(path.join(ROOT, "src/pages/Contact.tsx"), "utf8");
    expect(contactSrc).toContain("Confirmation reference:");
    expect(contactSrc).toContain("Preliminary estimates are illustrative and non-binding.");
    expect(contactSrc).toContain('handoff.role === "investor"');
  });

  it("submitLead returns deterministic reference and receipt status on confirmed intake", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("OK", {
        status: 200,
        headers: { "X-OCG-Intake": "created" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const fields = new URLSearchParams({
      "form-name": "ocg-contact",
      role: "investor",
      name: "Wichita Investor",
      email: "investor@example.com",
      message: "Illustrative Renovation Quote Request (Non-Binding Estimate)",
    });

    const result = await submitLead(fields);
    expect(result.receipt).toBe("created");
    expect(result.reference).toMatch(/^[0-9a-f-]{36}$/i);

    const [, init] = fetchMock.mock.calls[0];
    const sent = init.body as URLSearchParams;
    expect(sent.get("form-name")).toBe("ocg-contact");
    expect(sent.get("reference")).toBe(result.reference);
  });
});
