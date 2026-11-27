# CTF ticket bot

A Discord bot running on Cloudflare Workers. Use `/ticket` to open a form, or have a server manager post a shared launcher with `/ticket-panel`.

Choose **Modify Existing Challenge** to see a private dropdown populated from the Ehekatl CTF website. It lists currently published entries by title and category, 25 per page. The Worker rechecks the selected challenge when the form is submitted.

New and edited challenges open in private Discord threads. The Worker checks the submitted link locally and adds a checklist to the ticket summary. New challenges also receive points, flag-format, and hint-count checks. A missing flag-format note is advisory. Reviewers make the approval decision. Questions and bug reports open in the configured public forum.

Claim, Request Changes, Approve, and Close & Archive require the role identified by `REVIEWER_ROLE_ID`. The Worker checks membership again when a reviewer submits feedback.

## Local testing

Install Node.js 22 or later, then run `npm ci` and `npm test`. The tests use signed synthetic Discord interactions and mock outgoing Discord requests. They run without account credentials.

## Configuration

1. Create a Discord application and install its bot in your guild with the `applications.commands` and `bot` scopes. Give it permission to view the relevant channels, create threads, send messages in threads, embed links, and manage threads.
2. Set the ticket guild ID, challenge text channel, platform forum, reviewer role, and FAQ URL in `wrangler.toml`.
3. Copy `.dev.vars.example` to `.dev.vars` and fill in the Discord values. Register guild commands with `node --env-file=.dev.vars scripts/register-commands.js`.
4. For production, set `DISCORD_PUBLIC_KEY`, `DISCORD_APPLICATION_ID`, and `DISCORD_BOT_TOKEN` with `npx wrangler secret put`. Run `npm run deploy` and save the resulting Worker URL as the application's Interactions Endpoint URL in Discord.

Configure the Worker secret `TICKET_CATALOG_TOKEN` with the credential for the website’s read-only catalog. Set its SHA-256 digest as `TICKET_CATALOG_SHA256` on the website. The catalog request carries no user or ticket data.

The Worker sends ticket data only to Discord. Submitted URLs are checked as text. GitHub is used for source hosting only.

## Maintenance

[Project status](docs/STATUS.md) · [Release notes](CHANGELOG.md) · [Release workflow](docs/maintainers/RELEASING.md) · [Authoring and templates](docs/maintainers/AUTHORING.md)
