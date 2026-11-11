---
slug: /toSignal
sidebar_position: 3
description: "Convert native callback-removal event sources to cleanup-return signals."
---

# toSignal

`toSignal` adapts a native event source to the framework's `Signal<T>` interface. It does not retain a value or replay events.

## Subscription contracts

| Operation | `Signal<T>` | `NativeSignal<T, Options>` |
| --- | --- | --- |
| Subscribe result | Cleanup function | Registered callback or `void` |
| Remove subscription | Call the cleanup | `unsubscribe(callback)` |
| Filter options | None | Source-specific options |

Minecraft event signals return a callback used for explicit removal. The structural `NativeSignal` type also accepts sources that return `void`. See the [official event-signal contract](https://learn.microsoft.com/minecraft/creator/scriptapi/minecraft/server/entitydieaftereventsignal).

```ts
interface NativeSignal<T, Options = never> {
  subscribe(callback: (event: T) => void, options?: Options):
    ((event: T) => void) | void;
  unsubscribe(callback: (event: T) => void): void;
}

toSignal<T, Options = never>(
  source: NativeSignal<T, Options>,
  options?: Options,
): Signal<T>
```

## Usage

```ts
import { world } from '@minecraft/server';
import { toSignal } from '@bedrock-core/observable';

const deaths = toSignal(world.afterEvents.entityDie);
const stop = deaths.subscribe(({ deadEntity }) => {
  console.warn(deadEntity.typeId);
});

stop();
```

Pass native filter options as the converter's second argument. Their type is inferred from the source. Conversion does not subscribe immediately; every subsequent `subscribe` registers its own callback with those options.

Each returned cleanup is idempotent and owns one registration. It passes the callback returned by the native source to `unsubscribe`; when the source returns `void`, it passes the registered input callback. Reusing a consumer callback across subscriptions does not join their lifetimes.

The adapter preserves the source's delivery timing and execution restrictions. It does not reschedule handlers or add listener error isolation.

## Addon APIs

Expose a converted `Signal<T>` from public addon APIs. Consumers use `subscribe(listener)` and call its returned cleanup. Builder requires the cleanup-return contract for public exports; direct native signals must be converted first.

Conversion changes only subscription ownership. For cross-addon APIs, native event payloads still need a supported public data/reference contract; project engine event objects into that contract before exporting them. See [public addon APIs](/docs/server/guides/public-api).

`NativeSignal` and `toSignal` are implemented in the native adapter module and exported from both `@bedrock-core/observable` and `@bedrock-core/observable/minecraft`. The main entry remains engine-free. [`last`](../api/last.md) accepts either signal type when a retained latest payload is needed. Observable value types keep their existing `get`/`set`/`subscribe` contract.
