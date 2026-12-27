import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createComparisonServer } from '../src/api/app.mjs';

test('HTTP comparison and errors', async (t) => {
    const server = createComparisonServer();
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise(resolve => server.close(resolve)));
    const base = `http://127.0.0.1:${server.address().port}`;
    const load = name => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));
    const before = load('before'), after = load('after');
    const post = (body, type = 'application/json') => fetch(`${base}/compare`, { method: 'POST', headers: { 'Content-Type': type }, body });
    const result = await post(JSON.stringify({ before, after }));
    assert.equal(result.status, 200);
    assert.deepEqual((await result.json()).changes.map(c => [c.type, c.method, c.path]), [['removed', 'get', '/legacy'], ['added', 'post', '/orders'], ['modified', 'get', '/pets']]);
    const checkError = async (response, status) => { assert.equal(response.status, status); assert.equal(typeof (await response.json()).error, 'string'); };
    await checkError(await fetch(`${base}/missing`), 404);
    await checkError(await fetch(`${base}/compare`), 405);
    await checkError(await post('{}', 'text/plain'), 415);
    await checkError(await post('{'), 400);
    await checkError(await post(JSON.stringify({ before })), 400);
    await checkError(await post(JSON.stringify({ before: {}, after })), 400);
    await checkError(await post('x'.repeat(1024 * 1024 + 1)), 413);
    const same = await post(JSON.stringify({ before, after: before }));
    assert.deepEqual((await same.json()).changes, []);

});