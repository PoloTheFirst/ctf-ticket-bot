<p align="center"><img src="../ui/ctf-ticket-bot.png" width="44" height="44" alt="Ehekatl sealed clover ticket"></p>

<h1 align="center">Codex Execution &amp; Deployment Runbook: CTF Ticket Discord Bot</h1>

<p align="center"><a href="../../README.md">Ehekatl CTF Ticket Bot</a> · <a href="../README.md">Guides</a> · <a href="../STATUS.md">Release guide</a> · <a href="../VERSIONS.md">Versions</a></p>

This runbook governs the end-to-end execution and deployment of the **$0/month** serverless CTF ticket bot (`ctf-ticket-bot/`) on **Cloudflare Workers**. Challenge submissions are checked inside the Worker and the results appear in their private Discord threads.

## Execution Model: Codex Autonomous Delivery

- **Full Execution by Codex**: Codex owns and executes every local, CLI, code, configuration, testing, and deployment step in this proposal from start to finish.
- **Website Authorization Checkpoints Only**: Codex should pause for the user **only** where interactive website login, OAuth approval, or dashboard-generated credentials are required (tagged `[Human Auth Required]` below).
- **Autonomous Reasoning & Rework Mandate**: Whenever Codex encounters deployment difficulties, API/SDK changes, runtime limits, or a better technical approach, Codex is explicitly authorized to reason through the issue and apply fixes, improvements, updates, upgrades, or structural reworks to the baseline proposal. Summarize any deviations and the rationale once deployment succeeds.

## Prerequisites

- **Node.js 22+** (required for `node --env-file=.dev.vars`; Codex verifies via `node -v`)
- A free [Discord Developer Portal](https://discord.com/developers/applications) account and admin permissions on the target CTF Discord server
- A free [Cloudflare account](https://dash.cloudflare.com/sign-up) (no credit card or custom domain required—uses a free `*.workers.dev` URL)

## Step 1: Create the Discord Application and Bot `[Human Auth Required]`

Codex should prompt the user to complete these Discord Developer Portal actions and return `DISCORD_APPLICATION_ID`, `DISCORD_PUBLIC_KEY`, and `DISCORD_BOT_TOKEN`:

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) → **New Application** (e.g., `CTF Ticket Bot`) → **Create**.
2. On **General Information**, copy:
   - **Application ID** (`DISCORD_APPLICATION_ID`)
   - **Public Key** (`DISCORD_PUBLIC_KEY`)
3. On **Bot**, click **Reset Token**, confirm, and copy the **Bot Token** (`DISCORD_BOT_TOKEN`). No Privileged Gateway Intents are needed because the bot uses [HTTP Interactions](https://docs.discord.com/developers/interactions/overview).
4. On **OAuth2 → URL Generator**:
   - **Scopes**: `bot`, `applications.commands`
   - **Bot Permissions**: `View Channels`, `Send Messages`, `Send Messages in Threads`, `Create Public Threads`, `Create Private Threads`, `Manage Threads`, `Embed Links`, `Read Message History`
   - Open the generated URL and authorize the bot into the CTF server.

## Step 2: Gather Discord Server IDs `[Human Auth Required]`

With **User Settings → Advanced → Developer Mode** enabled in Discord, the user creates/selects the following and hands the numeric IDs to Codex (along with the Server ID `DISCORD_GUILD_ID`):

| Server Item | Channel / Role Type | Purpose | Config Variable in `wrangler.toml` |
| :--- | :--- | :--- | :--- |
| `#challenge-review` | Standard **Text Channel** | Parent channel for **private threads** (New/Modify CTF Challenges — prevents flag spoilers) | `CHALLENGE_REVIEW_CHANNEL_ID` |
| `#platform-tickets` | **Forum Channel** | Public, searchable threads for Platform Feature Q&As and Bug Reports | `PLATFORM_FORUM_CHANNEL_ID` |
| `@Challenge-Reviewer` | **Role** | Required for claiming, requesting changes, approving, and archiving tickets | `REVIEWER_ROLE_ID` |
| `#submit-ticket` | Standard **Text Channel** | Optional channel for pinning the `/ticket-panel` launcher menu | *(none needed)* |

## Step 3: Configure and Verify Locally `[Codex Automated]`

Codex executes the following automatically (and adapts dependencies, compatibility dates, or modal/API schemas if newer versions or runtime errors require it):

1. From the fixed bot checkout, install the locked dependencies and run the local tests:

```bash
cd ctf-ticket-bot
npm ci
npm test
```

2. Populate `TICKET_GUILD_ID`, `CHALLENGE_REVIEW_CHANNEL_ID`, `PLATFORM_FORUM_CHANNEL_ID`, `REVIEWER_ROLE_ID`, and `PLATFORM_FAQ_URL` in `wrangler.toml`.
3. Create `.dev.vars` from `.dev.vars.example` with the user-provided Discord IDs/tokens (never commit `.dev.vars`).

## Step 4: Authenticate and Deploy to Cloudflare Workers `[Mixed: Auth + Codex Automated]`

1. **`[Human Auth Required]`** Codex runs `npx wrangler login` and asks the user to approve the Cloudflare OAuth browser prompt (or accepts an existing `CLOUDFLARE_API_TOKEN` if already configured).
2. **`[Codex Automated]`** Codex uploads production secrets to Cloudflare Workers and deploys:

```bash
printf '%s' "$DISCORD_PUBLIC_KEY" | npx wrangler secret put DISCORD_PUBLIC_KEY
printf '%s' "$DISCORD_APPLICATION_ID" | npx wrangler secret put DISCORD_APPLICATION_ID
printf '%s' "$DISCORD_BOT_TOKEN" | npx wrangler secret put DISCORD_BOT_TOKEN
npm run deploy
```

3. **`[Codex Automated]`** Codex captures the deployed `https://ctf-ticket-bot.<subdomain>.workers.dev` URL, verifies `GET` health check (`200 OK`), and registers the slash commands:

```bash
node --env-file=.dev.vars scripts/register-commands.js
```

## Step 5: Link Discord Interactions Endpoint `[Human Auth Required]`

Codex provides the deployed Worker URL to the user to paste into **Discord Developer Portal → General Information → Interactions Endpoint URL** and click **Save Changes**.

- If Discord rejects the `PING` handshake, Codex inspects `npx wrangler tail` logs, diagnoses signature/header/runtime issues, patches `src/index.js`, redeploys, and asks the user to retry **Save Changes**.
- Once saved, test `/ticket-panel` in `#submit-ticket` and `/ticket` in any channel.

## Codex Troubleshooting & Improvement Matrix

If Codex hits any of the following during deployment, it should diagnose, patch, or rework automatically where possible before escalating to the user:

| Symptom | Likely Cause | Codex Recovery / Escalation |
| :--- | :--- | :--- |
| Discord rejects **Interactions Endpoint URL** | Wrong `DISCORD_PUBLIC_KEY` or Ed25519 verification error | Inspect `npx wrangler tail`, verify `verifyKey` / Web Crypto handling, re-upload `DISCORD_PUBLIC_KEY`, redeploy. |
| `HTTP 403` creating ticket thread | Bot role missing thread permissions on target channel | Report the exact missing permission (`Create Private Threads`, `Send Messages in Threads`, `Manage Threads`) for the user to toggle in Discord. |
| `HTTP 400` creating ticket thread | Wrong channel type (`#challenge-review` must be Text; `#platform-tickets` must be Forum) | Detect channel type via Discord REST API `GET /channels/{id}`, warn user, or adapt routing logic if the user prefers Forum-only or Text-only channels. |
| Reviewers not auto-added to private threads | Large role or missing `REVIEWER_ROLE_ID` | Verify `REVIEWER_ROLE_ID` in `wrangler.toml`; if role mention doesn't invite, upgrade Worker to explicitly call `PUT /channels/{thread_id}/thread-members/{user_id}`. |
| Slash commands missing in Discord | Guild command sync or stale client cache | Re-run `scripts/register-commands.js`, inspect HTTP response, and verify `DISCORD_GUILD_ID`. |

## Published challenge catalog

Use the same Discord server ID for `TICKET_GUILD_ID` on the Worker and `DISCORD_GUILD_ID` during command registration. Configure a dedicated random Worker secret named `TICKET_CATALOG_TOKEN`. On the CTF website set `TICKET_CATALOG_SHA256` to the lower-case hexadecimal SHA-256 digest of the exact token bytes. Only the Worker needs the token itself. Redeploy the website after updating its environment. Verify that a request without the token returns HTTP 401, then open the picker in Discord and select a published entry. Preserve the configured channel and role IDs on each deployment.
