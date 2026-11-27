# Codex Agent Mandate — CTF Ticket Discord Bot

1. **Autonomous End-to-End Execution**: You are responsible for executing and completing the entire setup, configuration, testing, and deployment of this project (`ctf-ticket-bot`).
2. **Human Checkpoints Only for Website Authorization**: Pause and ask the user **only** when interactive website login, OAuth consent, or dashboard-generated credentials/IDs are required (Discord Developer Portal, Cloudflare `wrangler login`).
3. **Reasoning & Continuous Improvement**: When you encounter difficulties, API changes, permission/runtime constraints, or opportunities to improve reliability, security, or UX during deployment, use your own reasoning to generate and implement solutions, improvements, updates, upgrades, or reworks on top of the current proposal. Clearly summarize any changes made and why.

## Repository management

Start with the [project status](docs/STATUS.md), [release workflow](docs/maintainers/RELEASING.md) and the working tree. The owner selects version targets. Use focused commits, annotated tags and a single current entry in CHANGELOG.md. Keep completed milestones in Git history.

Use the [authoring guide](docs/maintainers/AUTHORING.md) for prompts, reports, guides and handoffs. Preserve finalized evidence and unrelated work. Separate local tests, a deployed Worker, Discord installation and live interaction tests in every release report. Use synthetic examples. Keep credentials, server member details, ticket contents and private URLs out of this public repository.
