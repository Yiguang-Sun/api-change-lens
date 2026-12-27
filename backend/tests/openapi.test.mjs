import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseOpenApiJson, compareOpenApi } from '../src/comparison/openapi.mjs';

const load = name => parseOpenApiJson(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));

test('compares two sample versions', () => {
    const changes = compareOpenApi(load('before'), load('after'));
    assert.deepEqual(changes.map(c => [c.type, c.method, c.path]), [['removed', 'get', '/legacy'], ['added', 'post', '/orders'], ['modified', 'get', '/pets']]);
    assert.equal(changes[2].before.summary, 'List pets');
    assert.equal(changes[2].after.summary, 'Search pets');
});

test('identical documents have no changes', () => {
    const doc = load('before');
    assert.deepEqual(compareOpenApi(doc, doc), []);
    const a = { paths: { '/x': { get: { a: 1, b: 2 } } } };
    const b = { paths: { '/x': { get: { b: 2, a: 1 } } } };
    assert.deepEqual(compareOpenApi(a, b), []);
});

test('rejects malformed and unsupported input', () => {
    assert.throws(() => parseOpenApiJson('{'), /Invalid JSON/);
    assert.throws(() => parseOpenApiJson('{"openapi":"2.0","paths":{}}'), /OpenAPI 3/);
    assert.throws(() => parseOpenApiJson('{"openapi":"3.0.3","paths":{"/x":{"get":null}}}'), /Invalid operation/);
    assert.throws(() => parseOpenApiJson('{"openapi":"3.0.3","paths":{"/x":{"$ref":"#/components/pathItems/X"}}}'), /not supported/);
});