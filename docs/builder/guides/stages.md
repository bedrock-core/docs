---
sidebar_position: 7
description: "Understand the built-in processing that turns authored files into Minecraft pack output."
---
# Built-in processing

Builder runs the processing needed by the files in your project. Each stage works on temporary copies and passes its output to the next stage.

| Stage | What it does | Learn more |
| --- | --- | --- |
| `manifest` | Resolves manifest variants, project metadata and local pack dependencies | [Projects and packs](./projects.md) |
| `generator` | Evaluates TypeScript content templates and writes Minecraft JSON | [Generate JSON](./generating-json.md) |
| `guides` | Compiles Markdown and MDX into in-game guide pages | [Guide authoring](/docs/guides/authoring) |
| `i18n` | Compiles translation modules into language files and runtime data | [Translation authoring](/docs/i18n/authoring) |
| `ui-compiler` | Compiles JSX screens and application UI into pack resources | [UI compiler](/docs/ui/compiler) |
| `bundler` | Bundles the JavaScript or TypeScript entries declared by script manifests | [Script settings](./configuration.md) |

## Select stages

Omit `stages` to detect inputs automatically. Disable a stage with `false`, or supply an options object to enable it with those settings:

```json
{
  "stages": {
    "generator": false,
    "bundler": { "debug": true }
  }
}
```

These fields belong inside a profile. Stages run in the table's order; content generated earlier is available to later stages.

## Manifest

Use `manifestPath` to select a variant such as `packs/gameplay/manifest.test.json`. A variant can extend `./manifest.json`; objects merge, while arrays and scalar values replace the inherited values. Restate the complete `modules` and `dependencies` arrays when changing them.

## Generator

A default-exported object produces one JSON file. A `[name, content, values]` tuple produces several files. [Generate JSON](./generating-json.md) covers source locations, editor types and both patterns.

## Guides

Place guides under their owning pack's `guides/` directory. Guide and UI compilation require the matching runtime packages in the project.

## Translations

Place locale modules under the owning pack's `i18n/` directory and the [shared runtime instance](/docs/i18n#setup) in `i18n/index.ts`. Set `client: false` when translations are needed only by scripts.

## UI compilation

Place authored `*.screen.tsx` entries and their UI helpers under the owning behavior pack's `ui/` directory. Screens under `scripts/` are also discovered. The UI stage reserves `ui/` from JSON-template generation and omits that source directory from exported packs while retaining it for script bundling.

UI, guides and client translation output use manifest dependencies to find the owner's resource pack. Set `owner` and `resourcePack` when a project has several possible destinations. A resource pack is required only for features that emit client resources.

Screens rooted at `Experimental_OreUI` also package version-matched client resources. The `experimentalOre` object accepts `clientRoot` for the Windows Minecraft Content directory, `resourceRoots` for fallback resource packs and `dynamicTextures` for PNGs selected by live image values. The selected output RP takes priority over fallback roots. These settings are used only when the build contains an Ore screen.

See [Experimental Ore screens](/docs/ui/guides/experimental-ore) for project configuration, the supported client target and runtime limits.

## Script bundling

Set the script module's `entry` in the manifest. A path such as `scripts/main.ts` selects that exact source and exports `scripts/main.js`. Builder also accepts `.tsx`, `.mts`, and `.cts` sources. The exported module uses `language: "javascript"`.

The entry must name the source file exactly: `scripts/main.js` requires that JavaScript file, and `scripts/main.ts` requires that TypeScript file. Give each script module its own output path. If authored JavaScript already occupies a TypeScript entry's output path, rename or move one of the files.

Native Minecraft server API imports remain external. JavaScript helper packages, including `@minecraft/vanilla-data` and `@minecraft/math`, are bundled when used as ordinary libraries.

Manifest `module_name` entries declare external modules. Imports from a @bedrock-core addon's public package exports become client bindings; the provider implementation stays in its own pack. Builder inspects the contract without executing it, including during UI and other build-time evaluation. Client operations require the runtime. [Public addon APIs](/docs/server/guides/public-api) describes supported exports; [addon manifests](./addon-manifests.md#required-and-optional-dependencies) covers addon metadata and native requirements.

## Next steps

- [Generate JSON](./generating-json.md) — write typed Minecraft content
- [Configuration](./configuration.md) — look up stage settings
- [Plugins](./plugins.md) — add custom processing
