## v1.1.2 (2026-11-28)

# Retry temporary website failures in ticket pickers

The ticket bot acknowledges Discord immediately and retries a temporary website failure once.

### Added

- A shared, bounded retry for HTTP 502, 503 and 504 on website GET requests through the existing service binding.

### Changed

- New-challenge categories load in a private picker before the form opens. Choosing a category opens the form with that choice selected.
- Persistent failures show a private retry instruction. Modification submissions still revalidate the selected challenge before creating a thread.

### Fixed

- A transient website error can now recover without asking the user to restart the interaction.

### Removed

- None.

### Tests

- All 28 local tests passed. Discord fixtures covered recovery after a 503, persistent 503, no retry on 401, redirect rejection, withdrawal before submission and exactly one ticket after a successful revalidation retry. The Wrangler dry run passed.

### Verified

- Production Worker `acb10ca6-9e3c-412e-a367-20e780c8ebf1` served all seven categories and opened a preselected form. All 18 modification options matched the authorized production catalog in order. An anonymous catalog request returned HTTP 401.

### Known limitations

- Production verification stopped before ticket submission. Outage and delivery cases were exercised with local fixtures.

**Git tag / package version: v1.1.2 / 1.1.2.**
