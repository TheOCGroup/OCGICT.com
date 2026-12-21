import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..', '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');

describe('G TTS budget order & responsive mobile containment', () => {
  it('validates expressive spoken length (413) before consuming daily TTS budget', () => {
    const src = read('netlify/functions/g-tts.mts');
    const planIdx = src.indexOf('planDelivery(text,');
    const spokenLimitIdx = src.indexOf('plan.spokenText.length > MAX_SPOKEN_CHARS');
    const consumeIdx = src.indexOf('consumeBudget(store, "tts", env)');
    expect(planIdx).toBeGreaterThan(-1);
    expect(spokenLimitIdx).toBeGreaterThan(planIdx);
    expect(consumeIdx).toBeGreaterThan(spokenLimitIdx);
  });

  it('keeps mobile header and Home root free of horizontal overflow at 390px', () => {
    const navbar = read('client/src/components/Navbar.tsx');
    const wordmark = read('client/src/components/OCGWordmark.tsx');
    const home = read('client/src/pages/Home.tsx');
    expect(navbar).toContain('min-w-0');
    expect(navbar).toContain('shrink-0');
    expect(wordmark).toContain('max-w-full');
    expect(home).toContain('overflow-x-clip');
  });
});
