Latest order refinement, 2026-10-30: confirm success only after a committed CRM receipt, independently of Telegram status; then clear the form and selected products and show the RU/RO thank-you dialog. Remove the selection email action and introduction. This supersedes the success condition in D-062 and the earlier same-day flow notes. See [order-only flow](ORDER_ONLY_FLOW_2026-10-30.md).

Latest direct decision, 2026-10-30: public submissions now support only orders of selected products. This supersedes the consultation conversion goal and mixed booking forms in older rows; existing constraints on payments, prices and release approval remain. See [order-only flow](ORDER_ONLY_FLOW_2026-10-30.md).

# Which product decisions are active?

This register keeps active decisions that constrain the current code. Superseded prototypes remain only as compact references.

Last verified: 2026-09-01 against base commit `ada4aa0e9c5e` and the current worktree. Decision contents remain unchanged.

## Active decisions

| ID | Date | Status | Decision | Reason | Consequence | Source |
|---|---|---|---|---|---|---|
| `D-001` | 2026-07-26 | Approved | The product is an informational catalogue, not a store. | The consultation journey is the conversion goal. | Cart, checkout, payment, prices and authentication stay out of scope. | Direct user decision |
| `D-031` | 2026-07-26 | Approved | Pages use functional density instead of large decorative empty zones. | The mature audience needs more useful information per viewport. | Layout changes must preserve readability while reducing unnecessary scrolling. | Direct user decision |
| `D-041` | 2026-07-26 | Approved | The interface uses the official name `Halo Complex™`. | The official source superseded the earlier working name. | Navigation, metadata and copy use one spelling. | Official source review |
| `D-049` | 2026-07-29 | Approved | A selection carries product name, SKU and public URL into consultation. | The consultant must receive the user's product context. | Empty selections cannot create an order request; refresh preserves selection. | QA-003 |
| `D-050` | 2026-07-29 | Approved | `release-status.json` is the machine-readable release source and `RELEASE_STATUS.md` is generated from it. | Historical reports produced conflicting verdicts. | A passing build cannot override open P0/P1 blockers. | QA-004 |
| `D-052` | 2026-07-29 | Approved | Regulated claims require explicit Moldova approval. | Imported health language may create legal risk. | Pending and rejected claim fields stay out of public output. | QA-006 |
| `D-053` | 2026-07-29 | Approved | Only complete records with `published` and `ready` statuses enter public product surfaces. | Empty required product descriptions are not acceptable publication states. | All 50 current products pass the category-aware content gate. | QA-008 |
| `D-054` | 2026-07-29 | Approved | Moldova branch address and +373 phones are the primary direct contacts. | Israeli contact data did not match the target market. | Unapproved Moldova email, entity and Telegram identity are not invented. | QA-009 |
| `D-055` | 2026-07-29 | Approved | Foreign certificates are not presented as Moldova evidence. | Country-specific documents can mislead the target audience. | Moldova documents need issuer, product scope, validity and source metadata. | QA-009 |
| `D-056` | 2026-07-29 | Approved | `sourceLastmod` powers “Недавно обновлённые”; only approved `releasedAt` may power “Сначала новые”. | Sitemap changes do not prove product launch dates. | Unknown release dates never create false novelties. | QA-010 |
| `D-057` | 2026-07-29 | Approved | Indexable routes receive canonical metadata, supported JSON-LD and prerendered HTML. | A client-only shell does not provide sufficient route context. | No fabricated offers, reviews or ratings enter structured data. | QA-011 |
| `D-058` | 2026-07-29 | Approved | Russian routes retain unprefixed canonicals; bilingual alternatives use `/ru/...` and `/ro/...`. | The strategy avoids duplicate and mixed-language URLs. | `/main` redirects permanently to `/`; localized route pairs use reciprocal hreflang. | QA-012 and current localization implementation |
| `D-059` | 2026-07-29 | Approved | Route modules and large datasets load only where needed. | Static imports increased initial route cost. | Catalogue and official content remain outside unrelated initial graphs. | QA-013 |
| `D-060` | 2026-07-29 | Approved | Frontend modules follow app, component, feature, page, locale and style boundaries. | The former monolith blocked isolation and route splitting. | Architecture validation prevents monolith regression. | QA-014 |
| `D-061` | 2026-07-29 | Approved | Malformed routes fail safely behind an application error boundary. | Invalid percent encoding could crash rendering. | Damaged URLs show controlled bad-request or not-found output. | QA-015 |
| `D-062` | 2026-07-31 | Approved | Orders and consultations use one server-validated Telegram-only endpoint. | The owner selected Telegram and removed Resend and Turnstile. | Success follows Telegram delivery; production WAF, consent and retention remain blocked. | Direct user decision |
| `D-063` | 2026-07-28 | Approved | The catalogue and product pages use one visual system for all lines. | A separate Lord identity was removed from product surfaces. | Lord may appear as a named collection or dark home banner, not as a route-level theme. | Direct user decision |
| `D-065` | 2026-08-25 | Approved | The 50-product RU inventory, names and descriptions come from `drnona.md`; `drnona.com` supplements matching SKU, ingredients and usage data. | The owner explicitly replaced the previous ten-product catalogue. | Existing product routes are preserved where international slugs match; filtering uses the five Moldova catalogue categories. | Direct user decision |
| `D-066` | 2026-08-28 | Approved | Every product surface uses one shared image asset; the earlier catalogue/detail image split is removed. | The owner supplied a reviewed archive and explicitly retired the two-image concept. | Forty-two matched products use archive PNGs; eight unmatched products keep the neutral placeholder until their exact media is supplied. | Direct user decision |
| `D-067` | 2026-08-30 | Approved | Catalogue, product details, company chapters and Halo Complex use complete RU/RO route pairs; product names remain in English. | The owner supplied the localization scope and explicitly allowed blog/news to remain in the original language. | These routes contain localized UI, content, accessibility text and metadata; editorial links leave the localized route set. | Direct user decision |
| `D-068` | 2026-11-30 | Partially superseded by `D-078` | The public origin is `https://www.drnona.md`. | The original hosting decision used a VPS for the catalogue and Vercel with Neon for CRM. | Builds keep `SITE_URL=https://www.drnona.md` and `drnona.md` redirects to `www`. | Direct user decision |
| `D-069` | 2026-11-30 | Approved | The Moldova personal data operator is SC «VAINȘTEIN-SĂNĂTATE» SRL, IDNO 1002600048250. | The privacy policy needs the local operator identity. | Legal address and the data-request email remain `TODO` until the owner supplies them. | Direct user decision |
| `D-070` | 2026-11-30 | Approved | The current FAQ is approved, and Blog, News and branch pages are permanently removed from the public catalogue. | The owner closed the local service and editorial scope. | Regulated statements inside the FAQ still follow `D-052`. | Direct user decision |
| `D-071` | 2026-11-30 | Approved | Product pages are not expected to earn Google product rich results. | The informational catalogue publishes no prices, offers, reviews or ratings (`D-001`, `D-057`). | The search criterion is valid structured data without critical errors. | Direct user decision |
| `D-072` | 2026-11-30 | Approved | Manufacturer certificates from drnona.com are referenced only through a labelled link to the international archive. | drnona.com publishes Israel, Russia and Ukraine documents and no Moldova documents. | `D-055` stays in force: foreign documents never appear as Moldova evidence. | Direct user decision and drnona.com review |
| `D-077` | 2026-11-30 | Approved | The owner approved the RU and RO copy of `Deodorant ( FAYA )`. | The owner reviewed the proposed texts in chat. | Approval evidence `USER-DIRECT-DECISION-3-2026-11-30` is bound to the current source and translation fingerprints; any edit returns the RO copy to review. | Direct user decision |
| `D-078` | 2026-12-02 | Approved | Host the public catalogue and Productron CRM as separate Vercel projects. Start the CRM with an empty Neon database and keep its existing Telegram settings. | The owner chose Vercel for both projects, asked for a clean database and identified `productron-crm` as the CRM project. | Staff open the CRM directly. The public catalogue has no CRM navigation entry. | Direct user decision |
| `D-079` | 2026-12-02 | Approved | The privacy policy is final: operator SC «VAINȘTEIN-SĂNĂTATE» SRL, IDNO 1002600048250, legal address str. Miron Costin 7, mun. Chișinău; reviews are kept 3 years from submission; server logs follow the Vercel retention period. | The owner supplied the legal address and the review retention term and asked for a release-ready policy. | Closes the `TODO` in `D-069` and `D-075`; the VPS log-rotation wording in `D-075` no longer applies after `D-078`. The 3-year deletion of orders and reviews is an operator duty; the CRM has no automatic purge yet. | Direct user decision |
| `D-075` | 2026-11-30 | Approved | Personal data requests go to dr.nona.md@gmail.com; orders are kept in the CRM for 3 years after the last contact, Telegram notifications are deleted after transfer to the CRM, database backups follow the provider restore window and server logs are size-rotated. | The owner confirmed the proposed retention schedule and request channel. | The privacy policy states these terms; the operator's legal address remains `TODO`. | Direct user decision |
| `D-076` | 2026-11-30 | Approved | `P1-CONTENT` and `P1-MEDIA-RIGHTS` are closed by owner risk acceptance without supporting documents. | The owner chose not to wait for Moldova market documents or a media rights document. | The operator carries the legal risk; `D-055` and `D-072` still keep foreign certificates out of Moldova evidence. | Direct user decision |
| `D-074` | 2026-11-30 | Approved | `Deodorant ( FAYA )` (95 ml, Гигиена) joins the catalogue although drnona.md does not list it yet. | The owner supplied the official pack photo and requested the product. | The record carries `localSource` (EU Dr. Nona shop listing), stays out of drnona.md sync, has no invented SKU, and its copy avoids health claims; RO copy publishes only after owner approval. | Direct user decision |
| `D-073` | 2026-11-30 | Approved | Security updates of production dependencies are accepted: zod 4.6.x in both repositories and Next.js 16.4.6 in the CRM. | `npm audit` reported high and critical advisories. | The catalogue and CRM report no production vulnerabilities. | Direct user decision |

## Superseded decisions

| ID | Replaced by | Date |
|---|---|---|
| `D-009` product reviews in detail pages | Claims/data policy and current no-review implementation | 2026-07-29 |
| `D-013`, `D-022`, `D-028`, `D-045` route-level Lord theme | `D-063` | 2026-07-28 |
| `D-034` partial RU/RO first version | `D-048`, `D-058` | 2026-07-29 |
| `D-003` international-only product source and `D-064` product-media inventory | `D-065` | 2026-08-25 |
| `D-043` partial Romanian switch | `D-048` | 2026-07-29 |
| `D-048` Russian-only interface | `D-067` for the approved localized route set | 2026-08-30 |
| `D-044`, `D-047` disabled contact form | `D-062` | 2026-07-31 |
| `D-046` foreign certificate catalogue | `D-055` | 2026-07-29 |
| Product-media clause of `D-065` | `D-066` | 2026-08-28 |
