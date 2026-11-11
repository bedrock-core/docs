---
sidebar_position: 3
description: "Shared staged paths, pack inspection, artifacts, cache reuse and bundler extensions for Node plugins."
---
# BuildContext

Services supplied to built-in and external trusted Node plugins.

## Import

```ts
import type { BuildContext } from '@bedrock-core/builder-plugin';
```

`@bedrock-core/builder/runner` re-exports the same type.

## Properties

| Property | Type | Description |
| --- | --- | --- |
| `projectRoot` | `string` | Absolute authored directory containing config.json |
| `project` | `ProjectMetadata \| undefined` | Shared package and display metadata |
| `stagedRoot` | `string` | Project copy inside the temporary build directory |
| `generatedDir` | `string` | Temporary generated-intermediate directory |
| `packs` | `Readonly<Record<string, string>>` | Selected pack IDs and staged paths |
| `allPacks` | `Readonly<Record<string, string>> \| undefined` | All configured staged pack paths |
| `linkedPacks` | `LinkedPacks \| undefined` | Declared related packs grouped by requirement name |
| `pack` | `PackInfo \| undefined` | Current pack for an invocation with pack scope |
| `outputPaths` | `Readonly<Record<string, string>>` | Selected pack IDs and absolute export destinations |
| `profile` | `string` | Selected profile name |
| `generatedImports` | `Readonly<Record<string, string>>` | Registered import names mapped to artifact IDs |
| `cache` | `boolean` | Whether verified reuse is enabled |
| `bundleExtensions` | `readonly BundleExtension[]` | Registered bundling contributions in execution order |
| `inputDirectories` | `readonly string[] \| undefined` | Non-template source directories reserved by plugins |
| `logger` | `Pick<Console, 'info' \| 'warn' \| 'error'>` | Build diagnostic sink |
| `signal` | `AbortSignal \| undefined` | Cooperative cancellation |

Pack-scoped invocations expose the owner through `pack`; `packs` and `outputPaths` include the owner and declared related packs. Project-scoped invocations expose their union and have no current `pack`. `allPacks` and `inspectPacks()` retain access to the complete configured graph. [Plugins](../guides/plugins.md#choose-packs) describes selectors and scope.

Use `resolveNamespace(await context.inspectPack(ownerId))` from `@bedrock-core/builder-plugin` for the owner's authored manifest namespace.

`PackInfo` includes `id`, `path`, `kind`, `moduleTypes`, optional `outputPath`, resolved manifest, header UUID, version and dependencies. Dependencies distinguish local pack IDs, external pack UUIDs and scripting API modules.

## Methods

| Method | Behavior |
| --- | --- |
| `registerDependency(path)` | Track an authored input; relative paths resolve from projectRoot |
| `registerArtifact(id, path, { importAs?, pack? })` | Register an existing staged file; relative paths resolve from stagedRoot |
| `finalizeArtifact(id, callback)` | Update a producer-owned artifact after hooks and source exclusions, before final validation |
| `artifact(id)` | Return an earlier artifact or throw for a missing ID |
| `generatedImportsFor(packId)` | Return global imports plus that pack's unqualified imports |
| `inspectPack(id)` | Read a pack's selected manifest and resolved dependencies |
| `inspectPacks()` | Read the complete graph of configured packs |
| `excludeFromExport(path)` | Retain a staged pack input for consumers and omit it before final validation and export |
| `reuse<T>(id, options)` | Reuse invocation-scoped output with file dependency tracking |
| `registerBundleExtension(extension)` | Register a [bundling contribution](./BundleExtension.md) before bundling |

Artifact IDs are unique across the build. `{ importAs, pack }` assigns an unqualified import to its owner pack and exposes `importAs/<packId>` to explicit consumers. Different packs can own the same unqualified name; conflicts within a scope fail. `generatedAliases` from `@bedrock-core/builder-plugin` resolves the registry's artifact IDs to current staged files.

The builder supplies the optional pack, metadata and source-ownership services. Standalone plugin hosts can omit the corresponding optional members.

## Artifact finalization

Register a sidecar with `registerArtifact`, then use `finalizeArtifact` when it must describe the final pack files. Each artifact accepts one callback from the invocation that registered it. The callback receives its `Artifact`, including the staged `path`.

Callbacks run once in registration order, after all stage and plugin hooks, artifact checks, source exclusions and native manifest finalization. Manifest and content validation run afterward. Throwing, rejecting, deleting the artifact or writing invalid output prevents publication and preserves the previous exported packs.

Read final pack files and write only the registered sidecar from the callback. Apply changes to other pack files in normal stage or plugin hooks so every sidecar observes the completed output. Source files excluded from export have already been removed at this point.

```ts
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

if (!context.finalizeArtifact) { throw new Error('Artifact finalization is required'); }
context.finalizeArtifact('reports:ui', async artifact => {
  const file = path.join(context.packs.assets, 'ui/example.json');
  const sha256 = createHash('sha256').update(await readFile(file)).digest('hex');
  await writeFile(artifact.path, JSON.stringify({ sha256 }));
});
```

Builder provides `finalizeArtifact`; a standalone host must implement the service when its plugins require final-file receipts.

## Usage

```ts
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { BuildContext } from '@bedrock-core/builder-plugin';

export async function run(context: BuildContext) {
  context.signal?.throwIfAborted();
  if (!context.pack) { throw new Error('This plugin requires pack scope'); }
  const file = path.join(context.generatedDir, `${context.pack.id}.json`);
  await writeFile(file, JSON.stringify({ namespace: resolveNamespace(context.pack) }));
  await context.registerArtifact(`settings:${context.pack.id}`, file, {
    importAs: '@bedrock-core/generated/settings',
    pack: context.pack.id,
  });
  context.registerDependency('config.json');
}
```

## Cache reuse

`reuse` accepts `inputs`, an optional JSON-compatible `key`, an optional `cache` flag and an async `run` callback. Include implementation and settings changes in the key. The callback returns `{ value, inputs?, files?, cache? }`; values must be JSON serializable and emitted files must remain inside staging roots.

Hits restore declared files into fresh staging and retain dependency tracking. Native pack-plugin cache keys include requirements, manifests and resolved links, so changing destinations invalidates reuse. The result contains `value`, `cached`, `inputs` and `files`. `profile.cache: false` forces execution. [Watch and cache](../guides/watch.md) describes automatic stage reuse.

## Notes

Apply pack edits through staged paths. Temporary paths expire after the host finishes; successful build results report published destinations and artifact identities. Failure or cancellation prevents publication. Plugins execute trusted Node code and must cooperate with cancellation. [How builds run](../guides/build-process.md) describes staging, export and cleanup.
