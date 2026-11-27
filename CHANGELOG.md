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

- The catalog request uses the redirect handling supported by Cloudflare Workers. A live test caught a runtime error that prevented the dropdown from loading.
- The Worker restricts review actions and feedback submission to members with the configured role.

### Removed

- The original GitHub Actions pre-check and its ticket payload. The Worker checks submissions locally.

### Tests

- All 14 local interaction tests passed. They cover catalog pagination, empty and failed results, stale selection, server restriction, reviewer authorization and private pre-checks.

### Verified

- Cloudflare Worker `5e37190a-d6fc-4344-8e19-98091b656286` displayed all 18 titles and categories returned by the production catalog in the same order in Discord. Selecting a challenge opened the modification form. The form was closed without filing a ticket.
- On the preceding deployed Worker, a synthetic submission created a private Discord thread with all four checks. The same account received a private denial without the reviewer role and successfully claimed the ticket after a temporary assignment. The temporary role was removed.

### Known limitations

- The production installation has no platform forum configured. Public support tickets require an operator to configure that channel.

**Git tag / package version: v1.0.0 / 1.0.0.**
