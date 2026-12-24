## v1.1.7-dev.1 (2026-12-24)

# Preview guild commands and check the private challenge picker

Unreleased development build. Maintainers can inspect the guild command list offline. The picker checks the website catalog before showing challenge choices.

Release details
---------------

### Added

- Run `node scripts/register-commands.js --preview` to inspect the proposed guild command list.
- The [catalog diagnostic](docs/ARCHITECTURE.md#website-and-ticket-contracts) reports a count or a suggested recovery step without showing ticket data or credentials.
- The [original v1.1.6 release notes](docs/history/v1.1.6/CHANGELOG.md) are available in the history directory.

### Changed

- The archive indexes show versions and build codes together.

### Fixed

- The picker rejects stale responses, duplicate challenge IDs and malformed choices before opening an edit form.
- The public documentation index now skips local prompt folders, keeping private file names and digests off the public branch.
- The release archive identifies each request by version, build and date.

### Removed

- No application features were removed.

### Tests

- Signed Discord fixtures cover private routing, invalid choices and catalog failures. Separate tests check command preview and the public documentation index.
- Check archive membership, status, build codes and the original file digests.

### Verified

- The v1.1.6 changelog matches the tagged file byte for byte.

### Known limitations

- This source is unreleased. The installation guide still covers v1.1.6.
- Local tests use synthetic requests. They do not verify a live guild or website.

**Version code/name: 1010601 / 1.1.7-dev.1.**
