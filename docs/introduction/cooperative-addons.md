---
sidebar_position: 4
description: "Build cooperative addons with Minecraft's guidelines and @bedrock-core's isolation and integration tools."
---

# Cooperative addons

Players can combine addons from many creators in the same world. A cooperative addon adds its own content while preserving vanilla gameplay, other addons and the player's existing world. Start with Microsoft's [Guidelines for Building Cooperative Add-Ons](https://learn.microsoft.com/en-us/minecraft/creator/documents/practices/guidelinesforbuildingcooperativeaddons?view=minecraft-bedrock-stable); this page explains how @bedrock-core can help put those ideas into practice.

@bedrock-core is a toolkit, not a cooperative-addon certification. Using it does not automatically prevent conflicts or make an addon safe, secure or compliant. Review the exported packs and test the actual combination of addons in Minecraft.

## Give each addon an identity

Choose a unique, stable namespace for each addon, including addons from the same creator. Use it consistently for your identifiers and follow Microsoft's folder and naming guidance for textures, functions, loot tables, translations and other assets. Keep released namespaces and pack UUIDs stable so existing worlds can continue to find their content.

Declare the namespace in the [authored manifest](/docs/builder/guides/addon-manifests). A behavior pack and its resource pack can share that identity; separate scripted addons need distinct namespaces. Builder resolves local pack references to native UUID and version dependencies and rejects duplicate scripted namespaces in a project. The [runtime registry](/docs/server/api/registry#onnamespacecollision) can also report another @bedrock-core instance using the same namespace. A runtime collision cannot be repaired automatically, and neither check can establish global uniqueness or detect every asset conflict.

For translations, [i18n](/docs/i18n/authoring) associates authored text with the owning namespace and Builder can generate client language files. Use unique names for other authored assets too; namespacing one kind of resource does not protect all the others.

## Integrate through owned APIs

Each scripted behavior pack runs in its own JavaScript realm. @bedrock-core's [public addon APIs](/docs/server/guides/public-api) let an addon expose selected functions, events and state while the provider retains its implementation and writable data. [Namespaced persistence](/docs/server/guides/persistence) helps separate storage owned by different addons.

Treat integration as an explicit contract. Validate inputs and check permissions in the provider before changing data or the world. Typed bindings help authors use an API correctly, but types and namespaces are not authorization or a security boundary. Design for absent or incompatible providers: [optional integrations](/docs/server/guides/optional-integrations) do not require the other pack to be installed, and consumers should wait for the data or API they need instead of assuming that a registered namespace is ready.

Microsoft's strict cooperative guidelines say addons should not depend on packs outside their own behavior/resource pair. Cross-addon dependencies and integrations can be useful in other projects, but their use should not be presented as satisfying that restriction.

## Protect shared worlds and resources

- Prefer additive content. Avoid replacing vanilla definitions, changing another addon's data, or relying on pack stack order to resolve conflicts.
- Make world changes deliberate and reversible where possible. Explain consequential placement to players, avoid overwriting existing builds, and consider how updates and removal affect saved content.
- Keep resource and script costs reasonable across devices and alongside other addons. Profile representative workloads, including multiplayer, instead of assuming a framework feature has no cost.
- Preserve existing content and stored data across updates; test upgrades on a copy of an existing world. Choose stable Minecraft APIs and check each supported game version.

Microsoft's guidelines also prohibit JSON UI and custom font overrides for strictly cooperative addons. @bedrock-core supports custom interfaces, but using an interface feature that overrides shared UI assets is outside that restriction; @bedrock-core cannot make an incompatible override cooperative. Check the generated resource pack and test against the other packs players will use.

## Check before release

1. Review the final behavior and resource packs against Microsoft's guidelines, including their manifests, generated files and asset names. Microsoft's [Minecraft Creator Tools](https://mctools.dev/) includes an Add-On Best Practices validation suite.
2. Test the addon alone and stacked with at least one other cooperative addon. Exercise both pack orders where applicable, and check gameplay, assets, translations and interfaces.
3. Test installation, an update from a previous release and removal on copies of existing worlds. Check optional integrations both present and absent, including provider availability changes.
4. Measure performance on representative devices and supported Minecraft versions. Automated builds and server tests are useful checks, but they do not replace testing in a Minecraft client.
