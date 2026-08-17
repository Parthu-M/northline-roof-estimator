# Verification record

Verified locally on Windows with Node.js 24.19, pnpm 11.19, Next.js 16.3.1, and MongoDB.

## Automated checks

| Check | Result |
| --- | --- |
| `pnpm lint` | Passed with zero errors or warnings. |
| `pnpm typecheck` | Passed in strict mode. |
| `pnpm test` | 3 files, 12 tests passed. |
| `pnpm build` | Production build passed; 12 routes generated. |
| `pnpm smoke` | Auth, database, config activation, pricing, lead storage, CSV, and mid-flow stability passed. |

## Database-backed smoke result

```json
{
  "status": "passed",
  "initial_version": 3,
  "changed_version": 4,
  "restored_version": 5,
  "old_estimate_low": 17386,
  "updated_estimate_low": 20091,
  "persisted_leads": 6
}
```

The script loaded public config v3, confirmed pricing/webhook fields were absent, proved the admin API returned 401 without a cookie, logged in, and submitted the same roof with the architectural-shingle rate at `$5.90` and `$7.00`. The updated low estimate increased from `$17,386` to `$20,091`. A token issued before the owner save still completed with the original `$17,386` low estimate, proving an in-progress homeowner was isolated from the edit. The script then restored `$5.90` in version 5 and confirmed the captured leads appeared in CSV.

## Visual and interaction QA

- Public estimator inspected at 1440×1000 and 390×844.
- Login and owner overview inspected at 1440×1000.
- Configuration editor inspected with business settings and question list expanded.
- No horizontal overflow at either public viewport.
- Complete mobile wizard submitted successfully and displayed `$11,111 – $14,141` for a 900 sq ft standing-seam, low-pitch, new-build, single-storey roof.
- Keyboard-visible labels, focus styles, radio states, loading, API error, validation, success, empty, and expandable-detail patterns are implemented.

## Assignment rejection checklist

- [x] Public UI contains no hardcoded roofing question, option, label, or rate.
- [x] Customer fields and display copy load from MongoDB.
- [x] Calculation and validation run server-side against stored config.
- [x] Owner routes and APIs require authentication.
- [x] Estimator → estimate → stored lead works end to end.
- [x] Owner rate changes reach a fresh public flow without restart or redeploy.
- [x] In-progress public flow survives an owner update.
- [x] `README.md`, `DECISIONS.md`, and `AI_LOG.md` are present.
- [x] Git history contains progressive architecture, UI, verification, and documentation commits.
- [x] Optional history, CSV, webhook, add-question, and calculation-test goals are complete.
