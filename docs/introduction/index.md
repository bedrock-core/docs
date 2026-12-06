---
slug: /
sidebar_position: 1
sidebar_label: What is @bedrock-core?
description: "Build Minecraft Bedrock packs with TypeScript and connect addons through shared runtime libraries."
---
# What is @bedrock-core?

@bedrock-core is a set of tools and libraries for creating Minecraft Bedrock content with JavaScript and TypeScript.

Use the build tools for a resource pack, a behavior pack, or a project containing many packs. Add the runtime libraries when your content needs cross-addon communication, persistent data or custom interfaces. Choose the build and runtime features your project needs.

## Build time and runtime

Runtime libraries ship in your behavior pack's JavaScript. Bundle their package dependencies and keep native `@minecraft/*` imports external. In this table, "no special generation" still allows normal JavaScript bundling and TypeScript transpilation. Package names omit the `@bedrock-core/` prefix.

| Package or feature | What runs in Minecraft | Build requirement and Builder's role |
| --- | --- | --- |
| [`observable`](/docs/observable), [`flexbox`](/docs/flexbox) | Reactive values and layout calculations; these utilities also work outside the game | **No special generation**; Builder is optional |
| [`db`](/docs/db) | Document storage; `db/minecraft` supplies native target and lifecycle integration | **No special generation**; Builder is optional |
| [`sync`](/docs/sync) | Script-event transport, discovery, RPC, events, state and watched snapshots | **No special generation**; Builder is optional |
| [`server`, `server-runtime`](/docs/server) | Addon registration, services, registries and API lifecycle | **Builder is optional** for registration and services; provide resolved manifest metadata yourself, or let Builder resolve defaults, inheritance and dependencies |
| [`i18n`](/docs/i18n) | Typed translation lookup, interpolation, plurals and client translation keys | **Builder is optional** for runtime lookup; authored locale objects need an explicit namespace outside Builder. Client translation keys need matching `.lang` files, which Builder generates along with library and vanilla declarations |
| [Publishing an addon API](/docs/server/guides/public-api#export-the-providers-api) | The provider's implementation, writable state and published methods | **Builder generation required** for your authored public API contract and portable API package; register the generated implementation with @bedrock-core |
| [Consuming a published addon API](/docs/server/guides/public-api#import-with-another-bundler) | Ready client bindings that call the owning addon | **Builder is optional**; bundle the published package and its dependencies. Another bundler must retain the provider's native pack requirement and required Minecraft module entries |
| [`ui`](/docs/ui), [`ui-runtime`](/docs/ui), [`navigation`](/docs/navigation), [`ore-styled`](/docs/ore-styled) | Components, hooks, state, input handling and navigation for compiled screens | **Screen compilation required**; Builder links assets and runtime registration. A custom pipeline can use the [compiler API](/docs/ui/compiler/api) and must supply those assets and registrations |
| [`config/server`](/docs/config/settings) | Setting definitions, scopes, storage and typed accessors, without editor screens | **No UI generation required**; install its declaration on a registered Runtime. Builder is optional |
| [Config editors](/docs/config) and the [Catalog browser](/docs/catalog) | App navigation, commands and screen presentation | **App screen compilation required**; Builder reads the declarations and generates their addon-specific screens |
| [Guide content](/docs/guides) | Navigation and presentation of compiled guide pages | **MDX and screen compilation required** for authored pages; Builder's guides and UI stages prepare them. Runtime callers can open already-published guide entries |
| [`builder`](/docs/builder), its stages, [`ui-compiler`](/docs/ui/compiler), [`cli`](/docs/cli), [`bds-runner`](/docs/bds-runner) | These tools run outside addon scripts | Build and export packs, compile assets, scaffold projects or run dedicated-server tests |

An API-only consumer needs no `core.register()` call. Importing a published client starts its transport when needed; the implementation stays in the provider's behavior pack. See [public addon APIs](/docs/server/guides/public-api).

## Build your packs

[Builder](/docs/builder) turns authored files into Minecraft packs. It bundles scripts, generates JSON from TypeScript, compiles translations and guides, and exports the completed packs. Watch mode rebuilds after changes and reuses results whose inputs are unchanged.

The [CLI](/docs/cli) creates a project with the build commands and example files already connected. Choose a resource-only project, a scripting project or the full framework starter.

## Connect addons

Minecraft runs each scripted behavior pack in its own JavaScript realm. Packs cannot share variables or import each other's runtime code.

[Server](/docs/server) supplies discovery, messages and shared state across those realms. [Observable](/docs/observable) provides reactive values; [db](/docs/db) stores persistent documents. These libraries also work without the UI packages.

## Add interfaces and content

[UI](/docs/ui) builds screens from JSX. [Navigation](/docs/navigation) connects pages; [ore-styled](/docs/ore-styled) provides Minecraft-styled components. [Config](/docs/config), [guides](/docs/guides) and [catalog](/docs/catalog) add ready-made application flows.

## Test the result

[BDS runner](/docs/bds-runner) runs GameTests on a headless Bedrock Dedicated Server and can optimize built packs for distribution.

## Next steps

- [Projects, packs and addons](./projects.md) — understand how the pieces fit together
- [Cooperative addons](./cooperative-addons.md) — build for shared worlds and integrations
- [Create a project](/docs/cli) — choose a starter and run its first build
- [Build a pack](/docs/builder/guides/quick-start) — add Builder to an existing folder
