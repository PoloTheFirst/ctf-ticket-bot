// Atelier lint profile v1.11.0. Copy beside package.json. No remote plugin loader.
import {existsSync, readFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {defineConfig, globalIgnores} from 'eslint/config';
import js from '@eslint/js';
import globals from 'globals';
import comments from '@eslint-community/eslint-plugin-eslint-comments';
import json from '@eslint/json';
import css from '@eslint/css';
import markdown from '@eslint/markdown';

const root = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const dependencies = {...pkg.devDependencies, ...pkg.dependencies, ...pkg.peerDependencies};
const tauri = existsSync(new URL('./src-tauri/', import.meta.url)) || !!dependencies['@tauri-apps/api'];
const react = tauri || !!dependencies.react || !!dependencies['react-dom'];
const typed = !!dependencies.typescript || existsSync(new URL('./tsconfig.json', import.meta.url));
const scripts = ['**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}'];

// Selectors cannot reconstruct a string split over expressions. Inspect only
// syntactically known pieces, without evaluating code or fetching a URL.
function fragments(node, depth = 0) {
  if (depth > 32) return '\0';
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'BinaryExpression' && node.operator === '+')
    return fragments(node.left, depth + 1) + fragments(node.right, depth + 1);
  if (node.type === 'TemplateLiteral') {
    return node.quasis.map((q, i) => (q.value.cooked ?? q.value.raw) +
      (node.expressions[i] ? fragments(node.expressions[i], depth + 1) : '')).join('');
  }
  return '\0';
}

export const boundaryRule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      home: 'Use a home-relative path instead of embedding an account name.',
      loopback: 'Read the local endpoint from the configured service boundary.',
    },
  },
  create(context) {
    function inspect(node) {
      const parent = node.parent;
      if (parent.type === 'TemplateLiteral' || (parent.type === 'BinaryExpression' && parent.operator === '+')) return;
      const text = fragments(node);
      if (/\/(?:home|Users)\/[\w.-]+(?:\/|$)/u.test(text))
        context.report({node, messageId: 'home'});
      if (/\b(?:https?|wss?):\/\/(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])(?=[:/?#\0]|$)/iu.test(text))
        context.report({node, messageId: 'loopback'});
    }
    return {Literal: inspect, TemplateLiteral: inspect, 'BinaryExpression[operator="+"]': inspect};
  },
};

function errors(rules) {
  // Some upstream presets mix warnings with errors. Promote every warning.
  return Object.fromEntries(Object.entries(rules).map(([name, rule]) => {
    const [level, ...options] = Array.isArray(rule) ? rule : [rule];
    return [name, [level === 'warn' || level === 1 ? 'error' : level, ...options]];
  }));
}

const config = [
  globalIgnores([
    '**/node_modules/**', '**/dist/**', '**/target/**', '**/build/**', '**/coverage/**',
    '**/.next/**', '**/.astro/**', '**/.wrangler/**', '**/src-tauri/gen/**',
    '**/package-lock.json', '**/npm-shrinkwrap.json',
  ]),
  {linterOptions: {reportUnusedDisableDirectives: 'error', reportUnusedInlineConfigs: 'error'}},
  {
    files: scripts,
    extends: [js.configs.recommended],
    languageOptions: {
      globals: {...globals.browser, ...globals.node, ...globals.worker},
      parserOptions: {ecmaFeatures: {jsx: true}},
    },
    plugins: {
      '@eslint-community/eslint-comments': comments,
      atelier: {rules: {'portable-address': boundaryRule}},
    },
    rules: {
      ...errors(comments.configs.recommended.rules),
      '@eslint-community/eslint-comments/require-description': 'error',
      '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
      '@eslint-community/eslint-comments/no-use': ['error', {allow: ['eslint-disable-next-line', 'eslint-disable-line']}],
      'atelier/portable-address': 'error',
    },
  },
  {files: ['**/*.json'], language: 'json/json', plugins: {json}, rules: errors(json.configs.recommended.rules)},
  {files: ['**/*.jsonc', '**/tsconfig*.json'], language: 'json/jsonc', plugins: {json}, rules: errors(json.configs.recommended.rules)},
  {files: ['**/*.css'], language: 'css/css', plugins: {css}, rules: errors(css.configs.recommended.rules)},
  ...markdown.configs.recommended.map(c => ({...c, rules: errors(c.rules)})),
];

if (typed) {
  const ts = (await import('typescript-eslint')).default;
  config.push({
    files: ['**/*.{ts,mts,cts,tsx}'],
    extends: [...ts.configs.strictTypeChecked, ...ts.configs.stylisticTypeChecked],
    languageOptions: {parserOptions: {projectService: true, tsconfigRootDir: root}},
    rules: {
      '@typescript-eslint/ban-ts-comment': ['error', {
        'ts-ignore': true, 'ts-nocheck': true, 'ts-expect-error': 'allow-with-description',
      }],
    },
  });
}
if (react) {
  const hooks = (await import('eslint-plugin-react-hooks')).default;
  const a11y = (await import('eslint-plugin-jsx-a11y')).default;
  config.push({
    files: scripts,
    plugins: {'react-hooks': hooks, 'jsx-a11y': a11y},
    rules: {...errors(hooks.configs.recommended.rules), ...errors(a11y.flatConfigs.strict.rules)},
  });
}
if (tauri) {
  const message = 'Route native commands through the typed IPC module.';
  config.push({
    files: scripts,
    ignores: ['src/ipc.ts'],
    rules: {
      'no-restricted-imports': ['error', {patterns: [{group: ['@tauri-apps/*'], message}]}],
      'no-restricted-syntax': ['error',
        {selector: 'CallExpression[callee.name="invoke"]', message},
        {selector: 'MemberExpression[computed=false][property.name="invoke"]', message},
        {selector: 'MemberExpression[computed=true][property.value="invoke"]', message},
        {selector: 'MemberExpression[property.name=/^__TAURI(_INTERNALS)?__$/]', message},
        {selector: 'MemberExpression[property.value=/^__TAURI(_INTERNALS)?__$/]', message},
        {selector: 'ImportExpression[source.value=/^@tauri-apps/]', message},
      ],
    },
  }, {
    files: ['src/ipc.ts'],
    rules: {'no-restricted-imports': ['error', {patterns: [{
      group: ['./components/*', './views/*'], message: 'Keep the IPC adapter independent of views.',
    }]}]},
  });
}

// ESLint validates CSS variables in declaration order within a single AST.
// Supply Cockpit's actual token sheets in the same order as the desktop page.
// Keep every diagnostic, including unknown variables, and map lines back to the
// consuming stylesheet. Autofix is disabled because the prefix is read-only.
if (tauri && pkg.name === 'atelier-ui') {
  const inputs = ['blog-map.css', 'tokens.css'];
  const prefix = inputs.map(name => readFileSync(new URL('./theme/' + name, import.meta.url), 'utf8') + '\n').join('');
  const lines = prefix.split('\n').length - 1;
  const line = n => Math.max(1, n - lines);
  config.push({
    files: ['theme/base.css', 'theme/boards.css', 'theme/components.css'],
    processor: {
      meta: {name: 'atelier-theme-context', version: '1.0.0'},
      supportsAutofix: false,
      preprocess(text) { return [prefix + text]; },
      postprocess(messages) {
        return messages.flat().map(m => ({
          ...m, line: line(m.line),
          ...(m.endLine ? {endLine: line(m.endLine)} : {}),
        }));
      },
    },
  });
}

export default defineConfig(config);
