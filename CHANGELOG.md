## v1.0.1 (2026-11-28)

# Difficulty and hint choices for new challenge tickets

Creators can file a new challenge without sharing an attachment folder or disclosing its flag format.

### Added

- Difficulty dropdown with 1 star / 50 pts, 2 stars / 100 pts, 3 stars / 200 pts, 4 stars / 300 pts and 5 stars / 500 pts.
- Hints dropdown with Guided Hints and Independent Hints.

### Changed

- Renamed the attachment field to **Attachment Folder Link (Google Drive)** and made it optional.
- Renamed the flag field to **Flag Format**. It shows the sample `Format: ehekatl{}`, accepts other prefixes and advises creators to enter `N/A` to withhold the format.
- The private ticket summary and Worker pre-check reflect the selected difficulty, attachment, flag format and hint mode.

### Fixed

- A blank attachment and an explicitly withheld flag format now pass the new-challenge pre-check.

### Removed

- Free-text difficulty, hint text and decoy/spoiler notes from the new-challenge form.

### Tests

- All 21 local interaction tests passed, including every difficulty, both hint modes, custom flag formats and invalid inputs. The Worker dry-run build passed.

### Verified

- Production Worker `b27b2e0e-810f-42ba-a1ee-4ae5e8633b7e` displayed all seven choices across the two dropdowns. A live synthetic submission with 4 stars / 300 pts, Guided Hints, no attachment and `N/A` opened a private Discord thread and passed all four checks.

### Known limitations

- Public platform support tickets require a configured forum. The production server has no platform support forum configured.

**Git tag / package version: v1.0.1 / 1.0.1.**
