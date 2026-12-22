import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogStatus } from '../src/catalog.js';

test('unsupported catalog revisions cannot populate the picker', async () => {
  const response = Response.json({ challenges: [] }, { headers: { 'X-Ehekatl-API': '2' } });
  const receipt = await catalogStatus({ TICKET_CATALOG_TOKEN: 'fixture', CTF_SITE: { fetch: async () => response } });
  assert.equal(receipt.code, 'INVALID');
  assert.equal(receipt.count, null);
});
