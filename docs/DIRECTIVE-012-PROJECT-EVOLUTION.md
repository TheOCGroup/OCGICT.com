# Directive 012 · Project Evolution recovery and acceptance evidence

**Engineering acceptance:** HOLD. **Production authorization:** HOLD.

## Source and coordination

- Canonical repository: TheOCGroup/OCGICT.com. Local integration branch: `feat/project-evolution-integration-20261127`. Initial status was clean. Baseline HEAD and rollback tag `checkpoint-pre-directive-011` both resolved to `cbb10e7c6cdfba1bc47d493b62d6457fdf90c997`. The candidate is the uncommitted working tree on that commit. The baseline was built before source edits.
- Reviewed history through `44da22a` (Wichita feature), `cbb10e7` (fallback/mobile/layer remediation), `bed906a` (hero and PersistentG) and `600ddae` (Design DNA and cross-company integration). The observed origin main was `bf60d960b2a2e8a75fc0d0268d7805cff06f62dc`. The local integration branch did not exist at origin. OCGICT PR #28 was open at `8395878d4d55b159091c6575eb099fa34c4338c1`. PR #33 was open at `fab729f790aaaa35c6d779a69d91f7058759a324`.
- Retrieved GitHub master #226 and intake #240 with authenticated GitHub CLI. Start snapshot had 145 comments through `7258454397`. Recheck had 153 through `7258823399`. Intake is an open draft at `40a8a03d7033aee754ba4b0a340aade71343c1f7`, with one documentation file at abbreviated blob `8b60a247`. The REA clarification and subsequent visual evidence acknowledgment were read. No intake tools or dependencies were adopted. [Master register](https://github.com/TheOCGroup/chatbot/issues/226) · [Latest processed comment](https://github.com/TheOCGroup/chatbot/issues/226#issuecomment-7258823399) · [Research intake](https://github.com/TheOCGroup/chatbot/pull/240)
- Reconciled the cross-chat ACK protocol, protected G work, website independence from the shared studio, the operational P0 priority, and the separate Villa Solis workstream. Directive 012 explicitly assigns this scoped implementation to Codex. Earlier sequencing comments assigned a precursor implementation to Gemini. The canonical shared studio remains a separate NOVA/OCG MEDIA work order under OCG LAB engine ownership. [Synchronization](https://github.com/TheOCGroup/chatbot/issues/226#issuecomment-7243326619) · [Website boundary](https://github.com/TheOCGroup/chatbot/issues/226#issuecomment-7206512834) · [NOVA work order](https://github.com/TheOCGroup/nova/issues/156)
- Recovered the earlier verifier and screenshots under `C:/Users/Genaro/.gemini/antigravity/brain/975c38c6-0a99-4454-bae5-b25e1a3a88cc/`, including `scratch/verify_project_evolution.mjs` and `evidence/evolution/project_evolution_report.json`. The previous verifier used the public debug bridge, drew from Three.js main-pass counters, and did not provide a sustained actual-frame benchmark. The new Playwright harness observes WebGL from the test context.
- No separate text copies of OCGICT Directives 007, 008, 010, 010-A, 011 or 011-A were located in the project or recovered evidence. Their implementation ancestry, prior screenshots and requirements repeated in Directive 012 were used. The standalone November 26 `Downloads/ocgict_com_project_evolution.html` was inspected as a historical site artifact. It is outside the integration worktree and did not supply Wichita model assets.

### Draft acknowledgment for the canonical product record

ACK — Directive 012 source and governance reconciled through chatbot#226 comment `7258823399` and intake PR #240 head `40a8a03d7033aee754ba4b0a340aade71343c1f7`. Existing OCGICT.com integration branch recovered at rollback baseline `cbb10e7c6cdfba1bc47d493b62d6457fdf90c997`. Candidate and reproducible builder evidence are local. Preserve the G PR and NOVA shared studio boundaries. Independent QA, technical and governance verdicts pending. Production HOLD. No push, merge, deployment or incremental spending. This draft was not posted.

## Architecture

- The existing React hero retains the OCGICT home route and loads `evolutionEngine.ts` through a dynamic import. The reduced-motion presentation uses an original rendered Wichita poster and an explicit 3D opt-in. Failed WebGL initialization returns to the static presentation. On context loss, the same model poster supplies a visual placeholder while the WebGL context restores.
- Demand-driven animation schedules one frame at a time while scroll progress settles or scene state changes. Visibility, resize and context events wake rendering. Offscreen, hidden and idle gates stop the renderer. Cleanup releases observer/listener subscriptions, geometry, instanced buffers, materials, textures, shadow targets, renderer and its WebGL context.
- Instance batches use a shared geometry, matching material and shadow configuration within each independently controlled assembly. Transparent glazing keeps per-object sorting. Transform batches, seeded particle time and stage transitions derive from scroll position. Device-pixel-ratio ceilings and adjustments reduce software rendering pressure. Mobile foliage uses a smaller tessellation budget, with antialiasing retained. The shadow map is cached across camera-only frames and invalidated when casters move or change visibility.
- Refined roof hips and ridges, primary steel profiles, lighting and the assembly reveal use the existing model. The landscape drops to expose the lower structure. The panel inherits its cladding transform before detach, and a dedicated steel material follows the limestone fade without changing unrelated trim. Eleven assemblies and nine stages remain.
- The historical public debug bridge was removed. The existing Manus collector was moved out of the static-public directory and is only mounted by the Vite serve plugin. The benchmark instruments Playwright pages and adds no production bridge.
- PersistentG gained an accessible launcher label and expanded state. Application tests cover existing G contracts. Browser fixture requests to providers are disabled at the harness boundary. Production endpoints, voice credentials, seller/lead handling and cloud resources were not used by the browser tests.

## Asset and licensing register

| Asset | Provenance and use | Status |
| --- | --- | --- |
| Procedural Wichita assemblies, hip roofs, limestone and trim | Baseline builder in `44da22a`, refined in the existing source tree. Original geometry and seeded materials. | No imported meshes or textures. Illustrative residence. |
| Procedural limestone, cedar, roof, concrete and grass textures | Canvas textures in `pbrMaterials.ts`. Created locally in the browser. | Existing locally generated inputs. No network texture payloads. |
| Prairie sky and BANG | Existing in-repository GLSL and seeded particle data, refined in place. | No new third-party code. |
| Vendored Three.js r160 | `client/src/vendor/three.module.min.js`, SHA-256 `8acd07f8038b419c68744d1a94d24b26e3a203479b59640b08e557864ce928d6`, in-file Three.js Authors MIT notice. | Existing binary retained byte-for-byte. The upstream MIT notice is included at `client/public/licenses/three-r160.txt`. Outside npm audit coverage. [Three.js r160 license](https://raw.githubusercontent.com/mrdoob/three.js/r160/LICENSE) |
| Wichita concept poster | Local capture of the existing golden-hour WebGL scene at 4% progress. Captured from the canvas with the website UI hidden, 1440 × 900 pixels, SHA-256 `6e9df44871f24555c152aaa0e7c5edde3b235ab5fd1c645e53b0936d57a703b0`. | Candidate fallback and loading artwork. Derived from the in-repository original model and procedural materials. |
| Wichita street image | `client/public/images/hero/wichita_hero_street.jpg`, commit `10b09ce`, SHA-256 `b00cf80f28e6b36c4ff154a4e7a425991b784631c0da99b9210f679a4f8174c2`. Existing site overview. | Repository provenance verified. Original rights documentation remains for GRANT to confirm. |
| Blender and GLB assets | Recovered inventory includes Villa Solis Blender scenes and RENO furniture sample GLBs in separate workspaces. No approved Wichita-specific Blender/GLB replacement identified. | Excluded from candidate pending project-specific provenance, compatibility and approval. |

## Builder and independent gates

- TypeScript validation and Cloud Run production bundle passed. Vitest passed 274/274 in 29 files. The separately executed seller script passed six of seven cases and failed Scenario F with the parcel provider disabled. It expected `structuralRiskDetected: true`. The response retained human-review gating. Git comparison confirmed the seller/server/shared source and dependencies are unchanged from the baseline.
- Production dependency audit found 13 existing package findings (1 critical, 4 high, 1 moderate, 7 low). Critical package: `proxy-addr`. High packages: `axios`, `body-parser`, `follow-redirects`, `zod`. Report is in the evidence folder. No package or lockfile changes were made. GRANT's reachability and security disposition are pending.
- JEV independent technical verification, QUINCEY independent reproduction/acceptance, LEO creative review and GRANT licensing/security/cost acceptance are pending. Builder measurements and screenshots are review inputs. No engineering or production acceptance is implied by an ACK.
- Incremental spend was $0. Work used the existing repository, workstation, installed browser and GitHub CLI. No paid rendering, infrastructure change, push, merge or deployment.

## Hardware browser benchmark

Windows Chromium 151.0.7922.34 used the verified Intel UHD Graphics 730 ANGLE D3D11 adapter for both profiles. Desktop used a 1440 × 900 viewport at DPR 1. Mobile used a 390 × 844 CSS viewport with touch and DPR 3 emulation on the same desktop GPU. In each run the harness drove a repeating forward/reverse scroll sequence and retained 60 warmup renders and 180 measurement renders. A separate rAF observer supplied browser pacing and EXT_disjoint_timer_query_webgl2 supplied asynchronous GPU samples.

| Metric | Desktop baseline | Desktop candidate | Mobile emulated baseline | Mobile emulated candidate |
| --- | ---: | ---: | ---: | ---: |
| Browser rAF interval P50 / P95 / P99 (ms) | 16.70 / 33.40 / 50.00 | 16.70 / 33.40 / 83.40 | 16.70 / 16.80 / 16.80 | 16.70 / 16.80 / 33.40 |
| Average rAF FPS | 35.88 | 38.85 | 56.25 | 54.82 |
| Draw calls P50 / P95 / P99 (main framebuffer) | 239 / 241 / 241 | 66 / 66 / 66 | 212 / 238 / 240 | 66 / 66 / 66 |
| Draw calls P50 / P95 / P99 (all passes) | 450 / 452 / 452 | 114 / 114 / 114 | 423 / 449 / 451 | 114 / 114 / 114 |
| Triangles P50 / P95 / P99 (all passes) | 16328 / 16372 / 16372 | 16444 / 16444 / 16444 | 13472 / 16144 / 16360 | 11644 / 11644 / 11644 |
| GPU query time P50 / P95 / P99 (ms) | 12.54 / 15.04 / 24.28 | 11.08 / 18.58 / 25.81 | 2.77 / 4.28 / 18.43 | 3.15 / 4.65 / 5.85 |
| GPU samples / disjoint / unresolved | 180 / 0 / 0 | 180 / 0 / 0 | 180 / 0 / 0 | 180 / 0 / 0 |
| Navigation to first WebGL draw (ms) | 1367.10 | 1679.80 | 5623.60 | 858.70 |
| Layer input-to-draw P50 / P95 / P99 (host ms) | 100.00 / 191.00 / 191.00 | 137.00 / 272.00 / 272.00 | 152.00 / 242.00 / 242.00 | 159.00 / 218.00 / 218.00 |

The entry JS changed from 1312706 to 823912 bytes and from 360240 to 233355 bytes gzip. The engine moved from the entry bundle into a lazy 491214-byte chunk (127083 bytes gzip). Gzip sizes use Node gzipSync. The shared CSS, voice-worker and model runtime are separate artifacts. The 155177-byte poster is a separate image request, so these JS reductions do not describe total first-view transfer. Cold first-draw times relate to the local offline fixture.

Draw submissions fell substantially. The under-50 target is unmet. Per-assembly opaque material groups, depth-sorted glazing, and the sky, panel and particles account for the main framebuffer draws. A dirty shadow map adds another geometry pass while assemblies change. Further material consolidation and assembly-aware cross-group batching would require visual and independent regression review. Average FPS and tail behavior are mixed. The browser and GPU tables expose those differences.

Baseline browser assertions: 20/20. Candidate browser assertions: 52/52. These cover staging both ways, stage and skip buttons, all assembly controls, focus and touch, idle/offscreen and simulated document visibility changes, context loss/restore, unmount, reduced-motion lazy suppression and opt-in, missing WebGL fallback, overview access, PersistentG, business routes and production debug exclusion. Both builds had zero uncaught browser page errors on the scripted routes. Console resource errors were recorded and arose from the fixture blocking external requests and returning 503 for API routes. Live property/lead submissions, credentials and paid or third-party voice calls were excluded. Physical mobile device testing is pending.

Evidence: `FOUNDER_REVIEW_SCREENSHOTS/directive-012/native/{baseline,candidate}/report.json`, paired frame logs and stage images in those folders, `production-evidence.json`, `production-build.log`, `typescript.log`, `vitest.log`, `seller-standalone.log` and `dependency-audit.json` in the evidence root.

## Reproduction

Run from the existing integration workspace. Baseline output was produced on the clean rollback checkpoint before editing. To reproduce later, build the exact checkpoint in an independently authorized Git worktree using the same locked dependencies and retain the output under the same name.

```powershell
# Baseline command, run at cbb10e7c6cdfba1bc47d493b62d6457fdf90c997
node node_modules/vite/bin/vite.js build --manifest --outDir ../dist/directive-012-baseline

# Candidate commands, run in the working tree from this evidence
npm run check
node node_modules/vitest/vitest.mjs run --maxWorkers 2 --minWorkers 1
node node_modules/tsx/dist/cli.mjs server/__tests__/sellerOffer.test.ts
node node_modules/vite/bin/vite.js build --manifest
node node_modules/esbuild/bin/esbuild server/cloudrun.ts --bundle --platform=node --packages=external --format=esm --outdir=dist
npm audit --omit=dev --json

# Reuse the already installed browser runner. Omit the optional profile argument for both profiles.
$env:OCG_PLAYWRIGHT_WORKSPACE = 'C:/Users/Genaro/leo-ocg-media-20261126'
node scripts/verify-project-evolution.mjs baseline dist/directive-012-baseline FOUNDER_REVIEW_SCREENSHOTS/directive-012/software
node scripts/verify-project-evolution.mjs candidate dist/public FOUNDER_REVIEW_SCREENSHOTS/directive-012/software
$env:OCG_BROWSER_NATIVE = '1'
node scripts/verify-project-evolution.mjs baseline dist/directive-012-baseline FOUNDER_REVIEW_SCREENSHOTS/directive-012/native
node scripts/verify-project-evolution.mjs candidate dist/public FOUNDER_REVIEW_SCREENSHOTS/directive-012/native
```

The default harness selects SwiftShader and records sustained measurements plus the layer interaction probe. Set `OCG_SOFTWARE_FULL_SUITE=1` to include its WebGL screenshot and regression suite. On this Windows workstation, use `OCG_BROWSER_NATIVE=1` to request the D3D11 ANGLE adapter. The reported actual renderer controls the hardware classification. `OCG_SMOKE_ONLY=1` skips sustained benchmarks for focused browser regression testing. The harness records rAF pacing separately from WebGL timer queries and includes draw submissions and triangles from all WebGL passes.
