---
description: Verify the release and record a local checkpoint.
---

# /atelier-release

Run the project checks, `atelier-daemon scan-secrets --all`, `atelierctl lint --repo .` and `atelierctl governance audit --repo .`.
Require exit 0 and record evidence with `atelierctl project sync --repo . --status 'Verified status'`.
Obtain explicit approval before pushing, creating a release or syncing another repository.

Run `atelierctl doctor`, `atelierctl lint --all` and `atelierctl lint --security`.

For Cockpit itself, verify the current manifest, skill set, token projections and service profile with `python3 tools/project_tokens.py --check` and `atelierctl governance audit --repo .`.
Verify both profiles with `atelierctl header render` and compare `atelierctl modules status` to the registered inventory. Exercise the Rust snapshots and IPC tests.
Refresh changed guide scenes and run `python3 tools/check_ui_fields.py`, `python3 tools/check_user_guide.py`, `python3 tools/check_contrast.py` and `node tools/check-blueprint-diagrams.mjs`. Exit on missing controls, stale capture evidence or broken diagrams.
Never mutate external services without explicit per-action approval.

## Mandatory pre-release and post-release continuity gate

1. **Before tagging**, run `atelierctl release-audit --repo .` and `atelierctl lint --repo .` offline. Compare stable `CHANGELOG.md` headings with local Git tags. Verify the `v1.0.0` baseline, each subsequent major and minor baseline, and intervening patch numbers. Only the declared current candidate may await its tag. Never skip a gap to ship the next patch.
2. **Before creating the tag**, run `atelierctl release-audit --remote --repo .` with authenticated GitHub access. For automation use `atelierctl release-audit --remote --repo . --format json`. Confirm repository identity and require complete evidence and exit 0. Compare the changelog, Git tags and GitHub Releases. Each pushed stable tag needs a published stable release, an exact tag title and a byte-for-byte match to its non-empty notes. Only the highest published stable version may hold Latest.
3. **Resolve gaps first.** Inspect the canonical history and exact `CHANGELOG.md` section at HEAD or the tag. Hold unreachable targets and missing notes for human review. A historical tag requires explicit approval, an unambiguous commit and verbatim notes. Never move or delete a tag, delete a release or invent notes. Only a human may approve a specific unrecoverable missing number below an existing published release. Record `version`, `reason` and `approved_by: human` in `governance.historical_sequence_waivers` in `atelier.yaml`. Never waive a new skip or a mismatch involving an existing tag or notes.
4. With explicit approval, backfill a verified older tag using `--verify-tag`, the exact title and `--notes-file` with the extracted bytes. Always pass `--latest=false` when a newer stable release exists. Repair an existing draft or incorrect metadata in place. Keep intended prereleases marked `--prerelease --latest=false` and internal development tags private. Verify each repair and repeat both pre-release checks.
5. **After publication**, run `atelierctl release-audit --remote --repo .` again and `atelierctl lint --repo . --published` at the tagged commit. Verify the new release, the absence of earlier gaps and the Latest badge. Require both exits to be 0 before recording successful closeout.

Use `atelierctl release-audit --remote --github OWNER/REPO` to check a named remote. For inventory evidence run `atelierctl modules status --remote --repo . --format json` or omit `--repo .` for the registered fleet. Local `atelierctl modules status` does not verify GitHub history.
