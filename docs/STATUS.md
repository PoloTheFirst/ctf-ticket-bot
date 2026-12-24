<h1 align="center">Ehekatl CTF Ticket Bot · Release guide</h1>

<p align="center"><a href="../README.md">Home</a> · <a href="README.md">Guides</a> · <a href="VERSIONS.md">Versions</a> · <a href="FILE_INDEX.md">Files</a></p>

[GitHub Latest · v1.1.6](https://github.com/PoloTheFirst/ctf-ticket-bot/releases/tag/v1.1.6) · [Source 1.1.7-dev.1](../README.md)

## v1.1.6

The guide distinguishes private review threads from public support and explains which commands to use at each step.

[Release notes and downloads](https://github.com/PoloTheFirst/ctf-ticket-bot/releases/tag/v1.1.6) · [Tagged files](https://github.com/PoloTheFirst/ctf-ticket-bot/tree/v1.1.6) · [History](https://github.com/PoloTheFirst/ctf-ticket-bot/commits/cf681e6d2fdb5934d0d57067538286e81f3fc56d/)

## Getting started

1. Use `/ticket` or choose the shared launcher in Discord.
2. Pick a new challenge, an edit or a question. Review the destination before you submit.
3. Keep unpublished challenge material in private review threads.

If an entry has changed since you opened the form, reopen the picker and select the current version.

Source **1.1.7-dev.1** · Build **1010601**

Unreleased source changes are tracked separately from GitHub Latest. Use the tagged files above to reproduce v1.1.6.

This release has no attached packages. Use the tagged files for a source checkout.

## Project records

[Working notes](../CHANGELOG.md) · [Version history](VERSIONS.md)

<details>
<summary>Earlier reviews, test scope and outstanding work</summary>

Reviewed 2026-12-24 (Asia/Hong_Kong).

### Unreleased 1.1.7-dev.1

Build 1010601. The private picker rejects stale or ambiguous catalogs. Maintainers can preview guild command replacement offline. [Published v1.1.6](history/v1.1.6/CHANGELOG.md).

### Release source

v1.1.6 · Build 1010600. The guide distinguishes private review threads from public support and explains which commands to use at each step.

### Local verification

The Worker tests use signed synthetic interactions and a mock website binding. Command preview runs offline. Neither check changes a live Discord guild.

### Next steps

1. Inspect the offline command preview before registering commands in a guild.
2. Before the next release, verify the tagged source, release title, notes and download list against GitHub.

</details>
