<p align="center"><img src="assets/ctf-ticket-bot.png" width="92" height="92" alt="Ehekatl sealed clover ticket"></p>

<h1 align="center">Ehekatl CTF Ticket Bot</h1>

<p align="center"><strong>Open a private challenge review or ask for help in a public Discord thread.</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/source-1.1.6--dev.1-275866" alt="Source 1.1.6-dev.1">
  <img src="https://img.shields.io/badge/platform-Discord-396c64" alt="Platform Discord">
  <img src="https://img.shields.io/badge/runtime-Cloudflare_Workers-806530" alt="Runtime Cloudflare Workers">
</p>

## Open a ticket · 1.1.6-dev.1

**Unreleased** · Build 1010501 · [Published v1.1.5](docs/history/v1.1.5/CHANGELOG.md)

The Cloudflare Worker checks signed interactions and reads published challenge labels from the Ehekatl catalog.

| To start | In Discord |
| --- | --- |
| Open your own request | `/ticket` |
| Give members a shared launcher | `/ticket-panel` as a server manager |

Use `/ticket` to open a form, or have a server manager post a shared launcher with `/ticket-panel`.

Choose **Modify Existing Challenge** to see a private dropdown populated from the Ehekatl CTF website. It lists currently published entries by title and category, 25 per page. The Worker rechecks the selected challenge when the form is submitted.

Choose **New CTF Challenge**, then pick a category from the private dropdown to open the form. The dropdown reads the public category list from the Ehekatl CTF homepage. The form displays and saves the category you picked. Use the picker to change it. **Custom Tags** is optional. Separate tags with commas. The website allows four tags, or five for Misc, with up to 40 characters per tag. Choose a difficulty (1–5 stars for 50, 100, 200, 300 or 500 points) and either Guided Hints or Independent Hints. Select **Continue** on your private draft to finish the second page. You can leave the Google Drive attachment folder blank. For Flag Format, enter a pattern such as `ehekatl{}` or enter `N/A` to withhold it. Other prefixes are accepted.

New and edited challenges open in private Discord threads. The Worker adds the pre-check to the ticket summary and checks any supplied link as text. Reviewers make the approval decision. Questions and bug reports open in the configured public forum.

Claim, Request Changes, Approve, and Close & Archive require the role identified by `REVIEWER_ROLE_ID`. The Worker checks membership again when a reviewer submits feedback.

## Quick Commands

Use Node.js 22.19 or later for Wrangler 4. Run `npm ci` and `npm test`. The tests use signed synthetic Discord interactions and mock outgoing Discord requests. They run without account credentials.

| Local command | Result |
| --- | --- |
| `node scripts/register-commands.js --preview` | Prints the complete proposed guild command replacement without credentials or network calls. |
| `npm test` | Replays a signed synthetic event, checks private responses and tests the website binding. |
| `npm run lint` and `npm run docs:check` | Checks code, release identity and the document index. |
| `npx wrangler deploy --dry-run` | Bundles the Worker locally for inspection. |

The preview lists `/ticket` and `/ticket-panel`. The panel requires Manage Server. Actual registration replaces the entire guild command set. Compare it with the current commands before making an approved change.

## Configuration

1. Create a Discord application and install its bot in your guild with the `applications.commands` and `bot` scopes. Give it permission to view the relevant channels, create threads, send messages in threads, embed links, and manage threads.
2. Set the ticket guild ID, challenge text channel, platform forum, reviewer role, and FAQ URL in `wrangler.toml`.
3. Copy `.dev.vars.example` to `.dev.vars` and fill in the Discord values. Register guild commands with `node --env-file=.dev.vars scripts/register-commands.js`.
4. For production, set `DISCORD_PUBLIC_KEY`, `DISCORD_APPLICATION_ID`, and `DISCORD_BOT_TOKEN` with `npx wrangler secret put`. Run `npm run deploy` and save the resulting Worker URL as the application's Interactions Endpoint URL in Discord.

The ticket Worker reaches the website Worker through the `CTF_SITE` HTTP service binding in `wrangler.toml`. Both readers use the shared production origin in `src/website.js`. The category picker reads the public homepage. The published-challenge picker authenticates only at `/api/ticket-challenges`. Set Discord’s Interactions Endpoint URL to the ticket bot’s own Worker. [Ehekatl CTF](https://ehekatl-ctf.polo1st2023.workers.dev/)

Configure the Worker secret `TICKET_CATALOG_TOKEN` with the credential for the website’s read-only catalog. Set its SHA-256 digest as `TICKET_CATALOG_SHA256` on the website. The catalog request carries no user or ticket data.

The Worker sends ticket data only to Discord. Submitted URLs are checked as text. GitHub is used for source hosting only.

## Troubleshooting

The [synthetic event and catalog](test/fixtures/ticket-v1.json) show the fields exchanged. A private picker request uses type 3, `ticket_type_select` and `modify_challenge`. The catalog returns `challenges` with `id`, `title` and `category`. The Worker retries a 502, 503 or 504 once within the original timeout. An unavailable or stale catalog leaves the requester a private retry message.

For support, share a summary such as “Catalog unavailable · private picker · retry exhausted”. Keep interaction payloads, identifiers and credentials out of reports. See [architecture](docs/ARCHITECTURE.md) for the diagnostic contract. For recovery, use the last verified Worker revision and its matching bindings. Review the prior command preview separately before restoring the guild commands.

## Maintenance

[Project status](docs/STATUS.md) · [Release notes](CHANGELOG.md) · [Release workflow](docs/maintainers/RELEASING.md) · [Authoring and templates](docs/maintainers/AUTHORING.md)

[Operating procedures](docs/OPERATIONS.md) · [Release checks](docs/maintainers/WORKFLOW.md) · [Current status](docs/STATUS.md)

[Project license](LICENSE) · MIT. Governance tools carry separate [license terms](tools/docs/COPYING).

## Documentation index

[Guides and reference](docs/README.md) · [Release history](CHANGELOG.md) · [File index](docs/FILE_INDEX.md)
