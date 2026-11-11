---
sidebar_position: 39
description: "Check pack JSON syntax and configure how content schema violations are handled."
---
# validatePackContent

Check pack JSON syntax and apply catalog schemas according to the validation mode.

## Import

```ts
import { validatePackContent } from '@bedrock-core/builder/validation';
```

## Signature

```ts
function validatePackContent(options: ContentValidationOptions): Promise<ContentValidationResult>;
```

## Parameters

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `ContentValidationOptions` | — | Project inputs, settings and optional integrations for this operation |

## Returns

The result contains per-file coverage and diagnostics. `mode` defaults to `warn`, which returns schema diagnostics and still throws `ContentValidationError` on syntax errors. Set `strict` to throw on schema violations too. `skip` checks syntax only and returns an empty `schemaVersion`.

## Usage

```ts
import { validatePackContent } from '@bedrock-core/builder/validation';

const result = await validatePackContent({
  packs: [{ id: 'assets', path: './build/RP', kind: 'resource' }],
});
console.warn(result.schemaVersion);
```
