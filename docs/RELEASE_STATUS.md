# Is the Dr. Nona Moldova site ready for production?

No. Technical quality gates pass locally, but production approval remains blocked by the items below.

Last verified: 2026-11-30 against base commit `ebd6eb9f6c36` and the current cleanup worktree.

This file is generated from `docs/release-status.json`. Run `npm run release:status:generate` after changing the machine-readable status.

## Status identity

| Field | Value |
|---|---|
| Verdict | `release-blocked` |
| Label | Catalogue VPS runtime for www.drnona.md prepared; CRM stays on Vercel with Neon; legal, content and editorial approvals remain; production blocked |
| Branch | `content/product-descriptions` |
| Base commit | `ebd6eb9f6c36` |
| Environment | Windows local QA (Node 24.21.0 locally; catalogue image pins Node 22.23.1), Chromium desktop/mobile; target: catalogue on a VPS (Docker Compose, Caddy) at https://www.drnona.md, CRM on Vercel with Neon Postgres |

## Current dataset

| Dataset | Count |
|---|---:|
| Source products | 51 |
| Published products | 51 |
| Draft products | 0 |
| Official content records | 137 |
| Claims | 433 |
| Approved claims | 0 |
| Pending claims | 433 |
| Rejected claims | 0 |

## Open release blockers

| ID | Priority | Owner | Summary |
|---|---|---|---|
| `P0-CONTACT` | P0 | product | Telegram delivery, the application rate guard and the VPS catalogue runtime are prepared, but privacy approval, the production CRM deployment with the accepted-receipt contract and on-server order verification are open. |
| `P0-LEGAL` | P0 | legal | Moldova legal review has not approved any regulated product claim. |
| `P1-CI-PROTECTION` | P1 | engineering | The main-quality-gates ruleset requires the quality-gates check and blocks force pushes on main; a failing pull request has not yet demonstrated the block. |
| `P1-SEO-ORIGIN` | P1 | engineering | The production origin is approved as https://www.drnona.md; deployment and live search-engine validation are pending. |
| `P0-LOCALE` | P0 | content | New verbatim RU/RO source originals supersede the 2026-10-05 copy fingerprints. Original text reproduction is owner-authorized; independent editorial review remains pending. |

## Acceptance criteria

### `P0-CONTACT`

- Approve the Moldova legal recipient, consent copy and retention policy.
- Deploy the current CRM main to Vercel production with Neon, CONTACT_ALLOWED_ORIGINS=https://www.drnona.md and the shared proxy secret; keep the application rate guard.
- Verify successful and failed submissions, lost-response retry and review moderation from https://www.drnona.md without duplicate delivery.

### `P0-LEGAL`

- Assign a qualified Moldova reviewer.
- Record classification, evidence, reviewer, date and document reference for each claim.
- Keep pending and rejected claims out of production output.

### `P1-CI-PROTECTION`

- Verify on a pull request that a failing quality-gates check blocks merge.
- Deploy to the VPS only from a commit whose quality gates and release:check passed.

### `P1-SEO-ORIGIN`

- Point www.drnona.md and drnona.md DNS to the VPS and build with SITE_URL=https://www.drnona.md.
- Deploy prerendered canonical routes, sitemap and robots policy with CATALOG_ACCESS=public.
- Pass live URL inspection and structured-data validation without critical errors; product rich results are not expected (D-071).

### `P0-LOCALE`

- Review the current original RU/RO copy without treating source reproduction as medical/legal approval.
- Record current review evidence for the revised originals; do not reuse stale translation approval.

## Resolved blockers

| ID | Status | Date | Resolution |
|---|---|---|---|
| `P1-RANKING` | resolved | 2026-09-17 | Owner-approved distinct completed real-order counts in a rolling 90-day window; at least 10 orders from 5 clients, human-reviewed aggregate snapshot, seven-day expiry, official-order fallback, RU/RO disclosure and no catalogue runtime CRM access. Current production data is below threshold, so fallback is expected. |
| `P1-CONTENT` | resolved | 2026-11-30 | Owner closed the blocker on 2026-11-30 by risk acceptance (D-076): FAQ and scope are approved; no Moldova market documents were supplied, the certificates page links only the labelled foreign manufacturer archive. |
| `P1-MEDIA-RIGHTS` | resolved | 2026-11-30 | Owner closed the blocker on 2026-11-30 by risk acceptance (D-076): no rights document was supplied; the operator accepts responsibility for publishing the official product, brand and editorial media. |

## Release rule

A successful build confirms compilation, generated output and automated checks. It does not approve legal content, business data, production operations or deployment.

Change the verdict to `release-ready` only when every P0 and P1 blocker is closed and `npm run release:check` exits successfully.
