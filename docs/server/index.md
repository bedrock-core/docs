---
slug: /
sidebar_position: 1
sidebar_label: Overview
description: "Build addons with typed addon API imports, observable state and owned services."
---

# server

Build addons with typed addon API imports, observable state and owned services.

:::caution Beta
`@bedrock-core/server` is in beta: the API can change between releases. Pin matching versions across packages.
:::

## What is @bedrock-core/server?

Each behavior pack runs in its own script realm. Public addon APIs let code use normal imports while functions execute in the owning pack and observable values synchronize between packs.

```ts
import { getBalance, currency, balanceChanged } from '@studio/economy';

const balance = await getBalance(player.id);
const currentCurrency = currency.get();
const stop = balanceChanged.subscribe(updateBalance);
```

Builder reads the installed addon's manifest and public exports and generates client bindings. The owning behavior pack publishes its implementation through `core.register({ manifest, economy: registerModule(API) })`. The runtime owns discovery, availability, calls and subscription cleanup. See [public addon APIs](./guides/public-api.md).

## Install

<Install pkg="@bedrock-core/server" />

The umbrella package exposes the runtime. Install libraries such as `@bedrock-core/i18n`, `@bedrock-core/observable` and `@bedrock-core/db` directly when your code uses them. Register the authored manifest once:

```ts
import { core } from '@bedrock-core/server';
import manifest from '../manifest.json';

core.register({ manifest });
```

## What you get

- **[Public addon APIs](./guides/public-api.md)** — async functions, read-only observables and transient signals through package imports
- **[Runtime capabilities](./guides/capabilities.md)** — elect a provider to run a service shared by installed addons
- **[Loot tables](./loot/index.md)** — change mob drops, add mining rewards and roll custom tables across independently installed addons
- **[AddonRegistry](./api/registry.md)** — addon presence, dependencies and display metadata
- **[Persistence](./guides/persistence.md)** — library-owned documents with schemas and migrations
- **[Optional integrations](./guides/optional-integrations.md)** — configuration and imported observables with runtime-owned cleanup
- **[Translations](./api/translations.md)** — localized display metadata and cross-addon translation resolution
- **[Declarations and services](./api/runtime.md)** — install library services with runtime-owned cleanup

The runtime uses `@bedrock-core/sync` internally. That transport is independently installable for transport implementations and protocol tests.

## Next steps

- [Installation](./installation.md) — scaffold or register an addon
- [Public addon APIs](./guides/public-api.md) — publish and consume typed addon APIs
- [Sharing data between addons](./guides/channels.md) — choose functions, values and signals
- [Trust model](./guides/trust-model.md) — ownership and authorization
