import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isStableSchemaVersion, schemaPackages } from './schema-catalog.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

/** Check the complete catalog, schema bytes and relative references over HTTP. */
export async function checkSchemaSite(site, {
  request = url => fetch(url, { signal: AbortSignal.timeout(30_000), redirect: 'error', cache: 'no-store' }),
  expectedIndexSha256,
} = {}) {
  const root = new URL(site.endsWith('/') ? site : site + '/');
  const indexUrl = new URL('schemas/index.json', root);
  const read = async url => {
    assert.equal(url.origin, root.origin, `Schema reference leaves the site: ${url}`);
    assert(url.pathname.startsWith(new URL('schemas/', root).pathname), `Schema reference leaves /schemas/: ${url}`);
    const response = await request(url.href);
    assert(response.ok, `${url}: HTTP ${response.status}`);
    assert(/\bapplication\/(?:[\w.+-]+\+)?json\b/i.test(response.headers.get('content-type') ?? ''), `${url}: expected JSON content type`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const value = JSON.parse(bytes.toString('utf8'));
    assert(value && typeof value === 'object' && !Array.isArray(value), `${url}: expected a JSON object`);
    return { value, sha256: digest(bytes) };
  };
  const { value: index, sha256 } = await read(indexUrl);
  if (expectedIndexSha256 !== undefined) {
    assert.match(expectedIndexSha256, /^[a-f0-9]{64}$/);
    assert.equal(sha256, expectedIndexSha256, 'Served schema index differs from the built artifact');
  }
  assert(Array.isArray(index.packages), 'Schema index requires packages');
  assert.equal(index.packages.length, schemaPackages.length, 'Schema index has missing or duplicate packages');
  assert(index.sha256 && typeof index.sha256 === 'object', 'Schema index requires SHA-256 hashes');
  const expected = new Set();
  for (const pkg of schemaPackages) {
    const entry = index.packages.find(item => item.id === pkg.id);
    assert.equal(entry?.package, pkg.name, `Schema index is missing ${pkg.name}`);
    assert(Array.isArray(entry.versions), `${pkg.name}: expected stable version entries`);
    const channels = [['beta', entry.beta], ...entry.versions.map(version => {
      assert(isStableSchemaVersion(version.version), `Invalid stable schema version: ${version.version}`);
      return [version.version, version.schemas];
    })];
    for (const [channel, urls] of channels) {
      assert.deepEqual(urls, pkg.files.map(file => `/schemas/${pkg.id}/${channel}/${file}`), `${pkg.name}/${channel}: incomplete schema URLs`);
      for (const url of urls) {
        assert(!expected.has(url), `Duplicate schema URL: ${url}`);
        expected.add(url);
      }
    }
  }
  assert.deepEqual(Object.keys(index.sha256).sort(), [...expected].sort(), 'Schema hashes must cover exactly the indexed files');
  const checked = new Set();
  const pending = [...expected].map(url => new URL(url, root));
  while (pending.length) {
    const url = pending.pop();
    url.hash = '';
    if (checked.has(url.href)) continue;
    const schema = await read(url);
    assert.equal(schema.sha256, index.sha256[url.pathname], `Schema content differs from the catalog: ${url}`);
    checked.add(url.href);
    const values = [schema.value];
    while (values.length) {
      const value = values.pop();
      if (!value || typeof value !== 'object') continue;
      if (typeof value.$ref === 'string') pending.push(new URL(value.$ref, url));
      values.push(...Object.values(value));
    }
  }
  return { packages: index.packages.length, schemas: checked.size, sha256 };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [target = 'build', expectedIndexSha256] = process.argv.slice(2);
  const remote = /^https?:\/\//.test(target);
  const request = remote ? undefined : async url => {
    try {
      return new Response(await readFile(path.join(path.resolve(target), '.' + new URL(url).pathname)), { headers: { 'content-type': 'application/json' } });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return new Response('', { status: 404 });
    }
  };
  const result = await checkSchemaSite(remote ? target : 'https://bedrock-core.drav.dev/', { request, expectedIndexSha256 });
  console.log(`Verified ${result.schemas} schemas across ${result.packages} packages; index SHA-256 ${result.sha256}.`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `sha256=${result.sha256}\n`);
}
