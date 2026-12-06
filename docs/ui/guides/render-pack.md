---
sidebar_position: 7
description: "Select compatible shared UI assets and reuse them across unchanged library patches."
---

# Shared resource pack

The shared resource pack supplies the textures used by @bedrock-core UI.

## Install the assets

Import the compatible `core-ui-<asset release>.mcpack` and enable it alongside
your addon. The [CLI](/docs/cli) selects the asset from the shared-pack version
declared by the starter's behavior manifest.

The shared pack UUID is `761ecd37-ad1c-4a64-862a-d6cc38767426`. The behavior pack declares
the required asset version in its manifest:

```json
{
  "dependencies": [
    {
      "uuid": "761ecd37-ad1c-4a64-862a-d6cc38767426",
      "version": "1.16.0"
    }
  ]
}
```

For UI 0.16.0, use `core-ui-0.16.0.mcpack` with manifest version `1.16.0`. A UI patch can reuse the same asset when its contents are unchanged. Keep the dependency at the version in the selected asset's `manifest.json`. [UI 0.16.0 release](https://github.com/bedrock-core/ui/releases/tag/%40bedrock-core%2Fui%400.16.0)

## Next steps

- [Installation](../installation.md) — install the libraries and shared textures
- [UI compiler](/docs/builder/guides/stages#ui-compilation) — configure the addon build
