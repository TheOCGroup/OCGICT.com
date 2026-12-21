# Directive 027 · Editorial website candidate

The release branch is based on the verified Directive 026 commit d261277244361c154ee5161ef3417fadc29ae580. The public homepage opens with the original prairie residence concept. The Wichita Residence engineering study follows below and retains its nine stages and optional 11-assembly model. The two images depict separate concepts. Neither is presented as a built OCG project.

## Visual provenance

The editorial image was generated in Codex using the built-in image tool from the original text brief below. No source photography or artwork was supplied to the tool. The native PNG is 1536 × 1024. The public site serves a desktop WebP and a crop composed for mobile. Both identify the scene as a concept illustration. The fallback uses the Wichita street asset already shipped by the site. The photographic reference studies informed the brief through their treatment of ground plane, eaves, material joins and oblique daylight. No reference image was reused.

- [Dwell · Hastings Residence](https://www.dwell.com/home/hastings-residence-08d01424)
- [ArchDaily · Limestone House](https://www.archdaily.com/972958/limestone-house-john-wardle-architects)
- [ArchDaily · Prairie House](https://www.archdaily.com/887267/prairie-house-naturehumaine)

### Original image brief

Create an original photorealistic architectural editorial image, wide landscape 3:2 or 16:9, for The OC Group real estate homepage. Depict a fictional contemporary Kansas prairie residence as a plausible built design, not any existing building. At human eye level from the garden, a low two-story house with interlocking shallow-profile standing-seam charcoal roofs, deep eaves with visible cedar soffits, warm buff Kansas limestone masonry, warm vertical cedar and recessed floor-to-ceiling window assemblies with thin dark frames. Deliberately asymmetrical massing; a lower offset wing rather than a symmetrical façade. Show the entire house and a natural margin so a slightly narrower mobile crop still reads well. Place the main volume in the middle of the frame and leave foreground and sky around it. Quiet mid-autumn Flint Hills site with irregular drifts of little bluestem and switchgrass, small weathered limestone outcrops, sparse mature trees, a subtly worn path and distant low prairie contours. Soft directional late-afternoon side light with defined natural shadow gradients, gentle atmospheric recession, believable measured verticals, restrained earth tones, a blue-gray sky, resolved material transitions, small imperfections, naturally exposed glass with interior depth and exterior reflections. Wide 29–35 mm tilt-shift perspective, high detail, neutral editorial color, no HDR look. No people, cars, text, typography, logos, signs or watermark. No pool, palm trees, suburban lawn, mansion spectacle, bloom or shallow depth of field. Generate one bespoke scene with no borrowed or reproduced composition.

## Operations and security

Direct browser intake now reuses a temporary reference for an unchanged retry. The existing Firestore create-if-absent receiver can acknowledge the original write after a network failure. Success requires a durable Cloud Run intake receipt. The browser retains bounded, short-lived retry fingerprints in memory and clears them after confirmation. The verified website candidate has exercised this behavior with browser fixtures.

The dedicated site staging service in ocg-pipeline has no Firestore intake configuration or admin secrets. Observed GET requests to its health and admin paths returned the frontend HTML shell. They do not establish service readiness, staff authentication or database access. Public traffic on ocg-voice-acceptance currently writes to the staging-named collection. The intended business destination and authorized staff roles require confirmation. PR #33 for protected staff retrieval remains draft. No live lead was written and no credentials were disclosed.

Express's dependency now pins proxy-addr 2.0.8 in the candidate lockfiles. The production Cloud Run bundle uses the built-in HTTP server and its direct Google ingress address boundary, independent of the Express path. The trusted address helper now rejects invalid final hop values and normalizes dotted IPv4-mapped IPv6. The production dependency audit shows 12 residual findings, including four high and zero critical. GRANT's disposition remains pending.

## Promotion and rollback

Use the existing Google Cloud release process only. Before requesting approval, verify the intended lead collection and retrieval by an authorized staff account on an isolated revision. Require QUINCEY's editorial review, JEV's reproduction, GRANT's rights and security review, and AIDEN's integration review. Pin the approved artifact digest and preserve the current traffic snapshot. Public rollback target at verification was ocg-g-fallback-00023-hir at 100 percent in ocg-voice-acceptance, us-central1. Rollback must restore the verified pre-promotion traffic weights and then recheck both custom domains. Public traffic and lead configuration were left intact. Incremental expenditure was $0.
