## v1.1.1 (2026-11-28)

# Restore both Discord challenge pickers

The ticket Worker can now read the production website from inside Cloudflare.

### Added

- The `CTF_SITE` HTTP service binding connects the ticket bot to the `ehekatl-ctf` Worker.

### Changed

- Both website readers use the bound service. The homepage request is anonymous and the catalog request uses the existing dedicated bearer credential with redirects disabled.

### Fixed

- Opening a new challenge form or requesting the published modification list could previously return an unavailable message even when the website was healthy.

### Removed

- None.

### Tests

- All 25 local tests passed, including a fixture for the bound service, redirect rejection, catalog pagination and stale selections. The Wrangler dry run included the website service binding.

### Verified

- Production Worker `6e018dd3-e875-4486-a6df-00f9ff58bbd0` served both dropdowns in Discord. The new form showed all seven website categories. All 18 title and category pairs in the modification menu matched the authenticated published catalog in order.

### Known limitations

- The verification stopped at the dropdowns. The production public support forum remains unconfigured.

**Git tag / package version: v1.1.1 / 1.1.1.**
