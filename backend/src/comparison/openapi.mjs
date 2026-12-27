const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'trace'];
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function parseOpenApiJson(source) {
    let doc;
    try { doc = JSON.parse(source); } catch { throw new Error('Invalid JSON'); }
    if (!isObject(doc) || typeof doc.openapi !== 'string' || !/^3\.\d+\.\d+(?:[-+].*)?$/.test(doc.openapi)) throw new Error('Expected an OpenAPI 3.x document');
    if (!isObject(doc.paths)) throw new Error('Expected a paths object');
    for (const [path, item] of Object.entries(doc.paths)) {
        if (!path.startsWith('/') || !isObject(item)) throw new Error(`Invalid path item: ${path}`);
        if ('$ref' in item) throw new Error(`Path-level $ref is not supported: ${path}`);
        if (METHODS.some(method => method in item && !isObject(item[method]))) throw new Error(`Invalid operation in ${path}`);

    }    
    return doc;
}

function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (isObject(value)) return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
    return value;
}

export function compareOpenApi(before, after) {
    const changes = [];
    const paths = [...new Set([...Object.keys(before.paths), ...Object.keys(after.paths)])].sort();
    for (const path of paths) {
        for (const method of METHODS) {
            const oldOp = before.paths[path]?.[method];
            const newOp = after.paths[path]?.[method];
            if (!oldOp && newOp) changes.push({ type: 'added', path, method, after: newOp });
            else if (oldOp && !newOp) changes.push({ type: 'removed', path, method, before: oldOp });
            else if (oldOp && newOp && JSON.stringify(canonical(oldOp)) !== JSON.stringify(canonical(newOp))) changes.push({ type: 'modified', path, method, before: oldOp, after: newOp });
        }
    }
    return changes;
}