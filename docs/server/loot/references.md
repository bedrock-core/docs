---
sidebar_position: 6
description: "Choose a native file path, a published loot ID or a registered handler and declare the dependency it needs."
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Cross-addon references

Two addons can modify the same zombie independently. A reference is needed when one pack wants to use a particular table, predicate, item modifier or handler supplied by another. The form of the reference determines how it resolves.

## Choose the reference

| What Boneworks wants to use | What to write in Boneworks | How it resolves |
| --- | --- | --- |
| A native child table in Relics | A `loot_table` entry with `name: "loot_tables/relics/patrol_helmet.json"` | Bedrock reads the file from the active pack stack. Use a provider-specific path to avoid same-path overrides |
| A published Relics table | A `loot_table` entry with `name: "relics:patrol_helmet"`, or the same ID in an equipment modifier’s `table` | @bedrock-core looks up the table by public ID. A script can also pass the ID to `rollAsync()` |
| A published Relics predicate | `{ "condition": "core:ref", "name": "relics:guild_member" }` | Checks the conditions stored in the predicate |
| A published Relics item modifier | `{ "function": "core:ref", "name": "relics:mark_trophy" }` | Runs the stored functions on the selected stack |
| A TypeScript handler registered by Relics | `{ "function": "relics:inscribe", "label": "Guild seal" }` or `{ "condition": "relics:has_rank", "tag": "captain" }` | The document owner declares Relics as a **required dependency**. @bedrock-core sends the call to Relics |

## Decide whether the provider is required

**Referencing data.** A file path or published ID needs its provider’s content to be present to resolve. These references do not by themselves require a manifest declaration for handler access. If Boneworks depends on Relics for its main reward, declare Relics as required. For optional compatibility, put the integration in its own modifier. A missing published predicate, item modifier or equipment table causes @bedrock-core to skip that modifier and report it in the content log. An explicit roll of a missing public ID fails.

**Calling code.** If a Boneworks document directly names a Relics condition or function, add an entry to `dependencies` in the Boneworks behavior-pack manifest. Use Relics’ actual manifest namespace, behavior-pack header UUID and version. For example, the following is one entry in the existing array.

```json
{ "namespace": "relics", "uuid": "709c17ee-648d-41d6-8836-1f4373c50511", "version": "1.0.0" }
```

Builder rejects a direct foreign handler ID if the provider is absent from `dependencies` or appears only in `optionalDependencies`. Relics registers the implementation. Boneworks uses ordinary pack registration. For typed templates, include the provider’s registry declarations in the consumer’s TypeScript project. [Register and call a custom handler](./api/register-loot.md#2-use-the-handlers-in-a-named-table)

The dependency belongs to **the pack that writes the handler ID**. If Boneworks uses `core:ref` to read a Relics predicate and that predicate calls a Guild addon’s custom condition, Relics declares Guild as required. Boneworks only references the published predicate.

## Use the Relics definitions in Boneworks

Relics ships the guild-member predicate and the guild seal item modifier. Boneworks ships the following global loot modifier. Its first reference checks the killer. Its second applies the seal to each iron sword the sentinel dropped. [Guild-member predicate](./predicates.md#publish-a-predicate) · [Guild seal item modifier](./item-modifiers.md#publish-an-item-modifier)

<Tabs groupId="loot-authoring">
<TabItem value="json" label="JSON" default>

```json title="packs/BP/loot_tables/modifiers/sentinel_reward.json"
{
  "id": "boneworks:sentinel_reward",
  "target": { "source": "entity_death", "entity": "relics:sentinel" },
  "conditions": [{ "condition": "core:ref", "name": "relics:guild_member" }],
  "pools": [{
    "rolls": 1,
    "entries": [{ "type": "item", "name": "minecraft:emerald" }]
  }],
  "modify_drops": [{
    "match": { "item": "minecraft:iron_sword" },
    "functions": [{ "function": "core:ref", "name": "relics:mark_trophy" }]
  }]
}
```

</TabItem>
<TabItem value="ts" label="TypeScript">

```ts title="packs/BP/loot_tables/modifiers/sentinel_reward.ts"
import type { LootModifier } from '@bedrock-core/server-runtime/loot';

export default {
  id: 'boneworks:sentinel_reward',
  target: { source: 'entity_death', entity: 'relics:sentinel' },
  conditions: [{ condition: 'core:ref', name: 'relics:guild_member' }],
  pools: [{
    rolls: 1,
    entries: [{ type: 'item', name: 'minecraft:emerald' }]
  }],
  modify_drops: [{
    match: { item: 'minecraft:iron_sword' },
    functions: [{ function: 'core:ref', name: 'relics:mark_trophy' }]
  }]
} satisfies LootModifier;
```

</TabItem>
</Tabs>

With both packs active and `doMobLoot` enabled, a guild member killing the sentinel gets an extra emerald. The sentinel’s sword keeps its enchantment and gains the seal. A kill without the guild tag leaves the original drop intact.

## Next steps

- [Define a table that calls a required addon’s handler directly](./api/register-loot.md#2-use-the-handlers-in-a-named-table)
- [Roll a published table from script](./api/get-loot.md#roll-a-reward-for-a-quest)
