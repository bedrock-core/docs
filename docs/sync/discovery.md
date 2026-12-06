---
sidebar_position: 2
description: "sync.discovery finds the other @bedrock-core nodes in the world and keeps a live list of them."
---

# Discovery

`sync.discovery` finds the other @bedrock-core nodes in the world and keeps a live list of them.

Script events are ephemeral: a pack that loads after another has already announced never hears that announce. Discovery solves that two ways — every node re-announces on a heartbeat, and a freshly started node broadcasts a `whois` that prompts existing peers to announce straight back. A TTL sweep drops peers that go quiet.

Who is present is a **value**, not a stream: `peers` is a [`ReadonlyObservable`](/docs/observable) list you read with `.get()`, watch with `.subscribe()`, or derive from with `computed()`. It republishes only when the world actually changes — a heartbeat repeating what a peer already said notifies nobody, so a listener can sit on the list without waking every five seconds per peer.

Event listeners use the standard signal delivery behavior: a failing listener is reported without interrupting other listeners. Current peer state remains available through the observables.

## Import

```ts
import type { PeerInfo, CollisionInfo, IncompatiblePeer, PeerListener, CollisionListener, IncompatibleListener, DiscoveryOptions } from '@bedrock-core/sync';
```

`negotiateProtocol` and `capsFor` are the standalone functions behind [protocol negotiation](#protocol-negotiation) below; `SELF_CAPS` is what this build broadcasts:

```ts
import { capsFor, negotiateProtocol, SELF_CAPS } from '@bedrock-core/sync';
```

## Usage

```ts
sync.discovery.peers.subscribe(peers => console.warn(`${peers.length} peers`));

sync.discovery.onPeerUp(peer => console.warn(`${peer.id} v${peer.version} joined`));
sync.discovery.onPeerDown(peer => console.warn(`${peer.id} left`));

const peers = sync.discovery.peers.get();
const economy = sync.discovery.getPeer('drav0011_economy');
```

Subscribe to `peers` to react to **who is here**; use `onPeerUp` / `onPeerDown` to react to a single arrival or departure.

The addon runtime interprets transport discoveries through [its registry](/docs/server/api/registry). Direct `SyncNode` users access `sync.discovery` for protocol records.

## `PeerInfo`

```ts
interface PeerInfo {
  instanceId: string;      // identity of this running instance
  id: string;
  version: string;
  schemaVersion: number;
  protocol: number;
  caps: readonly string[];
  meta?: Record<string, unknown>;
}
```

| Field | Meaning |
|---|---|
| `id` | The peer's node id — its transport address. |
| `instanceId` | Identity of the current running instance; changes on restart |
| `version` | Whatever it passed as `version`, or `'0.0.0'`. |
| `schemaVersion` | Whatever it passed as `schemaVersion`, or `0`. |
| `protocol` | The wire version this node and that peer [settled on](#protocol-negotiation). |
| `caps` | Optional behaviors the peer can read, narrowed to what `protocol` allows. |
| `meta` | The opaque blob it attached to its announce. `server-runtime` advertises `{ manifest, runtimeVersion, apis }`; `manifest` retains its native structure. |

Liveness is deliberately **not** a field here. A tick that moves on every heartbeat inside an observable value would make the list republish every five seconds per peer; ask for it by id with [`lastSeen`](#lastseen) instead.

## Protocol negotiation

Discovery is also where two nodes agree on what to speak. Every announce carries the range its sender supports, and hearing one settles the pair on the newest version both know, through the standalone function the bus calls for every peer:

```ts
function negotiateProtocol(theirMin: number | undefined, theirMax: number | undefined): number | undefined
```

`undefined` when the ranges do not overlap at all. Otherwise:

```ts
agreed = min(PROTOCOL_MAX, theirMax)          // valid while agreed >= max(PROTOCOL_MIN, theirMin)
```

Both sides apply the same rule to the advertised ranges and reach the same answer without an extra negotiation round trip. Discovery pushes the result to the bus for directed traffic.

An announce with no range at all comes from a node built before the field existed, which pins it to `PROTOCOL_MIN` exactly.

### Capabilities

`caps` carries optional behaviors a node can **read**, so a sender consults the receiver's set before using one. Versions move in lockstep for everyone; capabilities let a single behavior appear or degrade on its own, which is what keeps the next addition from needing a version bump.

```ts
Cap.Batch   // 'batch' — reads several envelopes packed into one message

SELF_CAPS: readonly Cap[]   // everything this build can read; broadcast in every announce
```

A capability is always narrowed by the negotiated version, through `capsFor`:

```ts
function capsFor(protocol: number, advertised: readonly string[] | undefined): readonly string[]
```

One advertised by a node that also speaks something newer is still out of reach at the version actually in use — `capsFor` is what applies that narrowing when a peer's announce carries no `caps` at all, on any protocol that implies `Cap.Batch` by version alone.

## API

### `peers`

```ts
sync.discovery.peers: ReadonlyObservable<readonly PeerInfo[]>
```

Known live peers, as an observable list. A restart changes `instanceId` and republishes the list even when version and metadata are unchanged. **Excludes self.** Each notification carries a fresh array; the `PeerInfo` objects inside it are never mutated.

### `lastSeen`

```ts
sync.discovery.lastSeen(id: string): number | undefined
```

The tick a node was last heard from, or `undefined` if it has never been heard. Covers unreachable nodes as well as peers.

### `getPeer`

```ts
sync.discovery.getPeer(id: string): PeerInfo | undefined
```

### `onPeerUp`

```ts
sync.discovery.onPeerUp(listener: PeerListener): Unsubscribe
```

Fires when a compatible id is first added to the peer map. Heartbeats refresh its liveness without re-firing. Changed version, metadata or running instance republishes `peers`; a compatible replacement already present under the same id does not emit another `onPeerUp`. Subscribe to `peers` when tracking running instances.

### `onPeerDown`

```ts
sync.discovery.onPeerDown(listener: PeerListener): Unsubscribe
```

Fires when a compatible peer expires, or when its id announces an incompatible replacement. TTL sweeps republish `peers` once for the whole sweep before notifying listeners. Incompatible replacements retire the compatible entry and its negotiated bus protocol immediately.

There is no graceful leaving message. A silent peer disappears after the TTL sweep; a compatible running-instance replacement is instead reflected by a changed `instanceId` in `peers`. SyncNode uses that observable change to invalidate State, pending RPC calls and watched publications.

### `onCollision`

```ts
sync.discovery.onCollision(listener: CollisionListener): Unsubscribe

interface CollisionInfo {
  id: string;
  instanceId: string;
}
```

Fires when **another instance is announcing this node's id** — a namespace collision. Such an announce is surfaced here rather than being stored as a peer.

At the runtime layer this is [`core.registry.onNamespaceCollision`](/docs/server/api/registry#onnamespacecollision).

### `incompatiblePeers`

```ts
sync.discovery.incompatiblePeers: ReadonlyObservable<readonly IncompatiblePeer[]>

interface IncompatiblePeer {
  id: string;
  meta?: Record<string, unknown>;
  pmin: number;
  pmax: number;
}
```

Nodes heard on the bus whose protocol range does not overlap this build's. They are present in the world and cannot be addressed, so they are listed here rather than stored as peers — an addon that cannot be talked to should be named, not missing.

### `onIncompatible`

```ts
sync.discovery.onIncompatible(listener: IncompatibleListener): Unsubscribe
```

Fires the **first** time such a node is heard. At the runtime layer this is [`core.registry.onIncompatible`](/docs/server/api/registry), which also logs a warning naming both ranges.

### `announce`

```ts
sync.discovery.announce(): void
```

Broadcast this node's presence immediately. `start()` does this for you and the heartbeat repeats it; call it by hand only if you changed something peers need to see sooner than the next beat.

Broadcast announcements use `PROTOCOL_MIN`; directed replies to whois use the peer's negotiated version or the oldest supported version for an unknown peer. Keep discovery metadata JSON-compatible, including when application payloads use protocol 3.

### `updateMeta`

```ts
sync.discovery.updateMeta(meta: Record<string, unknown>): void
```

Replace the local advertised metadata. When discovery is running it announces the replacement immediately; otherwise the next start announces it. Receivers republish `peers` when the metadata changes.

### `whois`

```ts
sync.discovery.whois(): void
```

Ask every peer to announce itself. Sent once at `start()`. Peers reply **directly to the asker** rather than broadcasting, so a late loader joining a busy world does not spam everyone.

## Timing

| Constant | Value | Meaning |
|---|---|---|
| `ANNOUNCE_INTERVAL_TICKS` | `100` | Heartbeat period — every node re-announces every 5 s. |
| `PEER_TTL_TICKS` | `320` | A peer unheard from for 16 s is considered gone. |
| Sweep interval | `40` ticks | How often the TTL check runs. |

So a peer that disappears is detected somewhere between 16 and 18 seconds later, and a peer that appears is normally visible within a tick or two of its `whois` reply — but **never assume a peer exists on tick 0**. Subscribe to `discovery.peers`, [`registry.addons`](/docs/server/api/registry) or [imported peer observables](/docs/server/guides/optional-integrations) to follow availability changes.

`DiscoveryOptions` lets a test override `announceIntervalTicks` and `peerTtlTicks`.

## Lifecycle

Stopping Discovery releases its bus handlers and timers. Its current peer list and application-owned subscriptions remain available; the TTL sweep resumes when it starts again. Retain the unsubscribe functions for listeners whose owner is stopping. Peer retirement and instance changes are reported through the contracts above.
