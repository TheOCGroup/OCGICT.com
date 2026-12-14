import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

describe("G Honest Voice Fallback Contract (No Silent Robotic Speech)", () => {
  it("stays in honest text mode instead of silently invoking robotic browser speech when Achird fails", () => {
    const src = readFileSync(path.join(ROOT, "src/components/GExperience.tsx"), "utf8");
    const blockMatch = src.match(/if\s*\(speechFailed\s*&&\s*!audioStarted\s*&&\s*full\.trim\(\)\)\s*\{[\s\S]*?\}/);
    expect(blockMatch).toBeTruthy();
    const block = blockMatch![0];
    expect(block).toContain("Natural voice (Achird) is temporarily unavailable");
    expect(block).not.toContain("speakReply(");
    expect(block).not.toContain("speakWithBrowserVoice(");
  });

  it("enables Option C Achird streaming voice by default on Cloud Run staging hostnames", () => {
    const src = readFileSync(path.join(ROOT, "src/voice/poc/pocFlag.ts"), "utf8");
    expect(src).toContain("ocg-website-staging-438680341626.us-central1.run.app");
    expect(src).toContain("ocg-website-staging-rsazfnmlja-uc.a.run.app");
  });
});
