# Directive 026 · OCGICT.com release candidate

The website uses the existing React, Vite, Cloud Run and optional Three.js implementation. Project Evolution opens with five recovered Wichita Residence renders across nine stages, an opt-in 11-assembly model and a reduced-motion and WebGL fallback. The project imagery identifies the Wichita Residence and the College Hill restoration as concept studies. Unsupported transaction results were removed from the public portfolio. The recovered v1.3 engine source retains SHA-256 7DBB02ED21293FBDF6FB5295A6524DDDC095BA6490B717FB7B8414BF658B4B0C.

The contact, deal and marketplace forms require a durable Cloud Run intake receipt before confirming a submission. The lender application uses the existing capital-partner intake and keeps the entered fields on failure. G remains the existing on-site concierge. The mobile concierge offers direct email when the gateway is unavailable. A separate ATLAS deployment or integration was not found in the recovered website implementation.

## Reproduction

From the existing repository with its installed dependencies:

```powershell
& ./node_modules/.bin/tsc.cmd --noEmit
& ./node_modules/.bin/vitest.cmd run --minWorkers 1 --maxWorkers 2
$static = Join-Path (Get-Location) 'dist/directive-026/public'
& ./node_modules/.bin/vite.cmd build --outDir $static
& ./node_modules/.bin/esbuild.cmd server/cloudrun.ts --bundle --platform=node --packages=external --format=esm --outdir=dist/directive-026
node scripts/verify-g-contact-contract.cjs dist/directive-026/public/index.html
node scripts/verify-directive-026.mjs <existing-Playwright-package.json> <evidence-directory>
```

The Chromium run uses the actual Cloud Run bundle locally with no cloud credentials. Fixture responses cover browser handling of missing receipts, service errors, accepted and duplicate writes, and concierge replies. The actual local intake was also exercised with Firestore disabled and correctly refused the request without a receipt. No production inquiry was sent. The mobile and tablet views were emulated in Chromium. Live provider behavior, staff access to the lead collection, physical devices and other browser engines are pending.

The source and optimized render hashes are recorded in the Wichita asset manifest. The optional Three.js code is lazy-loaded. Vite reports large entry and model chunks. Chrome performance figures are local observations.

## Hosting and release

Both public domains serve the Google Cloud Run service ocg-g-fallback in ocg-voice-acceptance, us-central1. Public traffic is pinned to ocg-g-fallback-00023-hir. The active image digest is sha256:379c4daa7d1ef1ef92c5fd7ae2f9bc196792751463e82ea06bf6049eec2c8206. Its configured Firestore intake currently points at a collection named g-leads-staging. Confirm the intended collection and staff access before promotion. The existing staging workflow targets ocg-website-staging in ocg-pipeline using Workload Identity Federation. No staging or production traffic was changed.

Independent acceptance is pending from QUINCEY for visual and functional quality, JEV for reproducibility and hosting, GRANT for licensing, security and cost, and AIDEN for integration. Founder authorization is required to promote the exact candidate to public traffic after the staging intake and review gates. Incremental expenditure was $0.
