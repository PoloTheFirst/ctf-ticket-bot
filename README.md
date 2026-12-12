# CTF ticket bot

A Discord bot running on Cloudflare Workers. Use `/ticket` to open a form, or have a server manager post a shared launcher with `/ticket-panel`.

Choose **Modify Existing Challenge** to see a private dropdown populated from the Ehekatl CTF website. It lists currently published entries by title and category, 25 per page. The Worker rechecks the selected challenge when the form is submitted.

Choose **New CTF Challenge**, then pick a category from the private dropdown to open the form. The dropdown reads the public category list from the Ehekatl CTF homepage. The form displays and saves the category you picked. Use the picker to change it. **Custom Tags** is optional. Separate tags with commas. The website allows four tags, or five for Misc, with up to 40 characters per tag. Choose a difficulty (1–5 stars for 50, 100, 200, 300 or 500 points) and either Guided Hints or Independent Hints. Select **Continue** on your private draft to finish the second page. You can leave the Google Drive attachment folder blank. For Flag Format, enter a pattern such as `ehekatl{}` or enter `N/A` to withhold it. Other prefixes are accepted.

New and edited challenges open in private Discord threads. The Worker adds the pre-check to the ticket summary and checks any supplied link as text. Reviewers make the approval decision. Questions and bug reports open in the configured public forum.

Claim, Request Changes, Approve, and Close & Archive require the role identified by `REVIEWER_ROLE_ID`. The Worker checks membership again when a reviewer submits feedback.

## Quick Commands

Use Node.js 22.19 or later for Wrangler 4. Run `npm ci` and `npm test`. The tests use signed synthetic Discord interactions and mock outgoing Discord requests. They run without account credentials.

## Configuration

1. Create a Discord application and install its bot in your guild with the `applications.commands` and `bot` scopes. Give it permission to view the relevant channels, create threads, send messages in threads, embed links, and manage threads.
2. Set the ticket guild ID, challenge text channel, platform forum, reviewer role, and FAQ URL in `wrangler.toml`.
3. Copy `.dev.vars.example` to `.dev.vars` and fill in the Discord values. Register guild commands with `node --env-file=.dev.vars scripts/register-commands.js`.
4. For production, set `DISCORD_PUBLIC_KEY`, `DISCORD_APPLICATION_ID`, and `DISCORD_BOT_TOKEN` with `npx wrangler secret put`. Run `npm run deploy` and save the resulting Worker URL as the application's Interactions Endpoint URL in Discord.

The ticket Worker reaches the website Worker through the `CTF_SITE` HTTP service binding in `wrangler.toml`. Both readers use the shared production origin in `src/website.js`. The category picker reads the public homepage. The published-challenge picker authenticates only at `/api/ticket-challenges`. Set Discord’s Interactions Endpoint URL to the ticket bot’s own Worker. [Ehekatl CTF](https://ehekatl-ctf.polo1st2023.workers.dev/)

Configure the Worker secret `TICKET_CATALOG_TOKEN` with the credential for the website’s read-only catalog. Set its SHA-256 digest as `TICKET_CATALOG_SHA256` on the website. The catalog request carries no user or ticket data.

The Worker sends ticket data only to Discord. Submitted URLs are checked as text. GitHub is used for source hosting only.

## Maintenance

[Project status](docs/STATUS.md) · [Release notes](CHANGELOG.md) · [Release workflow](docs/maintainers/RELEASING.md) · [Authoring and templates](docs/maintainers/AUTHORING.md)

[Operating procedures](docs/OPERATIONS.md) · [Release checks](docs/maintainers/WORKFLOW.md) · [Current status](docs/STATUS.md)

[Project license](LICENSE) · MIT. Governance tools carry separate [license terms](tools/docs/COPYING).
