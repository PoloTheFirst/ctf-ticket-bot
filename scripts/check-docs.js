import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = file => fs.readFileSync(file, 'utf8');
const registry = JSON.parse(read('docs/_meta/versions.json'));
const version = JSON.parse(read('package.json')).version;
const release = registry.versions.find(item => item.tag === registry.current);
assert.equal(release.packageVersion, version);
assert.equal(release.tag, 'v' + version);
assert.equal(JSON.parse(read('package-lock.json')).packages[''].version, version);
const changelog = read('CHANGELOG.md');
assert.ok(changelog.startsWith('## ' + release.tag + ' ('));
assert.deepEqual([...changelog.matchAll(/^### (.+)$/gm)].map(match => match[1]),
  ['Added', 'Changed', 'Fixed', 'Removed', 'Tests', 'Verified', 'Known limitations']);
assert.ok(changelog.trimEnd().endsWith(`**Git tag / package version: ${release.tag} / ${version}.**`));
for (const record of registry.versions) assert.ok(fs.existsSync(record.report), record.report);
for (const file of ['README.md', 'AGENTS.md', 'docs/STATUS.md', 'docs/maintainers/AUTHORING.md', 'docs/maintainers/RELEASING.md']) {
  for (const [, target] of read(file).matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    if (!target.startsWith('https:')) assert.ok(fs.existsSync(path.resolve(path.dirname(file), target)), file + ' -> ' + target);
  }
}
console.log('Version identity, changelog structure, report index and local documentation links verified.');
