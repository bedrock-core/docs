---
sidebar_position: 1
slug: /loot/get-loot
description: "Roll a named loot table explicitly for a scripted interaction or quest reward."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# getLoot

Use `getLoot().rollAsync()` for a scripted reward that can call another addon's handler. Mob death drops go to the death position automatically.

## Signature

```ts
getLoot(runtime?: Runtime): LootService | undefined
```

## Usage

### Drop a table when an entity dies

Set the mob’s `minecraft:loot.table` to its owned loot-table path. Bedrock rolls it at death. @bedrock-core applies its inline functions and eligible cross-addon modifiers at the dropped item’s location. No call to `getLoot()` is required. [Complete entity and table example](../tables.md#attach-the-table)

### Roll a reward for a quest

This table gives an emerald three quarters of the time and an amethyst shard one quarter of the time. Its public name is `relics:guild_cache`. Leave the table unattached to any entity or block. A quest completion, timer or custom interaction can roll it by that name.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/rewards/guild_cache.json"
{
  "id": "relics:guild_cache",
  "pools": [{
    "rolls": 1,
    "entries": [
      { "type": "item", "name": "minecraft:emerald", "weight": 3 },
      { "type": "item", "name": "minecraft:amethyst_shard", "weight": 1 }
    ]
  }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/rewards/guild_cache.ts"
import type { LootTable } from '@bedrock-core/server-runtime/loot';

export default {
  id: 'relics:guild_cache',
  pools: [{
    rolls: 1,
    entries: [
      { type: 'item', name: 'minecraft:emerald', weight: 3 },
      { type: 'item', name: 'minecraft:amethyst_shard', weight: 1 }
    ]
  }]
} satisfies LootTable;
```

</TabItem>
</Tabs>

The quest puts its reward in the claimant’s inventory and drops any overflow at their feet.

```ts title="packs/BP/scripts/quest.ts"
import type { Player } from '@minecraft/server';
import { getLoot } from '@bedrock-core/server-runtime/loot';

export async function awardQuest(player: Player): Promise<void> {
  const loot = getLoot();
  const bag = player.getComponent('inventory')?.container;
  if (!loot || !bag) return;

  for (const stack of await loot.rollAsync('relics:guild_cache', { dimension: player.dimension.id, origin: player.location })) {
    const overflow = bag.addItem(stack);
    if (overflow) player.dimension.spawnItem(overflow, player.location);
  }
}
```

## Returns

On a registered addon, `getLoot()` returns its loot service and installs it on first use if needed. Before registration it returns `undefined`.

| Method | Result |
| --- | --- |
| `rollAsync(id, context?)` | Returns a `Promise<ItemStack[]>` and waits for any remote conditions or functions in the chosen entries. |
| `roll(id, context?)` | Returns `ItemStack[]` synchronously. Reaching a handler in another script realm throws an error directing you to `rollAsync()`. |
| `replace(data)` | Replaces this addon’s entire publication. An empty object withdraws it. File-authored definitions participate in the same publication. |

For an explicit cross-addon roll, pass a loaded `origin` in the specified dimension when you have one. The provider uses a temporary native inventory there to preserve item data. Without an origin, @bedrock-core uses a player’s position in that dimension or the world spawn coordinates.

Both methods return an empty array for a valid empty roll. A missing table, unresolved reference or cycle fails the roll. Referenced providers must have finished publishing.

`LootContext` accepts entity and killer type IDs and tags, along with the dimension ID. Entity death, drop and spawn-equipment rules capture the mob’s `isBaby` value when the event arrives.

For an explicit `core:has_component` check, supply `entityComponents`, `killerComponents` or `blockComponents`. Each map records a boolean per namespaced component. For example, `{ block: 'caverns:storm_ore', blockComponents: { 'relics:charged': false } }` records an observed uncharged block. An identified subject with a missing observation fails the check with a diagnostic, including under negation. A tool check reads `context.tool` directly, and an item-function check reads the current output stack. [Component predicates](../predicates.md#check-for-a-component)

For a value comparison, pass its observation on the corresponding actor. For example, `{ entity: 'minecraft:panda', entityComponentValues: { 'minecraft:variant': 4 } }` identifies a brown panda. A named property uses `entityProperties`, such as `{ 'minecraft:climate_variant': 'cold' }`. Use `null` for a component or property observed to be absent.

For an explicit `core:entity_scores` check, supply `entity` and `entityScores` for the subject, or `killer` and `killerScores` for the attacker. Each score map associates objective IDs with integer scores. `core:copy_name` reads `entityName` or `killerName`. Natural events fill these fields from the actors they expose. [Predicates](../predicates.md) · [Item modifiers](../item-modifiers.md)

On a death credited to a player, `context.tool` is a copy of that player's main-hand stack when @bedrock-core receives the death event. Bonus pools, changes to native drops and handlers in other addons share that snapshot. An empty hand gives `undefined`. If another addon switches the player's slot after @bedrock-core takes the snapshot, Bedrock can use the new slot for its own later loot roll.

A player-mined block supplies `block`, `blockStates`, the miner as `entity` and `entityTags`, and the actual pre-break `tool` stack. Pass an `ItemStack` in `context.tool` to use Bedrock’s native `match_tool` in an explicit roll. A supplied snapshot cannot recreate the native killer or damage source of an earlier death. [LootTableManager](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/loottablemanager?view=minecraft-bedrock-stable)
