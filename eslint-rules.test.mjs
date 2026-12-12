// Shared smoke tests for the exact flat profile next to this file.
import assert from 'node:assert/strict';
import {describe, it, test} from 'node:test';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ESLint, RuleTester} from 'eslint';
import {boundaryRule} from './eslint.config.mjs';

RuleTester.describe = describe;
RuleTester.it = it;
const invalid = (source, messageId) => ({code: source, errors: [{messageId}]});
const quoted = value => JSON.stringify(value);
const local = ['http:', '', '127.0.0.1:8731', 'v1'].join('/');
const account = ['', 'home', 'example', 'file'].join('/');
new RuleTester().run('atelier/portable-address', boundaryRule, {
  valid: [
    'open("~/documents")',
    'connect("https://localhost.example.org/api")',
    'connect(settings.url)',
    'open("$HOME/work")',
  ],
  invalid: [
    invalid('connect(' + quoted(local) + ')', 'loopback'),
    invalid('connect("http:" + "//local" + "host:5000")', 'loopback'),
    invalid(['connect(`ws:', '', '[::1]:${port}/`)'].join('/'), 'loopback'),
    invalid('open(' + quoted(account) + ')', 'home'),
    invalid('open("/Us" + "ers/" + "example/file")', 'home'),
  ],
});

const eslint = new ESLint({cwd: dirname(fileURLToPath(import.meta.url))});
async function findings(code, filePath = 'probe.mjs') {
  const [result] = await eslint.lintText(code, {filePath});
  assert.equal(result.fatalErrorCount, 0);
  return result.messages;
}

test('only a targeted, described and used inline exception is accepted', async () => {
  const prefix = ['eslint', 'disable'].join('-');
  const inline = '// ' + prefix + '-next-line ';
  const call = '\nmissing();';
  assert.ok((await findings('/* ' + prefix + ' */' + call)).some(m => m.severity === 2));
  assert.ok((await findings(inline + 'no-undef' + call)).some(m => m.ruleId?.endsWith('/require-description')));
  assert.ok((await findings(inline + 'no-undef -- probe\nvoid 0;')).some(m => m.message.includes('Unused')));
  assert.deepEqual(await findings(inline + 'no-undef -- external test fixture' + call), []);
});

test('official language plugins report malformed documents', async () => {
  for (const [file, source, id] of [
    ['probe.json', '{"x": 1, "x": 2}', 'json/no-duplicate-keys'],
    ['probe.css', 'a {}', 'css/no-empty-blocks'],
    ['probe.md', '![](./image.png)', 'markdown/require-alt-text'],
  ]) assert.ok((await findings(source, file)).some(m => m.ruleId === id), id);
});

const config = await eslint.calculateConfigForFile('probe.mjs');
if (config.plugins['jsx-a11y']) {
  test('accessibility and hook misuse are errors under ESLint v10', async () => {
    const problems = await findings('export function View() { if (window.name) useState(); return <img src="x" />; }', 'probe.jsx');
    for (const id of ['jsx-a11y/alt-text', 'react-hooks/rules-of-hooks'])
      assert.ok(problems.some(m => m.ruleId === id && m.severity === 2), id);
  });
}
if (config.rules['no-restricted-syntax']) {
  test('Tauri commands are only available through typed IPC', async () => {
    for (const code of ['invoke("demo")', 'window.__TAURI__.core.invoke("demo")',
      'window["__TAURI_INTERNALS__"]["invoke"]("demo")', 'import("@tauri-apps/api/core")']) {
      assert.ok((await findings(code)).some(m => m.ruleId === 'no-restricted-syntax'), code);
    }
    assert.ok((await findings('import {invoke as call} from "@tauri-apps/api/core"; call("demo");'))
      .some(m => m.ruleId === 'no-restricted-imports'));
    assert.deepEqual(await findings('import {list} from "./ipc.js"; await list("projects");'), []);
  });
}

if (config.plugins['jsx-a11y'] && (await eslint.calculateConfigForFile('theme/base.css'))?.processor?.meta?.name === 'atelier-theme-context') {
  test('CSS checks resolve shared design tokens and preserve all original source locations', async () => {
    assert.deepEqual(await findings('a { color: var(--ac-ink); }', 'theme/base.css'), []);
    const invalid = await findings('\na { color: var(--no-such-ink); }', 'theme/base.css');
    assert.ok(invalid.some(m => m.ruleId === 'css/no-invalid-properties' && m.line === 2));
  });
}
