import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..', '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');

describe('OCG ICT restored homepage & PartnershipHandshakeHero candidate contract', () => {
  it('restores the original Wichita hero as default, removes ProjectEvolutionHero from Home, and gates PartnershipHandshakeHero behind ?handshake=1', () => {
    const home = read('client/src/pages/Home.tsx');
    expect(home).toContain("new URLSearchParams(window.location.search).get('handshake') === '1'");
    expect(home).toContain('{handshakeCandidate && <PartnershipHandshakeHero />}');
    expect(home).toContain('/images/hero/wichita_hero_street.jpg');
    expect(home).not.toContain('<ProjectEvolutionHero');
    expect(home).not.toContain('<EditorialHero');
  });

  it('ships required poster image, architectural exploded-view showcase image, and 3D handshake assets', () => {
    const posterPath = resolve(root, 'client/public/images/hero/handshake-studio.png');
    const explodedPath = resolve(root, 'client/public/images/hero/wichita-architectural-exploded.jpg');
    const metaPath = resolve(root, 'client/public/models/handshake-meta.json');
    const geomPath = resolve(root, 'client/public/models/handshake.geom');

    expect(existsSync(posterPath)).toBe(true);
    expect(statSync(posterPath).size).toBeGreaterThan(0);
    expect(existsSync(explodedPath)).toBe(true);
    expect(statSync(explodedPath).size).toBeGreaterThan(0);
    expect(existsSync(metaPath)).toBe(true);
    expect(() => JSON.parse(readFileSync(metaPath, 'utf8'))).not.toThrow();
    expect(existsSync(geomPath)).toBe(true);
    expect(statSync(geomPath).size).toBeGreaterThan(0);
  });

  it('enforces lazy mount, reduced-motion fallback, still poster fallback, and WebGL disposal on unmount', () => {
    const hero = read('client/src/components/PartnershipHandshakeHero.tsx');
    expect(hero).toContain('prefers-reduced-motion: reduce');
    expect(hero).toContain('abortRef.current?.abort()');
    expect(hero).toContain('engineRef.current?.dispose()');
    expect(hero).toContain('(!ready || failed || stillPreview)');
    expect(hero).toContain('Explore handshake');
    expect(hero).toContain('Show grip');
  });
});
