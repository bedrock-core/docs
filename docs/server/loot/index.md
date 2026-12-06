---
sidebar_position: 1
description: "Create a loot table for your own block or mob, or change a shared mob drop from your own behavior pack."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Loot tables

## How the pieces fit

A **condition** checks whether something should happen, such as whether the killer has a tag. A **function** changes a selected item, such as setting its lore. Write either inline for a single use, or give a list a name so several loot documents can reuse it.

| Page | What it defines |
| --- | --- |
| [Tables](./tables.md) | Which items a mob, block or scripted reward can roll |
| [Predicates](./predicates.md) | A named list of conditions that must all pass. Reuse it in a `conditions` array with `core:ref` |
| [Item modifiers](./item-modifiers.md) | A named list of functions that run in order on one stack. Reuse it in a `functions` array with `core:ref` |
| [Global loot modifiers](./global-loot-modifiers.md) | Which loot event to act on and what to add or change when it occurs |

Use vanilla and @bedrock-core built-ins directly. To create a new condition or function in code, implement it with `registerLoot` and use its namespaced ID in your loot documents. [Register custom conditions and functions](./api/register-loot.md)

Bedrock and individual addons own their table files. A global loot modifier lets each installed addon add to the same zombie’s drops from its own pack. Pack order selects the winning file when packs supply the same native path. [Cross-addon references](./references.md)

## Add a drop to a vanilla zombie

**1. Register the behavior pack.** Give the scripted pack a manifest namespace. This example uses `relics`.

```ts title="packs/BP/scripts/main.ts"
import { core } from '@bedrock-core/server-runtime';
import manifest from '../manifest.json';

core.register({ manifest });
```

**2. Add this file to Relics.** Choose JSON or a TypeScript Generator template for each output path. Builder discovers both under `loot_tables/`. Only addons that implement custom conditions or functions need `registerLoot`.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/modifiers/zombie_emerald.json"
{
  "id": "relics:zombie_emerald",
  "target": { "source": "entity_death", "entity": "minecraft:zombie" },
  "pools": [{
    "rolls": 1,
    "entries": [{ "type": "item", "name": "minecraft:emerald" }]
  }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/modifiers/zombie_emerald.ts"
import type { LootModifier } from '@bedrock-core/server-runtime/loot';

export default {
  id: 'relics:zombie_emerald',
  target: { source: 'entity_death', entity: 'minecraft:zombie' },
  pools: [{
    rolls: 1,
    entries: [{ type: 'item', name: 'minecraft:emerald' }]
  }]
} satisfies LootModifier;
```

</TabItem>
</Tabs>

**3. Kill a zombie with `doMobLoot` enabled.** One emerald drops at its death position alongside the items Bedrock rolled. Boneworks can independently turn any rotten flesh into bones. With both packs enabled, the zombie drops the emerald and the converted bones. [Boneworks global loot modifier](./global-loot-modifiers.md#change-a-mob-drop)

## Next steps

- [Give a mob an enchanted drop](./tables.md#define-the-sentinels-sword)
- [Roll a quest reward from script](./api/get-loot.md#roll-a-reward-for-a-quest)
