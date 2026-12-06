---
sidebar_position: 2
slug: /loot/register-loot
description: "Declare namespaced conditions and functions once and use them directly in typed loot documents."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# registerLoot

Pass `loot: registerLoot(options)` to `core.register({ manifest, … })` when your addon implements a condition or item function. Builder discovers JSON files and Generator templates with ordinary pack registration.

## Signature

```ts
registerLoot(options: LootOptions): Declaration<LootService>
```

## Parameters

| Parameter | Meaning |
| --- | --- |
| `conditions` | Maps a declared condition ID to `(payload, context) => boolean` |
| `functions` | Maps a declared function ID to `(payload, item, context) => ItemStack \| undefined`. Return the stack to keep it or `undefined` to discard it |
| `local` | Optional private definitions for script-created rewards |

## Usage

### 1. Declare and implement the handlers

Extend the registries in any module included by the TypeScript project that checks your loot code. Relics keeps the declarations alongside its callbacks. To keep them in a separate `.d.ts` file, add `import '@bedrock-core/server-runtime/loot'` at the top so `declare module` extends the existing registries. [TypeScript module augmentation](https://www.typescriptlang.org/docs/handbook/declaration-merging.html#module-augmentation)

```ts title="loot.ts"
import { registerLoot } from '@bedrock-core/server-runtime/loot';

declare module '@bedrock-core/server-runtime/loot' {
  interface LootConditionRegistry {
    'relics:has_rank': { tag: string };
  }
  interface LootFunctionRegistry {
    'relics:inscribe': { label: string };
  }
}

export const relicsLoot = registerLoot({
  conditions: {
    'relics:has_rank': ({ tag }, context) => context.entityTags?.includes(tag) === true,
  },
  functions: {
    'relics:inscribe': ({ label }, item) => {
      item.nameTag = label;
      return item;
    },
  },
});
```

Import the exported declaration wherever your addon calls `core.register`. The script entry point configured in the behavior pack’s manifest can call it directly or load the registration module through other imports.

```ts title="Addon registration"
import { core } from '@bedrock-core/server-runtime';
import manifest from '../manifest.json';
import { relicsLoot } from './loot';

core.register({ manifest, loot: relicsLoot });
```

Use `const { loot } = core.register(…)` when you also want the accessor to [roll a table from your script](./get-loot.md#roll-a-reward-for-a-quest).

### 2. Use the handlers in a named table

In Boneworks, add Relics to the required behavior-pack dependencies. Relics owns both handler implementations. Include its registry declarations when authoring the TypeScript version. [Manifest example and dependency rules](../references.md#decide-whether-the-provider-is-required)

This table drops a copper ingot. It names the ingot **Watch token** for a captain. TypeScript templates use `satisfies LootTable` directly. The public name defaults to `boneworks:rewards/guild_token` from the namespace and relative file path. Add an `id` when you want a shorter public name.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/rewards/guild_token.json"
{
  "pools": [{
    "rolls": 1,
    "entries": [{
      "type": "item", "name": "minecraft:copper_ingot",
      "functions": [{
        "function": "relics:inscribe", "label": "Watch token",
        "conditions": [{ "condition": "relics:has_rank", "tag": "captain" }]
      }]
    }]
  }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/rewards/guild_token.ts"
import type { LootTable } from '@bedrock-core/server-runtime/loot';

export default {
  pools: [{
    rolls: 1,
    entries: [{
      type: 'item', name: 'minecraft:copper_ingot',
      functions: [{
        function: 'relics:inscribe', label: 'Watch token',
        conditions: [{ condition: 'relics:has_rank', tag: 'captain' }]
      }]
    }]
  }]
} satisfies LootTable;
```

</TabItem>
</Tabs>

### 3. Attach it to an entity

Point an entity’s `minecraft:loot.table` at `loot_tables/rewards/guild_token.json`. On death, @bedrock-core sends the captain check to Relics. If it passes, Relics inscribes the selected copper ingot and the finished item drops at the mob’s position. [Attach an entity table](../tables.md#attach-the-table)

The function runs in the addon that registered it. @bedrock-core passes the selected stack and the tool when the event supplies one. [Cross-addon references](../references.md)
