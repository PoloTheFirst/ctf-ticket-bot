## v1.0.0 (2026-11-28)

# Private challenge tickets with published challenge selection

Discord members can submit challenges, choose an existing published challenge for modification and receive a pre-check in their private review thread.

### Added

- Guild commands for individual tickets and a shared launcher panel.
- A private published-challenge dropdown with previous and next pages. The chosen ID stays attached to the modification request.
- Role-gated review controls and platform support tickets for a configured forum.

### Changed

- Modification tickets use website challenge IDs and recheck eligibility before creating the private thread.

### Fixed

- The Worker restricts review actions and feedback submission to members with the configured role.

### Removed

- The original GitHub Actions pre-check and its ticket payload. The Worker checks submissions locally.

### Tests

- All 14 local interaction tests passed. They cover catalog pagination, empty and failed results, stale selection, server restriction, reviewer authorization and private pre-checks.

### Verified

- On the preceding deployed Worker, a synthetic submission created a private Discord thread with all four checks. The same account received a private denial without the reviewer role and successfully claimed the ticket after a temporary assignment. The temporary role was removed.

### Known limitations

- Production verification of the published-challenge picker is pending. Public support tickets require a configured forum channel.

**Git tag / package version: v1.0.0 / 1.0.0.**
