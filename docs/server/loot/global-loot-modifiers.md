---
sidebar_position: 5
description: "Change entity drops, add player-mining rewards and equip newly spawned mobs from your own pack."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Global loot modifiers

A **global loot modifier** targets an event such as a zombie death or a player breaking stone. It can add new drops, change existing stacks or supply spawn equipment, depending on the event. To reuse the same changes across several rules, reference a named item modifier in a `modify_drops` change’s `functions` array. [Item modifiers](./item-modifiers.md)

Save the rule under `loot_tables/modifiers/` with an `id` in your pack’s namespace. @bedrock-core gathers rules from installed packs and applies them once per event. Vanilla or the addon that owns the base table keeps ownership of that file.

The loot runtime assigns the shared rules to one provider through a capability. [How loot uses a capability](../guides/capabilities.md#how-loot-uses-a-capability)

## Supported events

| `target.source` | Select with | What the modifier can do |
| --- | --- | --- |
| `entity_death` | `target.entity` | Roll bonus pools at the death position and transform matching native drops. Respects `doMobLoot` |
| `entity_drop` | `target.entity` | Transform stacks reported by a living entity’s item-drop event and roll bonus pools once per event |
| `block_break` | `target.block` | Add bonus pools at the center of a player-mined block. Requires `doTileDrops` and skips Creative |
| `entity_equipment` | `target.entity`, `target.slot` | Fill an empty slot on a newly spawned mob from a native gear table, or replace an item named by `target.item` |

Container generation, fishing catches, trial spawner rewards and vault rewards fall outside the supported events. Use native tables for structure chests and chest minecarts. For a reward triggered by your own script, roll a named table explicitly. [Scripted rewards](./api/get-loot.md#roll-a-reward-for-a-quest)

## Target a component across addons

Use an exact ID for a single type, or put `{ "has_component": "namespace:component" }` in `target.block` or `target.entity` to match every type carrying that component. A target selects which events reach the rule. Its `conditions` can narrow those events further. Exact-ID and component rules run together in the usual priority and ID order.

This rule gives one amethyst shard when a player mines a block carrying `relics:charged` with a tool that has durability.

```json title="packs/BP/loot_tables/modifiers/charged_shard.json"
{
  "id": "relics:charged_shard",
  "target": { "source": "block_break", "block": { "has_component": "relics:charged" } },
  "conditions": [{ "condition": "core:has_component", "target": "tool", "component": "minecraft:durability" }],
  "pools": [{ "entries": [{ "type": "item", "name": "minecraft:amethyst_shard" }] }]
}
```

If another addon attaches `relics:charged` only to its storm ore's charged permutation, that permutation qualifies automatically. Its ordinary ore keeps its usual drops. @bedrock-core checks the block before it disappears and awards the bonus after the break succeeds. A cancelled break gives no bonus. Reading a component by its full ID works independently of @bedrock-core handler dependencies. Both packs keep ownership of their native tables.

For entities, `"entity": { "has_component": "minecraft:is_baby" }` selects baby pigs, baby zombies and custom mobs with that active component. Use it on death, living drops or spawn equipment. To apply a rule only to baby zombies, keep the exact zombie target and add the vanilla `is_baby` condition. [Component predicates](./predicates.md#check-for-a-component)

## Change a mob drop

Relics adds an emerald to zombie deaths in the [overview example](./index.md). Boneworks can change the rotten flesh from the same death into bones. Each rule has a distinct ID and either pack can run on its own.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/modifiers/zombie_bones.json"
{
  "id": "boneworks:zombie_bones",
  "target": { "source": "entity_death", "entity": "minecraft:zombie" },
  "modify_drops": [{
    "match": { "item": "minecraft:rotten_flesh" },
    "functions": [{ "function": "core:set_item", "item": "minecraft:bone" }]
  }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/modifiers/zombie_bones.ts"
import type { LootModifier } from '@bedrock-core/server-runtime/loot';

export default {
  id: 'boneworks:zombie_bones',
  target: { source: 'entity_death', entity: 'minecraft:zombie' },
  modify_drops: [{
    match: { item: 'minecraft:rotten_flesh' },
    functions: [{ function: 'core:set_item', item: 'minecraft:bone' }]
  }]
} satisfies LootModifier;
```

</TabItem>
</Tabs>

`pools` adds newly rolled items. `modify_drops` operates on existing stacks. Each change selects a type with `match.item` and applies its `functions` when its optional `conditions` pass. Put `conditions` on the modifier itself to gate the whole rule. Higher `priority` values run first (default `0`), then IDs sort in ascending order. Each matching change sees the previous change’s result.

The `core:set_item` function above is inline. To reuse a list of functions across several rules, put it in a named item modifier and call it from each rule’s `functions` with `core:ref`. [Inline functions and item modifiers](./item-modifiers.md#inline-or-by-reference)

To reward a player who holds a Looting II weapon, put these conditions on the death modifier. If the player fires an arrow and switches to that weapon before the mob dies, the weapon qualifies. A weapon that breaks on the final hit leaves the hand empty. [Death-event tool snapshots](./api/get-loot.md)

```json
[
  { "condition": "killed_by_player" },
  { "condition": "match_tool", "enchantments": [{ "enchantment": "looting", "levels": 2 }] }
]
```

## Add a conditional mining drop

Mining stone with an iron pickaxe gives a player tagged `prospector` an emerald alongside the normal drop. The event supplies the miner’s tags, the broken block’s original states and the tool just before the break.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/modifiers/prospector.json"
{
  "id": "relics:prospector",
  "target": { "source": "block_break", "block": "minecraft:stone" },
  "conditions": [
    { "condition": "core:entity_has_tag", "tag": "prospector" },
    { "condition": "match_tool", "item": "minecraft:iron_pickaxe" }
  ],
  "pools": [{ "rolls": 1, "entries": [{ "type": "item", "name": "minecraft:emerald" }] }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/modifiers/prospector.ts"
import type { LootModifier } from '@bedrock-core/server-runtime/loot';

export default {
  id: 'relics:prospector',
  target: { source: 'block_break', block: 'minecraft:stone' },
  conditions: [
    { condition: 'core:entity_has_tag', tag: 'prospector' },
    { condition: 'match_tool', item: 'minecraft:iron_pickaxe' }
  ],
  pools: [{ rolls: 1, entries: [{ type: 'item', name: 'minecraft:emerald' }] }]
} satisfies LootModifier;
```

</TabItem>
</Tabs>

To accept any pickaxe, use the vanilla `match_tool` field `"minecraft:match_tool_filter_any": ["minecraft:is_pickaxe"]` in place of `item`. The break event identifies the block and tool but does not identify the item entities Bedrock dropped. This is why a modifier can add a bonus to a decorated pot but cannot safely replace its bricks or contents. Set the base drops for a block you own in its own table. [Block tables](./tables.md#attach-the-table) · [PlayerBreakBlockAfterEvent](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/playerbreakblockafterevent?view=minecraft-bedrock-stable)

## Equip a skeleton on spawn

Relics publishes a native helmet table. Bedrock rolls its name and enchantment directly into the equipment slot.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/relics/patrol_helmet.json"
{
  "id": "relics:patrol_helmet",
  "pools": [{ "rolls": 1, "entries": [{
    "type": "item", "name": "minecraft:golden_helmet",
    "functions": [
      { "function": "set_name", "name": "Watch helm" },
      { "function": "specific_enchants", "enchants": [{ "id": "protection", "level": 2 }] }
    ]
  }] }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/relics/patrol_helmet.ts"
import type { LootTable } from '@bedrock-core/server-runtime/loot';

export default {
  id: 'relics:patrol_helmet',
  pools: [{ rolls: 1, entries: [{
    type: 'item', name: 'minecraft:golden_helmet',
    functions: [
      { function: 'set_name', name: 'Watch helm' },
      { function: 'specific_enchants', enchants: [{ id: 'protection', level: 2 }] }
    ]
  }] }]
} satisfies LootTable;
```

</TabItem>
</Tabs>

Boneworks names that table by its public ID and targets a skeleton’s head slot. An occupied slot keeps its helmet. Set `target.item` when a specific existing item should be replaced.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/modifiers/skeleton_helmet.json"
{
  "id": "boneworks:skeleton_helmet",
  "target": { "source": "entity_equipment", "entity": "minecraft:skeleton", "slot": "slot.armor.head" },
  "table": "relics:patrol_helmet"
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/modifiers/skeleton_helmet.ts"
import type { LootModifier } from '@bedrock-core/server-runtime/loot';

export default {
  id: 'boneworks:skeleton_helmet',
  target: { source: 'entity_equipment', entity: 'minecraft:skeleton', slot: 'slot.armor.head' },
  table: 'relics:patrol_helmet'
} satisfies LootModifier;
```

</TabItem>
</Tabs>

Valid slots are `slot.weapon.mainhand`, `slot.weapon.offhand`, `slot.armor.head`, `slot.armor.chest`, `slot.armor.legs` and `slot.armor.feet`. A rule writes at most one stack. An empty roll leaves the slot as it was.

Put @bedrock-core conditions on the equipment modifier. Its gear table and any nested tables must be native because Bedrock delivers the stack straight to the slot. Spawns and births qualify. Loading an existing mob or transforming it does not trigger the rule. [References to gear tables](./references.md) · [Bedrock entity initialization causes](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entityinitializationcause?view=minecraft-bedrock-stable)

## Next steps

- [Reuse an item modifier or predicate from another addon](./references.md)
- [Look up conditions and publish reusable predicates](./predicates.md)
