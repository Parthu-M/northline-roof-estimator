# Decisions

## Stack and shape

I chose a single Next.js 16 application with React, TypeScript, MongoDB, and Mongoose. It stays close to Wantace's MERN work while keeping the 24-hour deployment surface small: one origin, one cookie policy, one API, and one build. MongoDB also matches the nested, evolving configuration export without forcing a premature relational schema. Runtime validation uses Zod, while Mongoose provides persistence constraints and indexes.

## Configuration safety

Configurations are immutable documents. A separate one-record state collection points to the active version, and an owner save uses compare-and-set against the version they opened. The new document is fully validated before the pointer changes. That avoids partial live edits, detects two owners saving over each other, and means a public flow can safely finish on the version it started with. The public API receives a signed, expiring token for that version. Pricing fields and private webhook settings are removed from its config response.

The two indispensable questions—roof area and material—cannot be hidden because no responsible estimate can be produced without them. Pitch, tear-off layers, and stories can be hidden; their database-defined neutral defaults are then used. This is shown to the owner in plain language. Newly added select questions can capture lead context and can optionally apply per-square-foot rates, tear-off rates, multipliers, or flat fees without new front-end code.

## Calculation

For the supplied configuration, the midpoint is calculated as follows:

1. Multiply roof area by the selected material rate and add the configured waste percentage.
2. Add roof area multiplied by the selected tear-off rate.
3. Multiply that subtotal by every selected complexity multiplier (pitch and stories in the seed).
4. Add the permit fee and any option-level flat fees.
5. Apply the configured spread below and above the midpoint, then round each endpoint to the nearest dollar.

In compact form: `midpoint = ((area × sum(per-square-foot rates) × (1 + waste)) + (area × sum(tear-off rates))) × product(multipliers) + permit fee + sum(flat fees)`. Low and high are `midpoint × (1 - spread)` and `midpoint × (1 + spread)`. All inputs and rates are loaded from the submitted immutable database version; no client-supplied price is trusted.

## Seed oddities and data choices

The string multiplier `"1.12"` is normalized to a number during import and still parsed defensively by the calculator. Historical estimate totals are preserved exactly rather than recalculated because the brief says they came from an unknown legacy formula. Bill Tanner's version 1 answers include keys that do not exist in version 3, so lead records carry a submission-time answer snapshot with a humanized fallback. That keeps old leads readable even when an old config document is unavailable. All three supplied leads use stable external IDs and idempotent upserts.

Contact field labels and all customer-facing estimator copy were added to the database configuration. The seed did not include them, but doing so follows the central rule that Dale should not need a redeploy for plausible content changes. Lead email is normalized to lowercase; phone is retained as entered because formatting can carry useful regional context.

## Deliberately out of scope

I did not build multi-tenant accounts, Dale/Marcus role differences, password reset, CRM stages, file uploads, address/geocoding, taxes, financing, or a full arbitrary formula language. Those add operational and security obligations without proving the requested workflow. Webhook delivery is best-effort with a short timeout and stored status, not a durable retry queue; production should use a queue with signed payloads and replay controls. History is auditable and immutable, but a one-click rollback UI is deferred.

## Questions for Dale

- Is roof area measured surface area or building footprint, and how should homeowners find it?
- Are waste, permits, tax, labor, disposal, and travel included consistently across materials?
- Should the estimate be shown before contact capture in any marketing channel?
- Which questions are allowed to be hidden, and what defaults should each use?
- What privacy notice, consent language, lead retention period, and deletion process are required?
- Should Marcus have the same power to publish rates, or should changes require approval?
- Which CRM/webhook target is authoritative, and what retry/escalation behavior is expected?
- What visual brand assets, accessibility target, analytics, and conversion events should be used?

## With another week

I would add durable queued webhooks with signatures, integration tests against an ephemeral MongoDB, browser tests in CI, per-user accounts and audit identity, history diff/rollback, structured analytics, backup/restore drills, and production monitoring. I would also validate the pricing model with real proposals, add consent and retention controls, load-test concurrent config activation, and run moderated mobile usability sessions with Dale and Marcus.
