---
sidebar_position: 3
description: "Configure project metadata, named profiles, stage selection and pack exports."
---
# Configuration

`config.json` builds on the shared project metadata and pack-path structure of the [Bedrock-OSS Project Config Standard](https://github.com/Bedrock-OSS/project-config-standard). Builder-specific settings live under `bedrockCore`; the fields below describe Builder's requirements and extensions.

## Editor schemas

Only one schema reference is needed in `config.json`. Add `$schema` at the root to enable completion, descriptions and validation for the entire configuration, including all built-in stage settings:

```json title="config.json (fragment)"
{
  "$schema": "https://bedrock-core.drav.dev/schemas/builder/beta/config.schema.json"
}
```

The `/beta/` URL follows the current Builder sources. All `0.x` and prerelease packages use beta URLs. Stable schema snapshots begin at `1.0.0`, using `/schemas/builder/<version>/config.schema.json` from the published package. See [JSON schemas](/docs/introduction/schemas) for the complete URL policy.

Use the installed file when the editor must match the exact installed package:

```json title="config.json (fragment)"
{
  "$schema": "./node_modules/@bedrock-core/builder/schemas/config.schema.json"
}
```

Local paths resolve from the JSON file. The `node_modules` example applies when the package manager exposes that directory. These fragments show only the editor reference; keep the required project fields alongside it.

### Builder schema URLs

The project schema includes every built-in stage's settings through relative references. Setting it once on `config.json` covers the nested `bedrockCore.profiles.<profile>.stages` objects. Individual stage URLs are available for editor associations with standalone settings files.

| Schema | Applies to |
| --- | --- |
| [config.schema.json](https://bedrock-core.drav.dev/schemas/builder/beta/config.schema.json) | The complete `config.json` project |
| [manifest.schema.json](https://bedrock-core.drav.dev/schemas/builder/beta/manifest.schema.json) | `stages.manifest` settings |
| [generator.schema.json](https://bedrock-core.drav.dev/schemas/builder/beta/generator.schema.json) | `stages.generator` settings |
| [guides.schema.json](https://bedrock-core.drav.dev/schemas/builder/beta/guides.schema.json) | `stages.guides` settings |
| [i18n.schema.json](https://bedrock-core.drav.dev/schemas/builder/beta/i18n.schema.json) | `stages.i18n` settings |
| [ui-compiler.schema.json](https://bedrock-core.drav.dev/schemas/builder/beta/ui-compiler.schema.json) | `stages.ui-compiler` settings |
| [bundler.schema.json](https://bedrock-core.drav.dev/schemas/builder/beta/bundler.schema.json) | `stages.bundler` settings |

The stage schemas describe Builder options. `manifest.schema.json` describes the manifest stage's settings, including `manifestPath`; use the [Minecraft manifest reference](https://learn.microsoft.com/minecraft/creator/reference/content/addonsreference/packmanifest) for a pack's `manifest.json`.

### Associate a separate settings file

For a standalone stage-settings JSON file, associate its schema in [VS Code's `json.schemas` setting](https://code.visualstudio.com/docs/languages/json#_json-schemas-and-settings). Stage-settings objects do not accept an extra `$schema` property:

```json title=".vscode/settings.json"
{
  "json.schemas": [{
    "fileMatch": ["**/ui-settings.json"],
    "url": "https://bedrock-core.drav.dev/schemas/builder/beta/ui-compiler.schema.json"
  }]
}
```

Choose the matching URL from the table for each file. This association provides editor support; the build reads settings from the selected profile or plugin invocation in `config.json`.

The [UI test-metadata schema](/docs/ui/compiler/testing#editor-schema) describes generated metadata files. The [BDS runner guide](/docs/bds-runner/config#editor-schema) covers its hosted runner-options schema and the richer local schema for a selected server build.

## Project fields

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `$schema` | `string` | — | [Editor schema URL or local path](#editor-schemas) |
| `targetVersion` | `string` | — | Required target Minecraft version |
| `name` | `string` | — | Required project name |
| `description` | `string` | — | Optional project description |
| `authors` | `(string \| { name: string; logo?: string })[]` | — | Required author list |
| `packs` | `Record<string, string>` | — | Required map of arbitrary pack IDs to source directories |
| `bedrockCore` | `object` | — | Required builder format, plugins and profiles |

Prefer the table's metadata order, followed by remaining fields. Key order is accepted freely. Unrelated tool namespaces and other top-level metadata are preserved.

Declare each pack's namespace in its [authored manifest](./addon-manifests.md). Script code imports that manifest for addon registration.

Paths resolve relative to the directory containing `config.json`. Every declared pack must have an export destination in the selected profile. A manifest with `data` or `script` modules is classified as behavior; `resources` means resource. Mixed behavior/resource modules are rejected. See [Microsoft's module reference](https://learn.microsoft.com/minecraft/creator/reference/content/manifestreference/module?view=minecraft-bedrock-stable).

## Pack ownership

A pack's source root is the directory assigned to its ID in `packs`. IDs such as `gameplay` and `assets` select build inputs and export destinations; they are separate from the manifest's addon namespace and native UUID.

The full starter uses this source layout:

| Source | Purpose | Generated output |
| --- | --- | --- |
| `BP/scripts/` | Runtime scripts selected by the manifest's script entry | Bundled behavior-pack JavaScript |
| `BP/ui/` | Screen entries and UI helpers | Resource-pack UI assets and bundled runtime code |
| `<pack>/i18n/` | Pack-owned translation modules | Runtime translation data and client language files |
| `<pack>/guides/` | Pack-owned guide pages | Guide data, screens and client assets |

`BP` is the starter's behavior-pack directory, not a required pack ID. Screens use the `*.screen.tsx` suffix; the UI stage also discovers them under `scripts/`. Participating stages reserve their non-template source directories from JSON generation. Compilers retain access to staged sources while Builder omits consumed authoring files from exported packs.

### Select an owner and resource destination

The `i18n`, `guides` and `ui-compiler` stages accept `owner` and `resourcePack` as configured pack IDs:

- Translations and guides discover inputs in each selected behavior or resource pack. `owner` restricts that discovery to one pack.
- UI compilation selects the sole pack declaring a script module, or the sole configured pack if none declares scripts. Multiple candidates require `owner`.
- Client assets go to a resource owner's own directory or a behavior owner's direct local resource-pack dependency. Multiple destinations require `resourcePack`; the selected pack must still be a valid local dependency.

Installed addon packages and external resource packs cannot receive generated output. Native plugins use `packs` and `links` for routing overrides. Node scripts use `folders` for BP/RP mappings. See [plugins](./plugins.md) and [Node scripts](./node-scripts.md).

Translations are authored through `createI18n({ en_US, es_ES })` in the owner's `i18n/index.ts`. Builder binds the manifest namespace and compiles internal runtime data. Import the authored instance from the local i18n folder. Editor declarations for enabled library and vanilla resources live under `.bedrock-core/generated/` and belong in the project's TypeScript `include`.

### Link local packs

Manifests retain stable UUIDs and module declarations. Namespace dependencies select configured local packs. A BP/RP pair can share its namespace and reference each other with it; two behavior packs cannot share a namespace. Builder emits native UUID/version requirements for those links. Local references inherit the target version when omitted.

Minecraft scripting APIs and installed addon packages use `module_name` authoring entries. An omitted version is inferred from installed metadata:

```json title="packs/BP/manifest.json (source fragment)"
{ "dependencies": [{ "module_name": "@minecraft/server" }] }
```

Minecraft APIs retain native `module_name` requirements. Addon packages export their owning manifest; Builder reads its UUID, version and @bedrock-core namespace to connect native pack loading and runtime resolution. See [addon manifests](./addon-manifests.md) for dependency forms and native output.

## Metadata defaults

Shared display metadata comes from `config.json`; npm identity and default native pack version come from `package.json`. Explicit manifest values take precedence over shared defaults. Script code imports its owning `manifest.json`, including the resolved namespace, version and metadata, for `core.register({ manifest })`.

Manifest metadata inherits `authors` from config and `license` plus `homepage` (or `url`) from `package.json`. When no package license is set, Builder reads a root `LICENSE`, `LICENCE` or `COPYING` file; `.txt` and `.md` license variants are accepted. `SEE LICENSE IN <filename>` resolves a root license file. Authored manifest values take precedence. Builder appends its version to `metadata.generated_with["bedrock-core"]` and preserves other tools. `product_type` is authored explicitly; the resource-only starter omits it. See [Microsoft's metadata reference](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/addonsreference/packmanifest?view=minecraft-bedrock-stable#metadata).

## Staging inputs

Builder stages configured pack trees, transitively imported local sources, manifest inheritance files, package metadata, licenses and compiler configuration. Selected local plugin entries and declared Node data sources participate automatically. Imported files outside pack trees are copied individually. Literal directory prefixes in TypeScript `include` patterns also select source roots; a project-wide glob does not select unrelated directories automatically.

For files read by pathname rather than imported, declare the extra file or directory in `bedrockCore.staging.include`:

```json title="config.json (fragment)"
{
  "bedrockCore": {
    "staging": { "include": ["plugin-data", "schemas/items.json"] }
  }
}
```

Included paths participate in staging and watch mode, including discovery when a missing path is created. Local paths listed in a profile's `watch.paths` are also staged. Paths are literal and project-relative; glob patterns are not accepted. An explicit `include` of `"."` selects the whole project.

## Staging exclusions

Set `bedrockCore.staging.exclude` to omit selected subdirectories or files from staging and watch mode. Exclusions take precedence over additional inputs.

```json title="config.json (fragment)"
{
  "bedrockCore": {
    "staging": { "exclude": ["build", "dist"] }
  }
}
```

Paths are literal and relative to `config.json`; glob patterns are not accepted. An exclusion cannot cover the configuration file or a complete pack source. Configured export destinations and Builder's own caches are already excluded.

## Profiles

`bedrockCore.formatVersion` is `"1.0.0"`. Its `profiles` map holds named builds:

```json
{
  "formatVersion": "1.0.0",
  "profiles": {
    "default": {
      "export": { "gameplay": "./build/BP", "assets": "./build/RP" }
    },
    "development": {
      "cache": true,
      "export": {
        "gameplay": "%APPDATA%/Minecraft Bedrock/Users/Shared/games/com.mojang/development_behavior_packs/example_bp",
        "assets": "%APPDATA%/Minecraft Bedrock/Users/Shared/games/com.mojang/development_resource_packs/example_rp"
      }
    }
  }
}
```

The development example uses the Windows installation path configured by the project. Set it to the development-pack directories used by the target Minecraft installation.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `pretty` | `false \| { indent?: "space" \| "tab"; size?: number }` | `false` | Generated JSON formatting inherited by stages |
| `debug` | `boolean` | `false` | Debug output inherited by stages that use it |
| `stages` | `Record<StageName, StageSelection>` | Automatic | Select built-in stages and their settings |
| `steps` | `PluginStep[]` | `[]` | Ordered [plugin invocations](./plugins.md) |
| `export` | `Record<string, string>` | — | Exact destination for every configured pack |
| `api` | `string \| false` | `"dist/api"` | Publish the declared addon API package here; `false` disables package emission |
| `cache` | `boolean` | `true` | Reuse verified compilations and JSON checks |
| `validation` | `"strict" \| "warn" \| "skip"` | `"warn"` | Handle document type violations as errors or warnings, or skip type checks |
| `creatorToolsValidation` | `"strict" \| "warn" \| "skip"` | `"skip"` | Run Mojang Creator Tools before export |
| `watch.debounceMs` | `number` | `100` | Delay used to coalesce input changes |
| `watch.paths` | `string[]` | `[]` | Additional project-relative inputs |

API publication applies to projects that export public addon entries and their owning manifests from `package.json`. Its destination must be separate from pack sources and native pack destinations. The package and packs share destination locks and [rollback on publication failure](./build-process.md#pack-publication); files update sequentially. Set `api` per profile when development and distribution builds need different destinations. See [public addon APIs](/docs/server/guides/public-api#publish-the-api-package) for package contents and consumer setup.

### Content validation

All validation modes check pack manifests and JSON syntax. Builder selects the installed `@bedrock-core/bedrock-types` release for `targetVersion`. The default `warn` reports type violations and unavailable releases while allowing export. Set `strict` to require matching types and reject type errors. Use `skip` for syntax and manifest checks.

<PackageCommands
  npm="npm install -D @minecraft/creator-tools"
  yarn="yarn add -D @minecraft/creator-tools react@18"
  pnpm="pnpm add -D @minecraft/creator-tools"
/>

The Yarn command includes the React peer used by the Creator Tools CLI.

Set `creatorToolsValidation` to `"warn"` to report findings for the assembled behavior and resource packs. Use `"strict"` to block export on Creator Tools errors or if the CLI cannot complete. This setting is independent of `validation`. [Creator Tools validation rules](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/mctoolsvalreference/validationrulesindex?view=minecraft-bedrock-stable)

## Stage selection

| Value | Behavior |
| --- | --- |
| Omitted or `"auto"` | Inspect current staged inputs at that stage's boundary |
| `false` | Disable the stage and its hook boundaries |
| `true` | Run the stage with default settings |
| Options object | Run the stage with those settings |

Before hooks run before automatic discovery. A plugin can therefore create the inputs that activate a later stage.

## Shared stage settings

Set `pretty` and `debug` alongside `stages` to supply profile defaults. Each stage can replace either value. Explicit `false` disables the inherited setting; a stage's formatting object replaces the profile formatting object. Stage selection remains automatic unless explicitly enabled.

```json
{
  "pretty": { "indent": "tab" },
  "debug": true,
  "stages": {
    "manifest": { "manifestPath": "./packs/BP/manifest.test.json" },
    "ui-compiler": { "pretty": false },
    "bundler": { "debug": false }
  },
  "export": { "gameplay": "./build/BP", "assets": "./build/RP" }
}
```

Stages use the settings relevant to their output. These defaults apply to built-in stages; plugin steps receive their own `settings`.

## Export paths

`%NAME%`, `$NAME` and `${NAME}` expand from the process environment. Names are case-insensitive on Windows. Missing or empty variables fail before plugin execution. Other shell expressions are not evaluated.

Destinations must be dedicated, separate directories. They cannot overlap one another, source packs or protected project internals. Builder locks destinations for the build and replaces all selected packs together, retaining previous output when a build fails.

## Next steps

- [Plugins](./plugins.md) — named definitions and hook boundaries
- [Stages](./stages.md) — automatic inputs and stage options
- [Commands](./commands.md) — select a config and profile
