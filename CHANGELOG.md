## v1.1.5 (2026-12-12)

# Check release records for CTF Ticket Bot

The worker now checks its release evidence alongside its existing JavaScript tests.

### Added

- Added CI checks with Ruff, mypy and Taplo.
- Adopted ESLint 10 with zero warnings and a tracked baseline of 2 existing findings.
- Added regression tests for version codes, the active release and SHA-256 prompt verification.

### Changed

- Applied the same JavaScript rules to the bot and category data in CI.
- Applied the shared project blueprint and updated the agent instructions for the lint and governance checks.

### Fixed

- Upgraded the Wrangler development toolchain to 4.173.1 to resolve High advisories in its transitive dependencies. The Discord runtime dependency is unchanged.
- Made missing prompt records and inconsistent release identifiers fail the local release checks.

### Removed

- Archived the previous changelog at `docs/history/worker/v1.1.4/release/reports/previous-changelog.txt`.

### Tests

- Run `npm ci`, `npm audit --audit-level=high`, `npm test` and `npx wrangler deploy --dry-run`.
- Check Python with `ruff check`, `ruff format --check` and mypy. Validate TOML with `taplo fmt --check`.
- Run `node --test eslint-rules.test.mjs eslint-ratchet.test.mjs` and `npm run lint`.
- Run `python3 -m unittest discover -s tools -p test_release.py -v` and `python3 tools/docs/manage.py check`.

### Verified

- The updated lockfile passed the high-severity npm audit gate.
- The archived notes preserve the previous changelog bytes. The release registry pairs 1.1.5 with 1010500.

### Known limitations

- No Cloudflare deployment or live Discord interaction was performed.

**Version code/name: 1010500 / 1.1.5.**
