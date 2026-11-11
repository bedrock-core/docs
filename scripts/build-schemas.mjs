import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSchemaCatalog } from './schema-catalog.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const sourceRoot = process.env.BEDROCK_SCHEMA_SOURCE_ROOT ? path.resolve(process.env.BEDROCK_SCHEMA_SOURCE_ROOT) : path.resolve(root, '..');
const catalog = await buildSchemaCatalog({ sourceRoot, output: path.join(root, 'static/schemas') });
console.log(`Prepared schema URLs for ${catalog.packages.length} packages; ${catalog.packages.reduce((count, pkg) => count + pkg.versions.length, 0)} stable releases.`);
