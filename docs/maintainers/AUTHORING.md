# Authoring and evidence

Use the owner-selected version from the [registry](../_meta/versions.json). Start from the template for a [prompt](templates/prompt.md), [report](templates/report.md), [guide](templates/guide.md) or [handoff](templates/handoff.md). Create the record that the task needs. Keep maintained guides alongside their subject and index release evidence from [status](../STATUS.md).

Place dated records under `docs/history/<tag>/<category>/<kind-plural>/`. Name each file `YYYY-MM-DD__<tag>__<category>__<topic>__<kind>__rNN.md`. A new record starts at r01. To correct finalized evidence, preserve the original and add the next revision with a link to its predecessor. Older prompts and reports document past work. Current owner instructions determine what may be changed or published.

Record observable outcomes, tests, environment and unresolved limitations. Omit server IDs, member identities, private thread links, credentials and actual submissions from public evidence. Run `npm run docs:check` after editing the registry, release notes or status.
