## v1.1.4 (2026-12-06)

# Versioned maintenance records and release checks

Maintainers can verify the project version, find its operating procedures and detect changes to archived evidence from a local checkout.

### Added

- Added a release registry that preserves all seven existing ticket reports and the previous changelog.

### Changed

- The deployment guide now lives under docs/guides. Both npm documentation-check aliases use the shared validator.

### Fixed

- None.

### Removed

- Retired the standalone JavaScript documentation checker.

### Tests

- `npm test` passed all 29 existing application tests.

### Verified

- The version check and the documentation refresh/check passed in the local release checkout.

### Known limitations

- The local tests use simulated Discord and Worker requests. Live interactions and production deployment were outside this release.

**Version code/name: 1010400 / 1.1.4.**
