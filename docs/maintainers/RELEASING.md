<p align="center"><img src="../ui/ctf-ticket-bot.png" width="44" height="44" alt="Ehekatl sealed clover ticket"></p>

<h1 align="center">Release workflow</h1>

<p align="center"><a href="../../README.md">Ehekatl CTF Ticket Bot</a> · <a href="../README.md">Guides</a> · <a href="README.md">Maintainers</a> · <a href="../STATUS.md">Release guide</a></p>

1. Confirm the owner-selected target against the [version registry](../_meta/versions.json), package.json, package-lock.json and existing remote tags. Use the full suffix for a published development milestone. Release candidates are internal. A documentation revision keeps its parent version.
2. Run `npm ci`, `npm test` and `npx wrangler deploy --dry-run`. Verify each changed interaction in Discord using synthetic data. Record the environment, Worker version and any configuration or untested path in the release report.
3. Update the status, version registry and current CHANGELOG.md. Start with `## vX.Y.Z (YYYY-MM-DD)`, a separate descriptive level-one title and a short outcome. Include Added, Changed, Fixed, Removed, Tests, Verified and Known limitations as level-three headings, in that order. Use a “None” bullet for an empty section. End with the BCM version code and npm package version as described in [the changelog guidelines](CHANGELOG_GUIDELINES.md).
4. Run `npm run docs:check`. Stage the intended files, review the diff for private data and commit with an imperative subject. Preserve the preceding changelog under its existing tag.
5. When authorized, create an annotated tag on the verified commit, push main and that tag, then publish the GitHub Release. The release title equals the full tag and its body is the tagged CHANGELOG.md verbatim. Mark published development versions as prereleases.
6. Verify the remote tag's peeled commit, release title, body and prerelease status. If distributing an asset, record and verify its filename, size and SHA-256. GitHub publication and Cloudflare deployment require separate verification.
