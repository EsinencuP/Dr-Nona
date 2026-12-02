# Is the Dr. Nona Moldova site ready for production?

No. Technical quality gates pass locally, but production approval remains blocked by the items below.

Last verified: 2026-12-02 against base commit `e21980d80a2a0533a916d999f15fb73c73db0252` and the current cleanup worktree.

This file is generated from `docs/release-status.json`. Run `npm run release:status:generate` after changing the machine-readable status.

## Status identity

| Field | Value |
|---|---|
| Verdict | `release-blocked` |
| Label | The catalogue and Productron CRM are live on Vercel; formal release approval remains blocked |
| Branch | `main` |
| Base commit | `e21980d80a2a0533a916d999f15fb73c73db0252` |
| Environment | Separate Vercel Production projects for the public catalogue at https://www.drnona.md and Productron CRM, with a clean Neon Postgres database for CRM |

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
| `P0-CONTACT` | P0 | product | Productron CRM and Neon are connected, the existing bot can access the original chat, and the webhook is verified. Privacy approval and a live accepted order with confirmed Telegram delivery remain open. |
| `P0-LEGAL` | P0 | legal | Moldova legal review has not approved any regulated product claim. |
| `P1-CI-PROTECTION` | P1 | engineering | The main-quality-gates ruleset requires the quality-gates check and blocks force pushes on main; a failing pull request has not yet demonstrated the block. |
| `P1-SEO-ORIGIN` | P1 | engineering | The public catalogue is deployed at https://www.drnona.md. Live search-engine inspection remains pending. |
| `P0-LOCALE` | P0 | content | New verbatim RU/RO source originals supersede the 2026-10-05 copy fingerprints. Original text reproduction is owner-authorized; independent editorial review remains pending. |

## Acceptance criteria

### `P0-CONTACT`

- Approve the Moldova legal recipient, consent copy and retention policy.
- Keep Productron CRM deployed from main with Neon, CONTACT_ALLOWED_ORIGINS=https://www.drnona.md and the shared proxy secret.
- Verify successful and failed submissions, lost-response retry and review moderation from https://www.drnona.md without duplicate delivery.

### `P0-LEGAL`

- Assign a qualified Moldova reviewer.
- Record classification, evidence, reviewer, date and document reference for each claim.
- Keep pending and rejected claims out of production output.

### `P1-CI-PROTECTION`

- Verify on a pull request that a failing quality-gates check blocks merge.
- Keep the quality-gates check required on main and run release:check for formal release approval.

### `P1-SEO-ORIGIN`

- Keep https://www.drnona.md as the canonical Vercel production origin.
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
