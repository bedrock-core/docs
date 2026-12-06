---
sidebar_position: 39
description: "Check pack JSON syntax and native Bedrock document types."
---
# validatePackContent

Check pack content JSON syntax and apply the native `DocumentTypes` for the selected Bedrock release.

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

The result contains `typesVersion`, per-file `category` coverage and diagnostics. `mode` defaults to `warn`, which returns type diagnostics and still throws `ContentValidationError` on invalid JSON. Set `strict` to reject type errors and require a matching types release. `skip` checks syntax and returns an empty `typesVersion`.

Set `targetVersion` to match a Bedrock release track and `projectRoot` to resolve the project's installed `@bedrock-core/bedrock-types`. Supply `typesRoot` to use an explicit installed types package. In `warn` mode, `typesIssue` explains an unavailable release and syntax checks still run.

Set `creatorTools: { mode: 'warn', projectRoot: '.' }` to run the installed `@minecraft/creator-tools` CLI on the full pack set. The `creatorTools` result includes the CLI version, rule IDs and findings. Mode `strict` throws for Creator Tools errors and returns warnings and recommendations. [Validation rules](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/mctoolsvalreference/validationrulesindex?view=minecraft-bedrock-stable)

## Usage

```ts
import { validatePackContent } from '@bedrock-core/builder/validation';

const result = await validatePackContent({
  packs: [{ id: 'assets', path: './build/RP', kind: 'resource' }],
  targetVersion: '1.26.50',
});
console.warn(result.typesVersion);
```
