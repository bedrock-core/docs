---
sidebar_position: 4
description: "Elect one addon to run a shared service and coordinate its commands, state, and recovery."
---

# Runtime capabilities

Use a capability when several addons can run the same service and one of them should own its execution in the world.

## How a capability works

A **provider** supplies the service implementation. A **consumer** uses the same contract and receives a typed handle without offering an implementation. The runtime elects one compatible provider as the **coordinator**. That provider runs a **worker** for each named **unit**. For a shared counter service, each unit is a separate counter with its own value and command queue.

Addons join the same election when their `id`, `contract` major and `profile` match. Use a namespaced `id` and a profile shared by implementations that can exchange checkpoints. The highest `implementation` version wins. Equal versions are ordered by addon namespace, with the lowest namespace winning. `status` reports `discovering`, `unavailable`, `ready` or `stopped`. Wait for `ready` before creating or requesting a unit.

## Declare a shared counter

Put the contract in a module both the provider and consumer can import. All four `accept` entries are runtime type guards for data crossing the pack boundary. They also infer the TypeScript types of the returned handle. Use finite JSON values for those payloads.

```ts title="counter-contract.ts"
const finiteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const counterContract = {
  id: 'demo:counter',
  contract: 1,
  profile: 'counter-v1',
  accept: {
    command: finiteNumber,
    checkpoint: finiteNumber,
    snapshot: finiteNumber,
    result: finiteNumber,
  },
};
```

| Guard | Value it checks in this example |
| --- | --- |
| `accept.command` | The amount to add, sent with `request()` |
| `accept.checkpoint` | The stored total that initializes or restores a worker |
| `accept.snapshot` | The current total published for other addons to read |
| `accept.result` | The new total returned to the caller of one command |

### Register a provider

The provider adds a version and a worker factory. Initialization stays local until the runtime commits the assignment. `capability(spec)` installs the service through `core.register()` and releases it with the runtime.

```ts title="main.ts (provider)"
import { capability, core } from '@bedrock-core/server';
import manifest from '../manifest.json';
import { counterContract } from './counter-contract';

core.register({
  manifest,
  counter: capability({
    ...counterContract,
    implementation: '1.0.0',
    worker(_context, checkpoint) {
      let count = checkpoint ?? 0;
      return {
        command(amount, context) {
          context.assertActive();
          count += amount;
          return count;
        },
        checkpoint: () => count,
        snapshot: () => count,
        stop() {},
      };
    },
  }),
});
```

### Register a consumer

Pass just the shared contract to `capability()`. The handle sends commands to the elected provider. Call the example from a player interaction after the service is ready. Each player ID names a separate counter.

```ts title="main.ts (consumer)"
import type { Player } from '@minecraft/server';
import { capability, core } from '@bedrock-core/server';
import manifest from '../manifest.json';
import { counterContract } from './counter-contract';

const { counter } = core.register({
  manifest,
  counter: capability(counterContract),
});

export async function incrementCounter(player: Player): Promise<number | undefined> {
  if (counter.status.get() !== 'ready') return undefined;

  await counter.create(player.id);
  return counter.request(player.id, 1);
}

export function readCounter(player: Player): number | undefined {
  return counter.state(player.id).get()?.snapshot;
}
```

`create(unit, checkpoint?)` reuses an active unit with the same name. `request(unit, command)` queues a command on that unit and returns its result. `state(unit)` is a read-only observable of the worker's last published snapshot, assignment and pause status. It can be `undefined` before the publication arrives. `close(unit)` closes the unit and releases its worker.

## Run work under the assignment

The worker's context reports whether its assignment is still active. For asynchronous work, check `context.isActive()` or call `context.assertActive()` after awaiting and before writing to the world. Use `stop()` to release resources owned by the worker.

Commands for a unit run in sequence. To retry the same payload, keep a `commandId()` and pass it as `{ id }` to `request()`. Retained results can satisfy a retry without repeating the command. The default request timeout is 80 ticks. A timeout ends the caller's wait while execution may continue.

Workers can also define a synchronous `tick(context)`. The scheduler shares a soft budget of 4 ms per runtime across scheduled capability work and checks that budget between callbacks. Read `context.elapsedTicks` to account for deferred ticks. `core.capabilities.configure({ tickBudgetMs })` changes the budget and `core.capabilities.metrics` reports the elapsed time, executed callbacks and deferrals.

Use `defineCapabilityWorker()` to package a worker and its contract as a reusable definition. Its factory takes a third argument for local services. `bindCapabilityWorker(definition, environment)` supplies those services and returns the contract and factory you can pass to `capability()` with an `implementation` version. Libraries that already manage installation can call `core.capabilities.define(spec)` on a registered runtime and stop the returned handle with their installation lifetime.

## Recover a unit

After a change of coordinator, previously assigned units appear in `recoverable`. The elected coordinator chooses a policy with `recover(unit, policy, checkpoint?)`. It can also recover a faulted unit from its current term.

| Policy | Behavior |
| --- | --- |
| `adopt` | Ask the reachable former worker to drain its commands, then transfer its checkpoint and retained command history |
| `rebuild` | Start a new worker from the supplied checkpoint or its default state, with a fresh command history |
| `drop` | Release the unit name and stop the former worker if it is reachable |

The library owns any durable save data and decides how to reconstruct work after an owner disappears. The worker must check its assignment before world effects. An effect already applied to the world can survive a change of coordinator.

## How loot uses a capability

The loot runtime assigns its global loot modifiers to one provider. Bedrock sends the events to each pack, and the assigned provider uses `context.isActive()` before processing the shared rules. The loot registry already publishes the rules, so a replacement worker can rebuild from that registry.

Loot uses `null` for `command`, `result`, `checkpoint` and `snapshot` because it uses the assignment and gets its input from world events. Each `accept` guard checks for exactly `null`. Addons author their global loot modifiers through the loot system, which manages its own capability. [Global loot modifiers](../loot/global-loot-modifiers.md)

## Limits

| Option | Default | What it bounds |
| --- | --- | --- |
| `limits.maxUnits` | 32 | Active and reserved units on the elected provider |
| `limits.maxPending` | 32 | Pending control and command requests |
| `limits.maxClients` | 32 | Retained caller incarnations per unit |
| `limits.historySize` | 128 | Recent results per unit, within the payload budget |
| `limits.maxPayloadBytes` | 32768 | UTF-8 payload size including protocol and checkpoint metadata |
| `limits.publishEveryTicks` | 4 | Tick interval for publishing snapshots from scheduled work |

Each runtime accepts one declaration per matching `id`, `contract` and `profile`, up to 64 declarations total. The elected provider runs all active units and enforces its admission limits.

Registered addons can call the service by default. A provider can check the calling addon in `authorize(operation, unit, client)` for `create`, `close` and `request`. [Trust model](./trust-model.md)

## Next steps

- [Runtime declarations](../api/runtime.md#register) — install a capability with other library services
- [Public addon APIs](./public-api.md) — expose operations from a specific owning addon
- [Global loot modifiers](../loot/global-loot-modifiers.md) — compose drops from several packs
