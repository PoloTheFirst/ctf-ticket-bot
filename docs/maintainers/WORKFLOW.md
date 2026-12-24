<p align="center"><img src="../ui/ctf-ticket-bot.png" width="44" height="44" alt="Ehekatl sealed clover ticket"></p>

<h1 align="center">Maintainer workflow</h1>

<p align="center"><a href="../../README.md">Ehekatl CTF Ticket Bot</a> · <a href="../README.md">Guides</a> · <a href="README.md">Maintainers</a> · <a href="../STATUS.md">Release guide</a></p>

From the checkout root, review the current facts and pending work in [status](../STATUS.md). Update `docs/_meta/status.json` when verification or the next action changes. Put stable usage instructions in maintained guides and release-specific evidence in the archive.

Run these commands from the checkout root in a POSIX shell after an edit batch:

```sh
python3 tools/version_code.py --check
python3 tools/docs/manage.py refresh
python3 tools/docs/manage.py check
```

Commit the source documents, the registry changes and the regenerated index together. Run the project's locked tests and include the observed results in its current release notes. After a milestone, update the monitor with `atelierctl project sync --repo "$PWD" --status 'Short verified status'`.
