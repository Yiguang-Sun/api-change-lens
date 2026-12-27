import { createServer } from 'node:http';
import { parseOpenApiJson, compareOpenApi } from '../comparison/openapi.mjs';
const MAX_BYTES = 1024 * 1024;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function send(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(body));
}
async function handle(req, res) {
    if (req.url !== '/compare') return send(res, 404, { error: 'Not found' });
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    const type = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (type !== 'application/json') return send(res, 415, { error: 'Expected application/json' });
    const chunks = [];
    let size = 0;
    try { for await (const chunk of req) { size += chunk.length; if (size <= MAX_BYTES) chunks.push(chunk); } } catch { return; }
    if (size > MAX_BYTES) return send(res, 413, { error: 'Request body too large' });
    let payload;
    try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return send(res, 400, { error: 'Invalid JSON body' }); }
    if (!isObject(payload) || !isObject(payload.before) || !isObject(payload.after)) return send(res, 400, { error: 'Expected before and after OpenAPI objects' });
    let before, after;
    try { before = parseOpenApiJson(JSON.stringify(payload.before)); after = parseOpenApiJson(JSON.stringify(payload.after)); } catch (error) { return send(res, 400, { error: `Invalid OpenAPI document: ${error.message}` }); }
    try { return send(res, 200, { changes: compareOpenApi(before, after) }); } catch { return send(res, 500, { error: 'Comparison failed' }); }
}
export const createComparisonServer = () => createServer(handle);