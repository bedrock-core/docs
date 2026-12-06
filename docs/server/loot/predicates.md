---
sidebar_position: 3
description: "Use built-in loot conditions, create custom checks in TypeScript and group them into reusable predicates."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Predicates

A **predicate** is a named list of conditions saved under `loot_tables/predicates/`. Use the predicate’s ID with `core:ref` to apply the same checks in several places.

A **condition** is one check. You can write it directly in a `conditions` array. On a pool it gates the whole pool. On an entry it controls eligibility. On an item function it gates that specific change. Every condition in the array must pass. [Create a custom condition](#create-a-custom-condition)

## Vanilla conditions

Use `satisfies LootPredicate` for a named predicate. Conditions can nest inside `core:not`, `core:any_of` and `core:all_of`. Builder checks the same supported vanilla IDs in JSON predicates.

@bedrock-core accepts both `random_chance` and `minecraft:random_chance`. Builder writes the bare condition ID when it exports an @bedrock-core pack’s native table. Use bare condition IDs when writing JSON directly for Bedrock.

Microsoft maintains the list of Bedrock conditions, their fields and examples. Start there for checks such as `match_tool` and `random_chance_with_looting`. [Minecraft loot table conditions](https://learn.microsoft.com/en-us/minecraft/creator/documents/loottableconditions?view=minecraft-bedrock-stable)

Keep conditions that need the original Bedrock event on a native pool or entry. In a scripted condition list, including a named predicate, @bedrock-core also evaluates the vanilla conditions `random_chance`, `killed_by_player` and `match_tool`. On a player kill, `match_tool` checks the player's main hand at the death event. On a block break it checks the mining stack before wear. An explicit roll can supply `context.tool`. [Bedrock `match_tool` fields](https://learn.microsoft.com/en-us/minecraft/creator/documents/loottableconditions?view=minecraft-bedrock-stable#match_tool)

Use `{ "condition": "is_baby" }` directly inside an `entity_death`, `entity_drop` or `entity_equipment` modifier. @bedrock-core captures the age of the mob that triggered the rule. Keep `has_variant` and `has_mark_variant` on native tables. A mob can retain its native variant after its variant component disappears from the Script API. [Global loot modifiers](./global-loot-modifiers.md)

Use `random_difficulty_chance` on a native pool, entry or function. It also works on the leading native functions of a newly created bonus item. For example, `{ "condition": "random_difficulty_chance", "default_chance": 0, "hard": 1 }` applies that function only on Hard. Bedrock reads the world difficulty and rolls the chance. [Functions on a bonus item](./item-modifiers.md#native-functions-on-a-bonus-item)

## Built-in @bedrock-core conditions

| Condition | Fields | Passes when |
| --- | --- | --- |
| `core:entity_has_tag` | `tag` | The event entity has the tag. For a death this is the mob, and for a mining modifier it is the miner |
| `core:killer_has_tag` | `tag` | The killer has the tag |
| `core:dimension` | `dimension` | The context’s dimension ID equals the given ID, such as `minecraft:overworld` |
| `core:block_state` | `state`, `value` | The original block permutation has that boolean, number or string value |
| `core:has_component` | `target`, `component` | The selected subject has the named Script API component |
| `core:entity_component_value` | `target`, `component`, `value` | The numeric value of `minecraft:variant` or `minecraft:color` equals the supplied number |
| `core:entity_property` | `target`, `property`, `value` | The declared Bedrock entity property equals the supplied string, number or boolean |
| `core:entity_name` | `target`, `name` | The captured custom name exactly matches the supplied text, including case |
| `core:entity_scores` | `entity`, `scores` | The subject (`this`) or killer (`attacker`) has a score in every listed objective and each score meets its inclusive integer bounds |
| `core:table_bonus` | `enchantment`, `chances` | A random roll passes the chance at the captured tool's enchantment level. Level zero includes an empty hand. Higher levels use the last listed chance |
| `core:time_check` | `value`, optional `period` and `clock` | The Overworld clock falls within inclusive integer bounds. `period` repeats the check every given number of ticks. The supported clock is `minecraft:overworld` |
| `core:all_of` | `terms` | Every child condition passes |
| `core:any_of` | `terms` | At least one child condition passes |
| `core:not` | `term` | The child condition fails |
| `core:ref` | `name` | The named predicate’s conditions pass |

### Check for a component

Use `target: "this"` for the event entity and `"attacker"` for the credited attacker. For example, a brown panda matches `{ "condition": "core:entity_component_value", "target": "this", "component": "minecraft:variant", "value": 4 }`. A coral zombie nautilus instead exposes a named property and matches `{ "condition": "core:entity_property", "target": "this", "property": "minecraft:variant", "value": "coral" }`. Both checks can be combined with an exact entity target.

@bedrock-core reads the values requested by installed rules. An absent value fails the equality check. Zero and false are ordinary values. A read error also prevents a negated comparison from passing. Explicit rolls can supply `entityComponentValues` and `entityProperties`, or their `killerComponentValues` and `killerProperties` counterparts.

`{ "condition": "core:has_component", "target": "tool", "component": "minecraft:durability" }` passes for a pickaxe even at full durability. It checks component presence. Use `match_tool` to test a specific amount of durability.

| Target | What @bedrock-core checks |
| --- | --- |
| `this` | The event mob, or the miner for a player block break |
| `attacker` | The credited attacking entity at death |
| `block` | The original block's active permutation in a player block-break modifier |
| `tool` | The player's main-hand stack at death, the mining stack before wear, or the tool supplied for an explicit roll |
| `item` | The current output stack inside an item function's `conditions`, including a named predicate called there |

Use namespaced IDs. Bedrock lists its readable built-ins in `EntityComponentTypes`, `BlockComponentTypes` and `ItemComponentTypes`. Blocks and items can also expose custom components registered by another installed addon. For entities, `minecraft:health` and `minecraft:is_baby` are readable. Behavior-pack filters can see additional components such as `minecraft:damage_sensor` and `minecraft:behavior.panic`. @bedrock-core rejects those IDs even inside `core:not`. To apply a modifier to every type with a component, put the selector in the modifier's `target`. [EntityComponentTypes](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entitycomponenttypes?view=minecraft-bedrock-stable) · [Component-based modifier targets](./global-loot-modifiers.md#target-a-component-across-addons)

### Combine time and Fortune checks

These checks grant eligibility during the second half of each Minecraft day. Fortune I gives a 25% chance and Fortune II or higher gives a 50% chance.

```json
{
  "conditions": [
    { "condition": "core:time_check", "period": 24000, "value": { "min": 12000 } },
    { "condition": "core:table_bonus", "enchantment": "minecraft:fortune", "chances": [0, 0.25, 0.5] }
  ]
}
```

For scores and time, a number matches exactly. A range can specify `min`, `max`, or both. For example, `"scores": { "rank": { "min": 5 }, "penalties": 0 }` requires both scores, including an assigned zero in `penalties`. Natural events capture the objectives referenced by installed loot when the event occurs. [Explicit roll context](./api/get-loot.md)

## Create a custom condition

1. Extend `LootConditionRegistry` from `@bedrock-core/server-runtime/loot` in any `.ts` or `.d.ts` module your TypeScript project includes. Declare the ID in your manifest namespace and the fields it accepts. Relics declares `'relics:has_rank': { tag: string }`.
2. Define the callback under that ID in the `conditions` map of `registerLoot`. Return `true` when the check passes. Relics uses `({ tag }, context) => context.entityTags?.includes(tag) === true`.
3. Pass the result of `registerLoot` as `loot` to your existing `core.register` call. The pack’s script entry point can run this code directly or import the module that does. [Example with a separate handler module](./api/register-loot.md#1-declare-and-implement-the-handlers)
4. Use `{ "condition": "relics:has_rank", "tag": "captain" }` in a `conditions` array, including inside a named predicate. On a mob’s death, this checks whether the mob has the `captain` tag.

An addon that calls `relics:has_rank` directly declares Relics as a required behavior-pack dependency. [Cross-addon manifest example](./references.md#decide-whether-the-provider-is-required)

## Publish a predicate

This Relics predicate passes when the killer has the `guild` tag. A global loot modifier can reference `relics:guild_member` to apply a reward only to guild kills.

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/predicates/guild_member.json"
{
  "id": "relics:guild_member",
  "conditions": [{ "condition": "core:killer_has_tag", "tag": "guild" }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/predicates/guild_member.ts"
import type { LootPredicate } from '@bedrock-core/server-runtime/loot';

export default {
  id: 'relics:guild_member',
  conditions: [{ condition: 'core:killer_has_tag', tag: 'guild' }]
} satisfies LootPredicate;
```

</TabItem>
</Tabs>

## Next steps

- [Use the guild predicate in a Boneworks global loot modifier](./references.md#use-the-relics-definitions-in-boneworks)
- [Apply a function conditionally to a selected item](./tables.md#define-the-sentinels-sword)
