import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import Ajv from 'ajv';
import { buildSchemaCatalog, isStableSchemaVersion, schemaArchive, schemaPackages } from './schema-catalog.mjs';
import { checkSchemaSite } from './check-schema-site.mjs';

const pkg = { id: 'builder', name: '@bedrock-core/builder', repository: 'builder', manifest: 'package.json', source: 'schemas',
  files: ['config.schema.json', 'settings.schema.json'] };
const options = flag => ({ type: 'object', properties: { flag: { const: flag } }, additionalProperties: false });
const config = { type: 'object', properties: { options: { $ref: 'settings.schema.json' } }, additionalProperties: false };

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'bedrock-schema-catalog-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = path.join(root, 'builder');
  const output = path.join(root, 'output');
  await mkdir(path.join(source, 'schemas'), { recursive: true });
  await writeFile(path.join(source, 'package.json'), JSON.stringify({ name: pkg.name, version: '0.1.2' }));
  await writeFile(path.join(source, 'schemas/config.schema.json'), JSON.stringify(config));
  await writeFile(path.join(source, 'schemas/settings.schema.json'), JSON.stringify(options('beta')));
  const packageDir = path.join(root, 'archive/package');
  await mkdir(path.join(packageDir, 'schemas'), { recursive: true });
  await writeFile(path.join(packageDir, 'package.json'), JSON.stringify({ name: pkg.name, version: '1.0.0' }));
  await writeFile(path.join(packageDir, 'schemas/config.schema.json'), JSON.stringify(config));
  await writeFile(path.join(packageDir, 'schemas/settings.schema.json'), JSON.stringify(options('released')));
  async function archive() {
    const file = path.join(root, 'published.tgz');
    execFileSync('tar', ['-czf', file, '-C', path.dirname(packageDir), 'package'], { windowsHide: true });
    return readFile(file);
  }
  const bytes = await archive();
  const release = { name: pkg.name, version: '1.0.0', dist: { tarball: 'https://registry.npmjs.org/@bedrock-core/builder/-/builder-1.0.0.tgz',
    integrity: `sha512-${createHash('sha512').update(bytes).digest('base64')}` } };
  const metadata = { versions: { '0.1.2': {}, '1.0.0-beta.1': {}, '1.0.0': release } };
  const request = async url => url === release.dist.tarball ? new Response(bytes) : new Response(JSON.stringify(metadata));
  return { root, source, output, packageDir, archive, bytes, release, metadata, request };
}

test('schema snapshots exclude all 0.x versions and prereleases', () => {
  for (const version of ['0.0.0', '0.14.0', '0.99.999', '1.0.0-beta.1', '2.0.0-rc.1', '1.0', '../1.0.0', '01.0.0']) { assert.equal(isStableSchemaVersion(version), false, version); }
  for (const version of ['1.0.0', '1.14.2', '2.0.0']) { assert.equal(isStableSchemaVersion(version), true, version); }
});

test('beta tracks source while stable URLs preserve published bytes and relative schema references', async t => {
  const f = await fixture(t);
  const catalog = await buildSchemaCatalog({ sourceRoot: f.root, output: f.output, packages: [pkg], request: f.request });
  assert.deepEqual(await readdir(path.join(f.output, 'builder')), ['1.0.0', 'beta']);
  assert.equal(catalog.packages[0].versions[0].version, '1.0.0');
  for (const [channel, value] of [['beta', 'beta'], ['1.0.0', 'released']]) {
    const ajv = new Ajv();
    for (const file of pkg.files) { ajv.addSchema(JSON.parse(await readFile(path.join(f.output, 'builder', channel, file), 'utf8')), `https://bedrock-core.drav.dev/schemas/builder/${channel}/${file}`); }
    const validate = ajv.getSchema(`https://bedrock-core.drav.dev/schemas/builder/${channel}/config.schema.json`);
    assert.equal(validate({ options: { flag: value } }), true);
    assert.equal(validate({ options: { flag: 'wrong' } }), false);
  }
  const released = await readFile(path.join(f.output, 'builder/1.0.0/settings.schema.json'));
  assert(released.equals(await readFile(path.join(f.packageDir, 'schemas/settings.schema.json'))));
  await writeFile(path.join(f.source, 'schemas/settings.schema.json'), JSON.stringify(options('changed beta')));
  await writeFile(path.join(f.source, 'package.json'), JSON.stringify({ name: pkg.name, version: '1.1.0' }));
  await buildSchemaCatalog({ sourceRoot: f.root, output: f.output, packages: [pkg], request: f.request });
  assert.equal(JSON.parse(await readFile(path.join(f.output, 'builder/beta/settings.schema.json'), 'utf8')).properties.flag.const, 'changed beta');
  assert(released.equals(await readFile(path.join(f.output, 'builder/1.0.0/settings.schema.json'))));
  assert.deepEqual(await readdir(path.join(f.output, 'builder')), ['1.0.0', 'beta']);
});

test('a stable snapshot cannot be overwritten by different release content', async t => {
  const f = await fixture(t);
  await buildSchemaCatalog({ sourceRoot: f.root, output: f.output, packages: [pkg], request: f.request });
  const snapshot = path.join(f.output, 'builder/1.0.0/config.schema.json');
  await writeFile(snapshot, '{}');
  await assert.rejects(buildSchemaCatalog({ sourceRoot: f.root, output: f.output, packages: [pkg], request: f.request }), /snapshot cannot change/);
});

test('the index retains independent stable 1.x and 2.x schema snapshots', async t => {
  const f = await fixture(t);
  await writeFile(path.join(f.packageDir, 'package.json'), JSON.stringify({ name: pkg.name, version: '2.0.0' }));
  await writeFile(path.join(f.packageDir, 'schemas/settings.schema.json'), JSON.stringify(options('released v2')));
  const bytes = await f.archive();
  const release = { name: pkg.name, version: '2.0.0', dist: { tarball: 'https://registry.npmjs.org/@bedrock-core/builder/-/builder-2.0.0.tgz',
    integrity: `sha512-${createHash('sha512').update(bytes).digest('base64')}` } };
  f.metadata.versions['2.0.0'] = release;
  const request = async url => url === f.release.dist.tarball ? new Response(f.bytes)
    : url === release.dist.tarball ? new Response(bytes) : new Response(JSON.stringify(f.metadata));
  const catalog = await buildSchemaCatalog({ sourceRoot: f.root, output: f.output, packages: [pkg], request });
  assert.deepEqual(catalog.packages[0].versions.map(entry => entry.version), ['1.0.0', '2.0.0']);
  for (const [version, flag] of [['1.0.0', 'released'], ['2.0.0', 'released v2']]) {
    const file = `/schemas/builder/${version}/settings.schema.json`;
    const content = await readFile(path.join(f.output, file.slice('/schemas/'.length)));
    assert.equal(JSON.parse(content).properties.flag.const, flag);
    assert.equal(catalog.sha256[file], createHash('sha256').update(content).digest('hex'));
  }
});

test('published schemas require matching integrity, package identities and complete archive entries', async t => {
  const f = await fixture(t);
  const request = async url => url === f.release.dist.tarball ? new Response(Buffer.from('wrong bytes')) : new Response(JSON.stringify(f.metadata));
  await assert.rejects(buildSchemaCatalog({ sourceRoot: f.root, output: f.output, packages: [pkg], request }), /integrity failed/);
  f.release.name = '@bedrock-core/other';
  await assert.rejects(buildSchemaCatalog({ sourceRoot: f.root, output: f.output, packages: [pkg], request: f.request }), /identity differs/);
  assert.throws(() => schemaArchive(f.bytes, ['missing.schema.json']), /missing/);
});

test('an unpublished package still has beta URLs without creating a version directory', async t => {
  const f = await fixture(t);
  await buildSchemaCatalog({ sourceRoot: f.root, output: f.output, packages: [pkg], request: async () => new Response('', { status: 404 }) });
  assert.deepEqual(await readdir(path.join(f.output, 'builder')), ['beta']);
});

test('the real hosted schemas resolve sibling references and validate documented editor examples', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'bedrock-schema-examples-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const sourceRoot = process.env.BEDROCK_SCHEMA_SOURCE_ROOT ? path.resolve(process.env.BEDROCK_SCHEMA_SOURCE_ROOT)
    : path.resolve(import.meta.dirname, '../..');
  const catalog = await buildSchemaCatalog({ sourceRoot, output: root, request: async () => new Response('', { status: 404 }) });
  const ajv = new Ajv({ strict: false, allErrors: true });
  for (const pkg of catalog.packages) {
    for (const url of pkg.beta) {
      const schema = JSON.parse(await readFile(path.join(root, pkg.id, 'beta', path.basename(url)), 'utf8'));
      ajv.addSchema(schema, `https://bedrock-core.drav.dev${url}`);
    }
  }
  assert.equal(catalog.packages.length, schemaPackages.length);
  assert.equal(catalog.packages.flatMap(pkg => pkg.beta).length, 10);
  const validate = (name, value) => {
    const check = ajv.getSchema(`https://bedrock-core.drav.dev/schemas/${name}`);
    assert(check, name);
    assert.equal(check(value), true, JSON.stringify(check.errors));
    return check;
  };
  validate('builder/beta/config.schema.json', { $schema: 'https://bedrock-core.drav.dev/schemas/builder/beta/config.schema.json',
    targetVersion: '1.26.50', name: 'Example', authors: ['Author'], packs: { bp: './packs/BP' },
    bedrockCore: { formatVersion: '1.0.0', profiles: { build: { export: { bp: './build/BP' }, stages: { bundler: { debug: true } } } } } });
  for (const file of schemaPackages[0].files.filter(file => !['config.schema.json', 'pack-manifest.schema.json'].includes(file))) { validate(`builder/beta/${file}`, {}); }
  const pack = validate('builder/beta/pack-manifest.schema.json', { format_version: 3, namespace: 'example',
    header: { uuid: '1c68c36d-d3b4-4dd3-85e3-f822cab39579', name: 'pack.name' },
    modules: [{ type: 'script', uuid: '0cb96c35-179b-47d9-905a-783017a08dcc', language: 'javascript', entry: 'scripts/main.js' }] });
  const dependency = { uuid: '8376c971-a776-490e-91d3-38f3a6d395db', version: '1.0.0', namespace: 'studio_library' };
  assert.equal(pack({ extends: './manifest.json', dependencies: [dependency] }), true);
  assert.equal(pack({ extends: './manifest.json', optionalDependencies: [dependency] }), true);
  assert.equal(pack({ extends: './manifest.json', optionalDependencies: [{ namespace: 'studio_library' }] }), true);
  assert.equal(pack({ extends: './manifest.json', dependencies: [{ module_name: '@minecraft/server' }] }), true);
  assert.equal(pack({ extends: './manifest.json', dependencies: [{ module_name: '@bedrock-core/example-economy' }] }), true);
  assert.equal(pack({ extends: './manifest.json', dependencies: [{ module: '@minecraft/server' }] }), false);
  assert.equal(pack({ extends: './manifest.json', dependencies: [{ uuid: dependency.uuid }] }), true);
  assert.equal(pack({ extends: './manifest.json', dependencies: [{ pack: 'library' }] }), false);
  assert.equal(pack({ extends: './manifest.json', optionalDependencies: ['studio_library'] }), false);
  assert.equal(pack({ extends: './manifest.json', optionalDependencies: [{ ...dependency, version: [1, 0, 0] }] }), false);
  assert.equal(pack({ extends: './manifest.json', header: { version: [1, 0, 0] } }), false);
  assert.equal(pack({ extends: './manifest.json', format_version: 2 }), false);
  validate('ui-compiler/beta/test-metadata.schema.json', { schemaVersion: 1, producer: '@bedrock-core/ui-compiler',
    files: [{ path: 'ui/example.json', sha256: '0'.repeat(64) }], screens: [] });
  const bds = validate('bds-runner/beta/config.schema.json', { version: 'latest', channel: 'stable', properties: { 'view-distance': 8, difficulty: 'normal' } });
  assert.equal(bds({ channel: 'other' }), false);

  const template = path.join(sourceRoot, 'builder/packages/cli/templates/bedrock-core');
  const values = { DISPLAY_NAME: 'Example', PROJECT_NAME: 'example', AUTHOR: 'Author', DESCRIPTION: 'Example addon', CREATOR_ID: 'studio', PACK_ID: 'example',
    BP_HEADER_UUID: '1c68c36d-d3b4-4dd3-85e3-f822cab39579', BP_DATA_UUID: '0cb96c35-179b-47d9-905a-783017a08dcc',
    BP_SCRIPT_UUID: '8376c971-a776-490e-91d3-38f3a6d395db', RP_HEADER_UUID: 'ac8642cf-82b7-4f63-8cd5-3edac55ad779',
    RP_MODULE_UUID: 'e8c7c5a5-809e-4aba-a075-f3a9ff76fa61' };
  for (const file of ['config.json', 'bds-runner.json', 'packs/BP/manifest.json', 'packs/BP/manifest.test.json', 'packs/RP/manifest.json']) {
    const source = await readFile(path.join(template, file), 'utf8');
    const document = JSON.parse(source.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
      assert(Object.hasOwn(values, key), `Unknown starter variable: ${key}`);
      return values[key];
    }));
    assert(document.$schema?.startsWith('https://bedrock-core.drav.dev/schemas/'), `${file}: starter requires a hosted schema`);
    const check = ajv.getSchema(document.$schema);
    assert(check, `${file}: schema is not in the catalog`);
    assert.equal(check(document), true, `${file}: ${JSON.stringify(check.errors)}`);
  }

  const request = async url => {
    try {
      return new Response(await readFile(path.join(root, new URL(url).pathname.slice('/schemas/'.length))), { headers: { 'content-type': 'application/json' } });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return new Response('', { status: 404 });
    }
  };
  const verified = await checkSchemaSite('https://bedrock-core.drav.dev/', { request });
  assert.equal(verified.schemas, 10);
  await checkSchemaSite('https://bedrock-core.drav.dev/', { request, expectedIndexSha256: verified.sha256 });
  await assert.rejects(checkSchemaSite('https://bedrock-core.drav.dev/', { request, expectedIndexSha256: '0'.repeat(64) }), /differs from the built artifact/);
  await assert.rejects(checkSchemaSite('https://bedrock-core.drav.dev/', { request: async () => new Response('<html>not found</html>', { headers: { 'content-type': 'text/html' } }) }), /expected JSON content type/);
  await writeFile(path.join(root, 'builder/beta/config.schema.json'), '{}');
  await assert.rejects(checkSchemaSite('https://bedrock-core.drav.dev/', { request }), /differs from the catalog/);
});
