---
sidebar_position: 7
description: "Select compatible shared UI assets and reuse them across unchanged library patches."
---

# Shared resource pack

The shared resource pack supplies the textures used by Bedrock Core UI.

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
      "version": "1.14.0"
    }
  ]
}
```

Use the version from the selected asset's `manifest.json`. For example, UI
`0.14.1` can use `core-ui-0.14.0.mcpack`, whose pack version is `1.14.0`.
An unchanged library patch does not require a manifest dependency update.

## Next steps

- [Installation](../installation.md) — install the libraries and shared textures
- [UI compiler](/docs/builder/guides/stages#ui-compilation) — configure the addon build
