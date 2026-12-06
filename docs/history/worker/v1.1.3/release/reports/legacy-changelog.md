## v1.1.3 (2026-11-28)

# Preserve the selected category in challenge tickets

The category picked in Discord is carried through to the private draft and review thread.

### Added

- A regression check covers selecting Misc after Crypto and submitting without a category input.

### Changed

- The form displays the category chosen in the private picker. Use the picker to change categories.

### Fixed

- The first option in the modal could replace the category selected in the picker. The Worker now binds the form to the picker selection when the form opens.

### Removed

- The duplicate category dropdown inside the new-challenge form.

### Tests

- All 29 local tests passed, including the picker-to-draft regression and compatibility for an older form already open during deployment. The Wrangler dry run passed.

### Verified

- On Worker `d8bd3e66-4e80-40c9-b63b-af31d1e7c97c`, picking Misc once saved Misc on the first draft and in exactly one private thread. All four pre-checks passed. The reviewer action closed and locked the synthetic thread.

### Known limitations

- The production public support forum remains unconfigured.

**Git tag / package version: v1.1.3 / 1.1.3.**
