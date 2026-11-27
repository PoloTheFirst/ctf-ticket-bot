## v1.0.2 (2026-11-28)

# Website categories and optional tags for new challenges

Enter a challenge title, choose a website category and optionally add custom tags when opening a new review ticket.

### Added

- A Category dropdown populated from the public Ehekatl CTF Player journal, including categories with no published challenges.
- An optional Custom Tags textbox. Separate tags with commas. Repeated tags and the selected category are removed. The website allows four custom tags, or five for Misc, with up to 40 characters each.

### Changed

- Challenge Title has its own textbox. The private review thread uses the title as its name and displays the category and custom tags in its summary.
- The form uses two pages. Creators can edit the private draft before entering their attachment link and flag format.

### Fixed

- None.

### Removed

- The combined Challenge Title & Category field from new submissions.

### Tests

- All 24 local tests passed. A local Workers runtime verified category extraction and rejection of unusable lists. The Wrangler dry-run build passed.

### Verified

- Worker `7cbac628-d515-41ef-9221-713a453e896e` displayed all seven website categories in order. A synthetic Discord draft accepted blank tags and an edit with comma-separated tags. The final private ticket displayed the selected category and deduplicated tags, and all four pre-checks passed.

### Known limitations

- The category picker needs the public homepage’s category inventory and supports up to 25 categories. A private retry is available if the list cannot be loaded.
- The production public support forum remains unconfigured.

**Git tag / package version: v1.0.2 / 1.0.2.**
