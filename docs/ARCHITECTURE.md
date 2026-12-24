<p align="center"><img src="ui/ctf-ticket-bot.png" width="44" height="44" alt="Ehekatl sealed clover ticket"></p>

<h1 align="center">CTF Ticket Bot architecture</h1>

<p align="center"><a href="../README.md">Ehekatl CTF Ticket Bot</a> · <a href="README.md">Guides</a> · <a href="STATUS.md">Release guide</a> · <a href="VERSIONS.md">Versions</a></p>

## System Overview

The Worker accepts signed Discord interactions, reads challenge metadata through its configured website service binding and sends ticket updates to Discord. The request handler and category picker live in `src/index.js` and `src/category-picker.js`.

## Trust & Data Boundaries

The Worker validates the Discord signature and checks the reviewer role. The website catalog credential stays in Worker secret storage. The Worker treats submitted links as text.

## Website and ticket contracts

A signed Discord component request opens the private picker. The Worker reads `GET /api/ticket-challenges` on the `CTF_SITE` binding, with no request body or ticket data. A successful response contains an array of published, unarchived challenge labels. The option value, label and description correspond to the catalog id, title and category. Only Discord receives the interaction update. A second delivery of the same picker event updates the same private response. This check covers selection. It does not guarantee deduplication of final ticket submissions.

The website serves the catalog with `private, no-store`. A positive HTTP Age indicates a cached response. A malformed Age returns `INVALID`. A picker must refresh before using those labels. The Worker rechecks the current challenge on submission.

Each id must be unique across all pages and round-trip through the edit form. The `modal_modify_challenge:` prefix leaves 77 characters in the 100-character custom id. Empty ids, whitespace and extra separators are invalid. A blank title or ambiguous catalog blocks the entire picker. A malformed private selection prompts the requester to reopen it without creating a thread.

The local `catalogStatus(env)` helper in [catalog.js](../src/catalog.js) returns a version 1 diagnostic with `target`, `observedAt`, `code`, `nextAction` and `count`. Use a synthetic binding for offline checks. No public diagnostic endpoint is exposed.

| Code | Meaning |
| --- | --- |
| `OK` | Fresh catalog, count includes only returned labels |
| `CREDENTIALS` | Missing token, unauthorized or forbidden |
| `STALE` | Cached response, refresh the website data |
| `INVALID` | Malformed catalog, compare the [fixture](../test/fixtures/ticket-v1.json) |
| `UNAVAILABLE` | Binding or website unavailable, retry later |

The public project listing is independent of this API. Review the listing’s repository, release, platform and license when publishing a new version. Never send ticket content to the listing.
