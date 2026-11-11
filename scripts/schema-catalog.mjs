import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

export const schemaPackages = [
  { id: 'builder', name: '@bedrock-core/builder', repository: 'builder', manifest: 'package.json', source: 'schemas',
    files: ['config.schema.json', 'pack-manifest.schema.json', 'manifest.schema.json', 'generator.schema.json', 'guides.schema.json', 'i18n.schema.json', 'ui-compiler.schema.json', 'bundler.schema.json'] },
  { id: 'ui-compiler', name: '@bedrock-core/ui-compiler', repository: 'ui', manifest: 'packages/ui-compiler/package.json',
    source: 'packages/ui-compiler/schemas', files: ['test-metadata.schema.json'] },
  { id: 'bds-runner', name: '@bedrock-core/bds-runner', repository: 'bds-runner', manifest: 'package.json', source: 'schemas', files: ['config.schema.json'] },
];

const registry = 'https://registry.npmjs.org/';
const maxArchiveBytes = 32 * 1024 * 1024;

/** Public snapshots use stable releases with major >= 1; 0.x and prereleases use beta. */
export function isStableSchemaVersion(version) {
  return /^[1-9]\d*\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:\+[0-9A-Za-z.-]+)?$/.test(version);
}

function schemaBytes(bytes, name) {
  const schema = JSON.parse(bytes.toString('utf8'));
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) { throw new Error(`Invalid JSON Schema: ${name}`); }
  return bytes;
}

/** Reads an allowlist of regular files in memory; archive paths are never extracted. */
export function schemaArchive(bytes, files) {
  const tar = gunzipSync(bytes, { maxOutputLength: 128 * 1024 * 1024 });
  const wanted = new Set(['package/package.json', ...files.map(file => `package/schemas/${file}`)]);
  const found = new Map();
  for (let offset = 0; offset + 512 <= tar.length;) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every(byte => byte === 0)) { break; }
    const field = (start, end) => header.subarray(start, end).toString('utf8').replace(/\0.*$/s, '').trim();
    const sizeText = field(124, 136);
    const checksumText = field(148, 156);
    if (!/^[0-7]+$/.test(sizeText) || !/^[0-7]+$/.test(checksumText)) { throw new Error('Unsupported tar header'); }
    const checksum = header.reduce((sum, byte, index) => sum + (index >= 148 && index < 156 ? 32 : byte), 0);
    if (checksum !== Number.parseInt(checksumText, 8)) { throw new Error('Invalid tar header checksum'); }
    const size = Number.parseInt(sizeText, 8);
    const name = [field(345, 500), field(0, 100)].filter(Boolean).join('/');
    const start = offset + 512;
    if (!Number.isSafeInteger(size) || start + size > tar.length) { throw new Error('Truncated package archive'); }
    if (wanted.has(name)) {
      if ((header[156] !== 0 && header[156] !== 48) || found.has(name) || size > 4 * 1024 * 1024) {
        throw new Error(`Schema archive entry must be a unique regular file: ${name}`);
      }
      found.set(name, Buffer.from(tar.subarray(start, start + size)));
    }
    offset = start + Math.ceil(size / 512) * 512;
  }
  for (const name of wanted) { if (!found.has(name)) { throw new Error(`Published package is missing ${name}`); } }
  return found;
}

async function publishedSchemas(pkg, version, release, request) {
  if (release.name !== pkg.name || release.version !== version) { throw new Error(`Registry package identity differs: ${pkg.name}@${version}`); }
  const url = new URL(release.dist?.tarball);
  if (url.protocol !== 'https:' || url.hostname !== 'registry.npmjs.org') { throw new Error('Schema archives must come from the npm registry'); }
  const integrity = release.dist?.integrity;
  if (typeof integrity !== 'string' || !/^sha512-[A-Za-z0-9+/]+={0,2}$/.test(integrity)) { throw new Error(`Missing SHA-512 integrity: ${pkg.name}@${version}`); }
  const response = await request(url.href);
  if (!response.ok) { throw new Error(`Cannot download ${pkg.name}@${version}: HTTP ${response.status}`); }
  if (Number(response.headers.get('content-length')) > maxArchiveBytes) { throw new Error('Schema package archive is too large'); }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > maxArchiveBytes || `sha512-${createHash('sha512').update(bytes).digest('base64')}` !== integrity) {
    throw new Error(`Schema package archive integrity failed: ${pkg.name}@${version}`);
  }
  const entries = schemaArchive(bytes, pkg.files);
  const manifest = JSON.parse(entries.get('package/package.json').toString('utf8'));
  if (manifest.name !== pkg.name || manifest.version !== version) { throw new Error(`Archive package identity differs: ${pkg.name}@${version}`); }
  return new Map(pkg.files.map(file => [file, schemaBytes(entries.get(`package/schemas/${file}`), file)]));
}

async function publishFiles(output, pkg, channel, files, immutable) {
  const directory = path.join(output, pkg.id, channel);
  const hashes = {};
  await mkdir(directory, { recursive: true });
  for (const [file, bytes] of files) {
    const destination = path.join(directory, file);
    hashes[`/schemas/${pkg.id}/${channel}/${file}`] = createHash('sha256').update(bytes).digest('hex');
    if (immutable) {
      let existing;
      try { existing = await readFile(destination); } catch (error) { if (error.code !== 'ENOENT') { throw error; } }
      if (existing) {
        if (!existing.equals(bytes)) { throw new Error(`Published schema snapshot cannot change: ${pkg.id}/${channel}/${file}`); }
        continue;
      }
      await writeFile(destination, bytes, { flag: 'wx' });
    } else { await writeFile(destination, bytes); }
  }
  return hashes;
}

/** Beta follows source checkouts. Versioned files come exclusively from published archives. */
export async function buildSchemaCatalog({ sourceRoot, output, packages = schemaPackages,
  request = url => fetch(url, { signal: AbortSignal.timeout(30_000), redirect: 'error' }) }) {
  const index = { packages: [], sha256: {} };
  for (const pkg of packages) {
    const source = path.join(sourceRoot, pkg.repository);
    const manifest = JSON.parse(await readFile(path.join(source, pkg.manifest), 'utf8'));
    if (manifest.name !== pkg.name) { throw new Error(`Schema source package differs: ${pkg.name}`); }
    const beta = new Map(await Promise.all(pkg.files.map(async file => [file, schemaBytes(await readFile(path.join(source, pkg.source, file)), file)])));
    Object.assign(index.sha256, await publishFiles(output, pkg, 'beta', beta, false));
    const response = await request(registry + encodeURIComponent(pkg.name));
    if (!response.ok && response.status !== 404) { throw new Error(`Cannot read releases for ${pkg.name}: HTTP ${response.status}`); }
    const metadata = response.status === 404 ? { versions: {} } : await response.json();
    const versions = Object.keys(metadata.versions ?? {}).filter(isStableSchemaVersion).sort((left, right) => left.localeCompare(right, 'en', { numeric: true }));
    for (const version of versions) {
      const files = await publishedSchemas(pkg, version, metadata.versions[version], request);
      Object.assign(index.sha256, await publishFiles(output, pkg, version, files, true));
    }
    index.packages.push({ id: pkg.id, package: pkg.name, beta: pkg.files.map(file => `/schemas/${pkg.id}/beta/${file}`),
      versions: versions.map(version => ({ version, schemas: pkg.files.map(file => `/schemas/${pkg.id}/${version}/${file}`) })) });
  }
  await mkdir(output, { recursive: true });
  await writeFile(path.join(output, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  return index;
}
