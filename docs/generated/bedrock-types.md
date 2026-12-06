---
sidebar_position: 2
description: "Native Bedrock document types and extensible component registries."
---
# @bedrock-core/bedrock-types

Type native Bedrock JSON documents with declarations organized by content area.

## Install

For a pack targeting Minecraft 1.26.50, install the matching declarations as a development dependency.

<Install pkg="@bedrock-core/bedrock-types@~26.50.5" dev />

For other targets, check the [published versions on npm](https://www.npmjs.com/package/@bedrock-core/bedrock-types?activeTab=versions) for a matching release.

## Import

```ts
import type {
  BlockComponents, BlockDocument, ClientEntityDocument, ModelBone, ModelCube, ModelGeometry,
} from '@bedrock-core/bedrock-types';
```

## Exports

| Export | Kind | Description |
| --- | --- | --- |
| `.` | Types | Native documents, named parts, document categories and component registries |
| `./package.json` | JSON | Package version and metadata for tools that select an installed release |

## Usage

Use a document type with `satisfies` to check JSON fields while retaining the inferred value type:

```ts
import type { BlockDocument } from '@bedrock-core/bedrock-types';

export default {
  format_version: '1.26.50',
  'minecraft:block': {
    description: { identifier: 'example:machine' },
    components: { 'minecraft:friction': 0.5 },
  },
} satisfies BlockDocument;
```

[Generate JSON](/docs/builder/guides/generating-json) describes using these documents in content templates.

## Component registries

`BlockComponentRegistry`, `ItemComponentRegistry` and `EntityComponentRegistry` map identifiers to JSON payload types. Document components use optional entries from these maps. Entity component groups and block permutations use the same maps as their base components.

Augment the package module to add identifiers.

```ts
import type { BlockDocument, Component } from '@bedrock-core/bedrock-types';

declare module '@bedrock-core/bedrock-types' {
  interface BlockComponentRegistry {
    'example:powered': { strength: number };
  }
}

const power: Component<'block', 'example:powered'> = { strength: 3 };
const block: BlockDocument = {
  format_version: '1.26.50',
  'minecraft:block': {
    description: { identifier: 'example:machine' },
    components: { 'example:powered': power },
  },
};
```

`ComponentKind`, `ComponentId`, `Component` and `Components` support generic tooling. Extend `ComponentRegistries` to add component families. These interfaces describe JSON component data.

## Declaration output

Generated, upstream and authored declarations share one cleanup stage. It removes empty comments, separates interfaces with blank lines and compares duplicate types by structure and semantic name family. Member order and comments do not create extra declarations; distinct concepts retain their names.

Documents reference canonical component definitions. Contiguous array-length alternatives use `BoundedArray<T, Minimum, Maximum>`, preserving inclusive bounds without enumerating every tuple length. Fixed vectors retain their tuple forms.

Declaration imports and exports use extensionless paths and top-level `import type` declarations. The distribution supports NodeNext and bundler module resolution.

## Build from source

From the Builder repository, build the declaration package:

<PackageCommands npm="npm run build --workspace @bedrock-core/bedrock-types" yarn="yarn workspace @bedrock-core/bedrock-types build" pnpm="pnpm --filter @bedrock-core/bedrock-types build" />

The package owns source downloads, schema processing, field corrections and declaration generation. Its `releases.json` pins the Mojang schema commit, schema archive integrity and matching Bedrock Samples archive for each target. Shared primitives and document types live in `types`. Published declarations and attribution live in `dist`.

The source project's `rootDirs` overlays authored and generated declarations, so references such as `models/geometry` resolve in the editor. The package's `typecheck` script checks this project with library checking enabled. The content generator evaluates templates and writes JSON independently of declaration generation.

## Audit and release

Builder's Minecraft update workflow pins Mojang schema commits and matching sample archives for stable and Preview targets. The update PR links the candidate package, the vanilla audit, the declaration diff and the compatibility checks. The Publish Minecraft packages workflow publishes a selected reviewed version from `main`.

```sh
node packages/bedrock-types/src/audit.ts 26.60.5 --check
node packages/bedrock-types/src/diff.ts 26.50.5 26.60.5
node packages/bedrock-types/src/pack.ts 26.60.5
```

Find `vanilla.json`, `dist.patch` and the package candidate in `packages/bedrock-types/.bedrock-core/releases/<version>`. The audit records excluded files and internal fields, type errors, uncovered formats, and confirmed findings. To confirm an exact finding, pass its ID with `--confirm <id> --reason "<reason>"` to the audit command for that version. The confirmation carries forward when the file and its diagnostics match. Review and remove stale confirmations when the underlying finding changes.

The vanilla audit can compare Creator Tools findings with document type diagnostics. Enable Creator Tools in your build profile to check your assembled packs for relationships, formats and assets. [Build profile validation](/docs/builder/guides/configuration#content-validation) · [Validation rules](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/mctoolsvalreference/validationrulesindex?view=minecraft-bedrock-stable)

## Limits

TypeScript checks structural compatibility. It does not execute Molang, resolve texture files or reproduce Minecraft's runtime validation. Generated expansion helpers and schema-build APIs have no public package export paths.

UI, localization and standalone particle documents are outside this package. Vanilla engine metadata such as `internal_vanilla_data` and undocumented version markers such as `__molang_version` are excluded from public authoring types. Item components use the supported modern SDK formats.

## Next steps

- [Generate JSON](/docs/builder/guides/generating-json) — author pack content with these types
