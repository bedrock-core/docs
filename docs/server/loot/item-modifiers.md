---
sidebar_position: 4
description: "Use built-in loot functions, create custom item functions in TypeScript and group them into reusable item modifiers."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Item modifiers

A **function** changes one selected stack. Write it directly in a `functions` array for a single use. Each function can have its own `conditions` array. When those checks fail, the stack passes to the next function. [Create a custom item function](#create-a-custom-item-function)

An **item modifier** is a named list of functions saved under `loot_tables/item_modifiers/`. Tables and global loot modifiers can use its ID with `core:ref` to run those functions in order on a stack they have already selected.

## Vanilla functions

Use `satisfies LootItemModifier` for a named item modifier. Its `ScriptLootFunction` entries operate on the selected stack. For example, `set_name` can rename that stack. Put `furnace_smelt` in the native loot table so Bedrock can use the original kill context. Builder also checks this distinction in JSON item modifiers.

Microsoft lists Bedrock’s built-in loot and trade functions, their parameters, and which ones apply only to loot or only to trades. Use that catalog for operations such as enchanting a sword or setting its durability. [Minecraft loot and trade table functions](https://learn.microsoft.com/en-us/minecraft/creator/documents/lootandtradetablefunctions?view=minecraft-bedrock-stable)

## Built-in @bedrock-core functions

| Function | Fields | Effect |
| --- | --- | --- |
| `core:set_item` | `item` | Keeps the total quantity and migrates compatible stack data onto the replacement item |
| `core:copy_name` | `source` | Copies the Bedrock name tag of the subject (`this`) or killer (`attacker`). An unnamed or missing source leaves the stack's name alone |
| `core:limit_count` | `limit` | Clamps the current quantity before splitting it into stacks. Supply an exact integer or inclusive `min` and/or `max`. The resulting total stays between 0 and 255 |
| `core:apply_bonus` | `enchantment`, `formula`, optional `parameters` | Applies an enchantment formula to the quantity using the captured tool. An omitted tool leaves the quantity alone |
| `core:filtered` | `item_filter`, optional `on_pass` and `on_fail` | Tests the selected output item using Bedrock's `match_tool` item, tag, count, durability and enchantment fields. Each branch accepts one scripted function or an ordered list |
| `core:discard` | None | Removes the selected stack from the result |
| `core:ref` | `name` | Applies a named item modifier to the current stack |

### Change an item's type

`core:set_item` keeps the original stack data when the requested type is the same. For a different type, @bedrock-core starts with the destination's defaults and reapplies the changes it can read and write through Bedrock. For example, an iron pickaxe with a custom name, Efficiency III and 17 points of wear becomes a diamond pickaxe with the same name, enchantment and 17 points of wear. The diamond pickaxe supplies its own maximum durability.

| Stack data | What transfers |
| --- | --- |
| Name, lore and restrictions | The custom name, raw lore including translation keys, keep-on-death flag, item lock and Adventure mode block lists |
| Equipment | Enchantments accepted by the replacement, absolute wear capped at its maximum durability, the unbreakable flag and an applied color when both items expose the dyeable component |
| Books, potions and storage items | Text and translated book pages when the destination accepts them, the potion effect in a supported delivery type, and nested items when the whole inventory fits in its original slots |
| Dynamic properties | Values visible to the behavior pack running the function when the replacement is a non-stackable item |

The destination supplies its item tags, built-in abilities and book signing state. Bedrock also keeps some data private, including other packs' dynamic properties. Java-style component removals have no general Bedrock setter. When the total exceeds the replacement's stack limit, each resulting stack receives the migrated data. [Bedrock ItemStack API](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/itemstack?view=minecraft-bedrock-stable)

To name the replacement after the mob that dropped it, follow `core:set_item` with `core:copy_name` and `"source": "this"`.

To name only durable output, follow the replacement with this function. `target: "item"` checks the stack produced by the preceding step. `target: "tool"` checks the tool captured for the roll. [Component predicates](./predicates.md#check-for-a-component)

```json
{
  "function": "set_name",
  "name": "Field tool",
  "conditions": [{ "condition": "core:has_component", "target": "item", "component": "minecraft:durability" }]
}
```

### Apply a Fortune bonus

This modifier rolls the ore bonus, caps the total at four, and names emerald stacks containing at least two items. The filter sees the resulting count. A handler from another addon can also run in either branch under the usual manifest dependency rules.

```json
{
  "id": "relics:fortune_emeralds",
  "functions": [
    { "function": "core:apply_bonus", "enchantment": "minecraft:fortune", "formula": "minecraft:ore_drops" },
    { "function": "core:limit_count", "limit": { "max": 4 } },
    { "function": "core:filtered", "item_filter": { "item": "minecraft:emerald", "count": { "range_min": 2 } },
      "on_pass": { "function": "set_name", "name": "Emerald cache" } }
  ]
}
```

| Formula | Parameters | Effect |
| --- | --- | --- |
| `minecraft:ore_drops` | None | Draws an integer from zero through the enchantment level plus one, then multiplies the count by that number or one, whichever is greater |
| `minecraft:uniform_bonus_count` | `bonusMultiplier` | Adds a uniform random integer from zero through the level times the multiplier |
| `minecraft:binomial_with_bonus_count` | `extra`, `probability` | Adds one for each successful trial out of the level plus `extra` trials |

The scripted quantity limit is 255. A tool without the chosen enchantment has level zero, so it can still earn the `extra` binomial trials. [Tool context](./api/get-loot.md)

A custom function receives one Bedrock stack. If the reward exceeds the item's maximum stack size, returning the same item type and quantity preserves the full reward when applying a name, lore or other metadata. Returning a different type or quantity uses the returned stack's amount.

## Create a custom item function

1. Extend `LootFunctionRegistry` from `@bedrock-core/server-runtime/loot` in any `.ts` or `.d.ts` module your TypeScript project includes. Declare the ID in your manifest namespace and the fields it accepts. Relics declares `'relics:inscribe': { label: string }`.
2. Define the callback under that ID in the `functions` map of `registerLoot`. It receives the fields, the selected `ItemStack` and the loot context. Relics assigns `label` to `item.nameTag` and returns `item`. A callback can also return a replacement stack or `undefined` to discard the item.
3. Pass the result of `registerLoot` as `loot` to your existing `core.register` call. The pack’s script entry point can run this code directly or import the module that does. [Example with a separate handler module](./api/register-loot.md#1-declare-and-implement-the-handlers)
4. Use `{ "function": "relics:inscribe", "label": "Guild seal" }` in a `functions` array on a loot entry or inside a named item modifier. The selected stack gets the display name **Guild seal**.

An addon that calls `relics:inscribe` directly declares Relics as a required behavior-pack dependency. [Cross-addon manifest example](./references.md#decide-whether-the-provider-is-required)

## Order functions on an entry

In a mixed chain, put functions that require Bedrock before the first @bedrock-core or addon function. A function with an @bedrock-core condition also starts the scripted part of the chain. For example, the sentinel’s table puts `specific_enchants` and `set_damage` first, then checks a tag before calling `set_name`. The name change keeps the enchantment and wear. [Complete sword table](./tables.md#define-the-sentinels-sword)

The scripted part can also apply the vanilla functions `set_count`, `set_name` and `set_lore`. Keep effects that need the original actor or damage source, such as `looting_enchant`, on the naturally rolled item.

### Native functions on a bonus item

When a modifier creates a new item, Builder can emit a native table for the leading functions. Bedrock creates the stack, then @bedrock-core passes it to the remaining functions.

| Bonus item | Leading function | Result |
| --- | --- | --- |
| `minecraft:pig_spawn_egg` | `{ "function": "set_actor_id", "id": "minecraft:sheep" }` | The egg spawns a sheep. Give the bonus function an explicit entity ID. To inherit the original mob, omit `id` on its own native table. |
| `minecraft:chest` | `{ "function": "fill_container", "loot_table": "loot_tables/relics/cache.json" }` | The placed chest rolls the named table when opened. Use the native behavior-pack path, including `.json`. |

These leading functions can use `random_chance` or `random_difficulty_chance` as a gate. For example, gate `set_name` to name a bonus item only on Hard. A named item modifier always receives an existing stack. [Vanilla loot conditions](./predicates.md#vanilla-conditions)

## Publish an item modifier

Suppose a sentinel’s drop and a quest reward both need the same guild seal. Relics defines `set_lore` once under `loot_tables/item_modifiers/` so both rewards can reuse it.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/item_modifiers/mark_trophy.json"
{
  "id": "relics:mark_trophy",
  "functions": [{ "function": "set_lore", "lore": ["Guild seal"] }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/item_modifiers/mark_trophy.ts"
import type { LootItemModifier } from '@bedrock-core/server-runtime/loot';

export default {
  id: 'relics:mark_trophy',
  functions: [{ function: 'set_lore', lore: ['Guild seal'] }]
} satisfies LootItemModifier;
```

</TabItem>
</Tabs>

### Inline or by reference

Both `functions` lists below put **Guild seal** on the selected item. Use the first list for a one-off edit. Use the second to look up `relics:mark_trophy` and run its functions in order. Changing the shared definition updates every use of that ID.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="Inline functions"
[{ "function": "set_lore", "lore": ["Guild seal"] }]
```

```json title="Functions that reuse the named definition"
[{ "function": "core:ref", "name": "relics:mark_trophy" }]
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="Inline functions"
import type { ScriptLootFunction } from '@bedrock-core/server-runtime/loot';

[{ function: 'set_lore', lore: ['Guild seal'] }] satisfies ScriptLootFunction[];
```

```ts title="Functions that reuse the named definition"
import type { ScriptLootFunction } from '@bedrock-core/server-runtime/loot';

[{ function: 'core:ref', name: 'relics:mark_trophy' }] satisfies ScriptLootFunction[];
```

</TabItem>
</Tabs>

## Next steps

- [Apply the Relics seal to another addon’s reward](./references.md#use-the-relics-definitions-in-boneworks)
- [Change a mob’s existing drop](./global-loot-modifiers.md#change-a-mob-drop)
