<!-- ATELIER-COCKPIT:BEGIN adapter=codex-repo hash=0848bfb482bbc29fcaaf0f4648f6031fcb484973baa67a2b2abba56188c01c26 -->
1. Before editing, run `atelierctl governance check-alarm`. Halt on `CRITICAL_ALARM` unless `override_confirmed: true`.
2. Run `atelierctl lint --repo .` and `atelierctl governance audit --repo .`. Resolve every failing rule and verify both exit 0.
3. Run project tests, record verified status with `atelierctl project sync` and obtain explicit approval before publishing or syncing external repositories.
4. For schema v2 releases, run `atelierctl fleet verify --repo . --json`. Resolve failing or missing release evidence, including README, changelog and docs_synced_version. Keep unverified forward targets open until GitHub Latest, commit, notes and downloads agree.
5. Atelier Universe apps use Material 3 Expressive and a dedicated symbolic Atelier icon per repository. Ehekatl keeps its own lore-based artwork. Respect archival, upstream and system configuration boundaries.
6. Record source review, target tests and delivery separately for each component, edition and platform. A design declaration or build file proves only metadata. For release acceptance require current target results, accessible light and dark UI evidence where applicable, tested error recovery, versioned boundaries, health, redaction and rollback. Use `atelierctl fleet verify --repo . --level tested --json` with the updated verifier and verify actual delivery separately. Keep missing, blocked, failed or stale results open.
7. When the owner completes a stable version or moves to a patch, inspect `atelierctl release list` before advancing. If no decision exists, pin the current commit and notes with `atelierctl release review --project ID --tag TAG --event complete` or `--event next-patch` on the updated daemon. Preserve existing decisions. Review original notes and download hashes before selecting a channel. Never publish without explicit authorization for that target. After approval verify the actual GitHub Latest pointer, peeled tag, title, notes and downloads. Never demote a newer stable.
<!-- ATELIER-COCKPIT:END -->

# Codex Agent Mandate — CTF Ticket Discord Bot

1. **Autonomous End-to-End Execution**: You are responsible for executing and completing the entire setup, configuration, testing, and deployment of this project (`ctf-ticket-bot`).
2. **Human Checkpoints Only for Website Authorization**: Pause and ask the user **only** when interactive website login, OAuth consent, or dashboard-generated credentials/IDs are required (Discord Developer Portal, Cloudflare `wrangler login`).
3. **Reasoning & Continuous Improvement**: When you encounter difficulties, API changes, permission/runtime constraints, or opportunities to improve reliability, security, or UX during deployment, use your own reasoning to generate and implement solutions, improvements, updates, upgrades, or reworks on top of the current proposal. Clearly summarize any changes made and why.

## Repository management

Start with the [project status](docs/STATUS.md), [release workflow](docs/maintainers/RELEASING.md) and the working tree. The owner selects version targets. Use focused commits, annotated tags and a single current entry in CHANGELOG.md. Keep completed milestones in Git history.

Use the [authoring guide](docs/maintainers/AUTHORING.md) for prompts, reports, guides and handoffs. Preserve finalized evidence and unrelated work. Separate local tests, a deployed Worker, Discord installation and live interaction tests in every release report. Use synthetic examples. Keep credentials, server member details, ticket contents and private URLs out of this public repository.

## Build & Verify

Run the locked check in [Quick Commands](README.md#quick-commands), `python3 tools/version_code.py --check` and `python3 tools/docs/manage.py check` from the checkout root. Follow [the release workflow](docs/maintainers/WORKFLOW.md) and [authoring rules](docs/maintainers/AUTHORING.md) when updating current facts or archived evidence.

## Atelier Cockpit project status

At creation, a milestone or a handoff, run `atelierctl project sync --repo "$PWD" --status 'Short verified status'`. If the CLI is unavailable, commit one verified line in docs/ATELIER_STATUS.md.

## Stable releases

Before advancing the version, check unresolved earlier targets in `atelierctl release list` and follow the [release workflow](.agent/workflows/atelier-release.md). Keep each forward target open until GitHub Latest, peeled tag commit, notes and download hashes agree. Get explicit permission before external changes.
