---
sidebar_position: 2
description: "Define base drops with pools and entries, attach a table to a mob or block, or roll it by public ID."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Tables

A table chooses which items a roll produces. Give your own mob or block a native loot table path, or leave the table unattached and roll it when a quest completes. To change a vanilla or another addon’s mob drops, publish a global loot modifier in your own pack. [Global loot modifiers](./global-loot-modifiers.md)

## Place and name a table

Use any path under `packs/BP/loot_tables/` outside the three reserved folders `predicates/`, `item_modifiers/` and `modifiers/`. Include your namespace in native paths you share, such as `loot_tables/relics/sentinel.json`, to avoid collisions with other packs.

Bedrock components and native nested tables use that **file path**. @bedrock-core also publishes a **table ID** for scripts and namespaced references. By default the ID is the manifest namespace followed by the relative path without its extension. For this example the default is `relics:relics/sentinel`. Set the table’s optional `id` to `relics:sentinel` to give it a shorter public name. [Cross-addon references](./references.md)

## Define the sentinel’s sword

Each pool has a roll count and a set of entries. For each weighted roll, Minecraft picks an eligible entry. The Relics sentinel has only one choice, an iron sword. Bedrock enchants it and applies wear and lore. The final function names the sword only when the dead sentinel has the `captain` tag. [Creating a Loot Table on Microsoft Learn](https://learn.microsoft.com/en-us/minecraft/creator/documents/createloottable?view=minecraft-bedrock-stable)

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/relics/sentinel.json"
{
  "pools": [{
    "rolls": 1,
    "entries": [{
      "type": "item",
      "name": "minecraft:iron_sword",
      "functions": [
        { "function": "specific_enchants", "enchants": [{ "id": "sharpness", "level": 2 }] },
        { "function": "set_damage", "damage": 0.5 },
        { "function": "set_lore", "lore": ["Forged by the watch"] },
        {
          "function": "set_name", "name": "Captain’s blade",
          "conditions": [{ "condition": "core:entity_has_tag", "tag": "captain" }]
        }
      ]
    }]
  }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/relics/sentinel.ts"
import type { LootTable } from '@bedrock-core/server-runtime/loot';

export default {
  pools: [{
    rolls: 1,
    entries: [{
      type: 'item',
      name: 'minecraft:iron_sword',
      functions: [
        { function: 'specific_enchants', enchants: [{ id: 'sharpness', level: 2 }] },
        { function: 'set_damage', damage: 0.5 },
        { function: 'set_lore', lore: ['Forged by the watch'] },
        {
          function: 'set_name', name: 'Captain’s blade',
          conditions: [{ condition: 'core:entity_has_tag', tag: 'captain' }]
        }
      ]
    }]
  }]
} satisfies LootTable;
```

</TabItem>
</Tabs>

## Attach the table

Put the file path in the entity’s `minecraft:loot.table` component. Killing this sentinel with `doMobLoot` enabled drops the finished sword at the mob. To try both outcomes, summon a second sentinel and tag it `captain` before killing it. [Bedrock entity loot component](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_loot?view=minecraft-bedrock-stable)

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/entities/sentinel.json"
{
  "format_version": "1.21.0",
  "minecraft:entity": {
    "description": { "identifier": "relics:sentinel", "is_summonable": true, "is_spawnable": false },
    "components": {
      "minecraft:health": { "value": 20, "max": 20 },
      "minecraft:physics": {},
      "minecraft:loot": { "table": "loot_tables/relics/sentinel.json" }
    }
  }
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/entities/sentinel.ts"
import type { EntityDocument } from '@bedrock-core/bedrock-types';

export default {
  format_version: '1.21.0',
  'minecraft:entity': {
    description: { identifier: 'relics:sentinel', is_summonable: true, is_spawnable: false },
    components: {
      'minecraft:health': { value: 20, max: 20 },
      'minecraft:physics': {},
      'minecraft:loot': { table: 'loot_tables/relics/sentinel.json' }
    }
  }
} satisfies EntityDocument;
```

</TabItem>
</Tabs>

For a block you own, its `minecraft:loot` component takes the path directly as a string. Bedrock evaluates mining conditions such as `match_tool` during the break. On a resulting loose item, an @bedrock-core function receives the dimension. Put conditions that need the miner, tool or original block state in a player-mining modifier, or use a native tool check in the block table. [Block loot component](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_loot?view=minecraft-bedrock-stable) · [Mining modifiers](./global-loot-modifiers.md#add-a-conditional-mining-drop)

## Choose among eligible entries

Here the captain has a three-in-four chance to drop a Sharpness II sword. An ordinary sentinel always drops coal because the sword entry is ineligible.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/rewards/captain.json"
{
  "pools": [{
    "rolls": 1,
    "entries": [
      {
        "type": "item", "name": "minecraft:iron_sword", "weight": 3,
        "conditions": [{ "condition": "core:entity_has_tag", "tag": "captain" }],
        "functions": [{ "function": "specific_enchants", "enchants": [{ "id": "sharpness", "level": 2 }] }]
      },
      { "type": "item", "name": "minecraft:coal", "weight": 1 }
    ]
  }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/rewards/captain.ts"
import type { LootTable } from '@bedrock-core/server-runtime/loot';

export default {
  pools: [{
    rolls: 1,
    entries: [
      {
        type: 'item', name: 'minecraft:iron_sword', weight: 3,
        conditions: [{ condition: 'core:entity_has_tag', tag: 'captain' }],
        functions: [{ function: 'specific_enchants', enchants: [{ id: 'sharpness', level: 2 }] }]
      },
      { type: 'item', name: 'minecraft:coal', weight: 1 }
    ]
  }]
} satisfies LootTable;
```

</TabItem>
</Tabs>

## Alternatives

An `alternatives` entry checks its own conditions first, then visits `children` in order. The first eligible child enters the pool's weighted draw with its own weight. An unconditional final child provides a fallback. Selecting an empty child or a table that yields nothing still consumes that choice. Put a shared chance on the alternatives entry to roll once for all variants, or put a separate chance on each eligible variant.

@bedrock-core evaluates `alternatives` in scripted loot tables and global modifier bonus pools, including in packs targeting `1.26.50`. A child can use an @bedrock-core predicate to qualify or an @bedrock-core function to edit its result. Builder delegates eligible pools to Bedrock in tables explicitly using format `1.27.0` or later. Native alternatives in Preview 27.0.20 require Upcoming Creator Features. Pools that need scripted branch selection still use @bedrock-core. [Mojang Preview notes](https://feedback.minecraft.net/hc/en-us/articles/50854070328845-Minecraft-Beta-Preview-27-0-20)

`core:group` expands its children into the pool's weighted draw. Each child keeps its own conditions and weight. Groups and alternatives can nest.

## Limits

Pure native pools retain Bedrock’s luck, tiers and original event context. When a script condition decides which weighted entries qualify, Builder rejects combinations that would lose native luck, tiers or actor-dependent behavior. Put native-only item functions before the first scripted function in a chain. [Functions and execution order](./item-modifiers.md#order-functions-on-an-entry)

Use native tables for container contents. For an explicit roll or a `/loot` command, the available context comes from that operation. Death modifiers run on actual deaths. [Supported loot sources](./global-loot-modifiers.md#supported-events) · [Loot overloads on Microsoft Learn](https://learn.microsoft.com/en-us/minecraft/creator/documents/lootoverloads?view=minecraft-bedrock-stable)

## Next steps

- [Use another pack’s table by path or public ID](./references.md)
- [Roll a named table from script](./api/get-loot.md)
