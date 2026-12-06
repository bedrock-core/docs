---
sidebar_position: 2
description: "Configure a project containing one pack, a linked pack set or several independent addons."
---
# Projects and packs

Name each source pack in `config.json` and give it an export destination in the profile you build.

## One pack

A resource-only project needs one entry:

```json
{
  "packs": { "textures": "./packs/textures" },
  "bedrockCore": {
    "formatVersion": "1.0.0",
    "profiles": {
      "build": { "export": { "textures": "./build/textures" } }
    }
  }
}
```

These fields are part of the full configuration shown in [Build a pack](./quick-start.md). A behavior-only project uses the same structure with a behavior pack manifest.

## Several packs

Each ID refers to one manifest-bearing source directory. IDs and folder names are independent of Minecraft module types.

```json
{
  "packs": {
    "gameplay": "./packs/gameplay",
    "shop": "./packs/shop",
    "textures": "./packs/textures"
  },
  "bedrockCore": {
    "formatVersion": "1.0.0",
    "profiles": {
      "build": {
        "export": {
          "gameplay": "./build/gameplay",
          "shop": "./build/shop",
          "textures": "./build/textures"
        }
      }
    }
  }
}
```

Packs can belong to the same addon or be independent outputs. Builder does not pair packs by their order or names.

## Link packs that belong together

Give a behavior/resource pair the same manifest namespace. Link the behavior pack to its resource pack using that namespace:

```json title="packs/gameplay/manifest.json (fragment)"
{
  "namespace": "studio_example",
  "dependencies": [{ "namespace": "studio_example" }]
}
```

Builder resolves the shared namespace to the paired pack's UUID/version. The resource pack can reference the behavior pack with the same form. Pair links stay native and create no @bedrock-core self-dependency. Two behavior packs cannot share a namespace. Explicit versions must match the target's resolved header. Reciprocal BP/RP requirements do not reorder the stage pipeline. Native UUID references remain supported; external UUID requirements include their version.

To require another configured scripted addon, use its manifest namespace:

```json title="manifest.json (fragment)"
{ "dependencies": [{ "namespace": "studio_library" }] }
```

Builder resolves the addon's UUID and version while retaining its namespace for @bedrock-core discovery between scripted addons. A namespace with only a resource pack selects that resource pack as a native requirement. The `packs` map identifies build inputs and destinations; it does not define addon identities.

Scripting API packages use `{ "module_name": "@minecraft/server" }`. Minecraft APIs keep native module fields with the inferred version; addon-package references become UUID/version requirements and retain their @bedrock-core namespace in script imports. Required and optional declarations share the same forms; optional entries add no native load requirement. See [addon manifests](./addon-manifests.md).

## Export complete builds

Every configured pack needs a destination in the selected profile. Paths resolve from `config.json`; development paths can use environment variables such as `%APPDATA%`.

Export to a local build folder for distribution and [BDS tests](/docs/bds-runner/cli#what---packs-accepts). Use another profile to export to Minecraft's development folders. Output paths must not overlap authored sources.

## Next steps

- [Configuration](./configuration.md) — metadata, profiles and export rules
- [Generate JSON](./generating-json.md) — create content within a pack
- [Built-in processing](./stages.md) — choose feature owners and settings
