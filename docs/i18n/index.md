---
slug: /
sidebar_position: 1
sidebar_label: Overview
description: "@bedrock-core/i18n is the localization layer for Minecraft Bedrock addons: typed keys, interpolation and plurals, resolved per player."
---

# i18n

`@bedrock-core/i18n` is the localization layer for Minecraft Bedrock addons: typed keys, typed interpolation and plurals, resolved on the **client** in each player's own language wherever possible, and on the **server** whenever your code needs the actual string.

:::caution Beta
`@bedrock-core/i18n` is in beta: the API can change between releases. Pin exact versions and read the changelog before upgrading.
:::

## What is @bedrock-core/i18n?

The runtime creates typed translation verbs directly from locale objects or a prepared bundle. The optional [`i18n` Builder stage](/docs/builder/guides/stages#translations) generates client `.lang` files, compiles locale data and supplies the owning namespace plus library/vanilla resource declarations.

The conventions are i18next's — `{{var}}` interpolation, `_one`/`_other` plural suffixes, the selector call shape — so existing knowledge transfers. The implementation uses its own locale data and interpolation helpers.

## Install

Add the standalone package to the addon or library that uses it:

<Install pkg="@bedrock-core/i18n" />

```tsx
import { createI18n } from '@bedrock-core/i18n';
```

## Setup

Create the shared instance in the owning pack's `i18n/index.ts`:

```ts
// packs/BP/i18n/index.ts
import { createI18n } from '@bedrock-core/i18n';
import en_US from './en_US';
import es_ES from './es_ES';

export const i18n = createI18n({ en_US, es_ES });
```

Key paths, interpolation variables and plural forms are inferred from the locale objects. Builder reads this entry, compiles client and server translations, and binds the owning manifest's namespace.

Outside Builder, provide the namespace explicitly:

```ts
import { createI18n } from '@bedrock-core/i18n';

const i18n = createI18n({
  en_US: { shop: { title: 'Shop' } },
  es_ES: { shop: { title: 'Tienda' } },
}, { namespace: 'studio_shop' });
const title = i18n.forLocale('en_US').t($ => $.shop.title);
```

Server-side lookup needs no compilation. Client-facing `key()` and `raw()` calls still require matching language entries in the resource pack; Builder generates those entries from the same locale objects.

`createI18n` also registers this instance as the addon's default translation source, which is what lets [`Text`](/docs/ui/components/Text) measure localized children with no further wiring.

## What you get

- **Client-first resolution.** `key()` and `raw()` defer to the client, so each player sees their own language at no per-player cost on the server; `t()` resolves now, server-side, for whichever locale you're bound to. See [The three verbs](./api.md#the-three-verbs).
- **Typed everything.** Key paths, required interpolation variables and plural forms all come from the bundle's inferred type — an unknown path or a missing argument is a compile error, not a blank string in game.
- **Plurals without `Intl`.** A built-in CLDR rule table picks `_one` / `_few` / `_other` per locale, since Bedrock's script engine has no `Intl.PluralRules`.
- **One `DisplayText` channel.** [`Text`](/docs/ui/components/Text) children, [`Header`](/docs/ore-styled/Header) and [`MenuRow`](/docs/ore-styled/MenuRow) labels, and registry display fields all accept the same `string | RawMessage` union, resolved lazily by whichever resolver is active.
- **Cross-addon sharing.** @bedrock-core publishes an available default bundle independently of optional readers. Install `registerTranslations()` to read compatible foreign bundles and create shared resolvers; publisher-only updates use `publishTranslations` — see [Cross-addon sharing](./api.md#cross-addon-sharing).

## Next steps

- [Authoring resources](./authoring.md) — locale files, namespacing, interpolation, plurals and pack display text
- [Libraries and overrides](./libraries.md) — folding a dependency's strings into your bundle, overriding library and vanilla strings
- [API reference](./api.md) — the three verbs, locale resolution, `createI18n` and every export
- [i18n builder stage](/docs/builder/guides/stages#translations) — generating `.lang` files and the runtime bundle from your resources
- [useTranslation](/docs/ui/hooks/useTranslation) — binding the typed verbs to the viewing player inside a component
- [TranslationContext](/docs/ui/api/TranslationContext) — overriding which resolver a subtree sees
