## v1.1.0 (2026-11-28)

# Use the Cloudflare website for ticket pickers

Both Discord ticket pickers now use the Ehekatl CTF v2.0.0 production website.

### Added

- A regression test verifies the exact destination and credential handling for both website reads and rejects redirects.

### Changed

- The new-challenge form reads categories from the public Cloudflare homepage. The modification picker and submission check read the published catalog on the same origin.

### Fixed

- Both readers now use one website origin so they move together when the site changes hosts.

### Removed

- The previous website origin from active bot source and tests.

### Tests

- All 25 local tests passed. Synthetic Discord fixtures exercised a 28-entry picker over two pages, rejected a withdrawn selection before thread creation and checked reviewer access. The Worker dry-run build passed.

### Verified

- The Worker parser read all seven categories from raw production HTML. The catalog returned HTTP 401 anonymously and 18 unique records with IDs, titles and categories using the existing catalog credential.
- Cloudflare routed all production traffic to ticket Worker version `ca09cb99-d370-44ea-95ee-ccbef42bac20`. The existing interactions endpoint answered its health check.

### Known limitations

- Discord delivery for this release was verified with fixtures. The production public support forum remains unconfigured.

**Git tag / package version: v1.1.0 / 1.1.0.**
