---
sidebar_position: 13
description: "Inspect aggregated pack content validation failures."
---
# ContentValidationError

The error thrown by pack content validation for invalid JSON or failures in an enabled strict check.

## Import

```ts
import { ContentValidationError } from '@bedrock-core/builder/validation';
```

## Members

| Member | Type | Description |
| --- | --- | --- |
| `diagnostics` | `readonly ContentDiagnostic[]` | Structured failures collected across checked files |
| `name` | `string` | `ContentValidationError` |
| `message` | `string` | Formatted pack/file/pointer diagnostics |

Each diagnostic carries `pack`, a pack-relative `file` path, JSON `pointer` and `message`. A syntax error can use an empty pointer and report an offset. Document type errors include the TypeScript diagnostic `code`.

## Usage

```ts
import { ContentValidationError, validatePackContent } from '@bedrock-core/builder/validation';

try {
  await validatePackContent({
    packs: [{ id: 'assets', path: './build/RP', kind: 'resource' }],
  });
} catch (error) {
  if (error instanceof ContentValidationError) {
    for (const issue of error.diagnostics) console.warn(issue);
  }
  throw error;
}
```
