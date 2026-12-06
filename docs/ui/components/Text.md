---
description: "Display text content in your UI."
---
# Text

Display text content in your UI.

## Import

```tsx
import { Text } from '@bedrock-core/ui';
```

## Usage

```tsx
<Text>{'Hello, Minecraft!'}</Text>
```

`Text` is sized intrinsically from its content. Place it inside a `Panel` and use the panel's `gap`/`padding`/`flexDirection` to control layout.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | [`DisplayText`](/docs/i18n/api#displaytext) (`string \| RawMessage`) | — | The text to display. A single child only — arrays throw. Strings are auto-detected as keys or literals; `RawMessage` values are always localized. See [One text channel](#one-text-channel) |
| `font` | `'mojangles' \| 'minecraftTen'` | `'mojangles'` | Font selection |
| `scale` | `number` | `1.0` | Scale multiplier relative to the standard "normal" glyph size. Values below `1.0` produce smaller text; values above `1.0` produce larger text |
| `wordBreak` | `'normal' \| 'break-word'` | — | When set to `'break-word'`, text automatically wraps at word boundaries (with hyphens for mid-word breaks). Width comes from the container — no explicit `maxWidth` needed |
| `overflow` | `'ellipsis'` | — | When set, text that overflows its container is truncated with `...` |
| `maxLines` | `number` | — | Limit rendered text to N lines. The last line is always ellipsized when content overflows |
| `maxLength` | `number` | — | Truncates literal text to this many UTF-16 code units without splitting a surrogate pair. The compiler detects changing text independently of this limit. A detected container value uses one slot and carries at most 128 code units; static text needs no slot. Translation keys and client-resolved messages stay whole |
| `shadow` | `boolean` | `false` | Draw a drop shadow behind the glyphs. Purely visual — it does not affect layout or text metrics |
| `color` | `AnimationColor \| AnimationTrack<AnimationColor>` | — | Glyph color or an RGB animation track on a compiled screen |
| `textAlign` | `'left' \| 'center' \| 'right'` | `'left'` | Where the glyphs sit in the label's box. Only shows when the box is wider than the text: give the text a `width`, or let it grow. Compiled screens only |
| `offsetX` / `offsetY` | `number` | `0` | Fine-tune the pixel nudge of the rendered label inside its layout box. The box itself does not move |
| `hug` | `boolean` | `false` | Draw the label at the width of its glyphs rather than in the box the layout solved, and let the engine place what follows. Only inside a [`<Panel stack>`](./Panel.md#stack) |

Inherits [control props](./control-props.md).

## Examples

### Fade in a label

Pass an [`alpha` track](../guides/animations.md) to fade the label from transparent to opaque.

### Multi-line layout

```tsx
<Panel padding={10} gap={6}>
  <Text>{'§b§lTitle'}</Text>
  <Text>{'§2Subtitle text'}</Text>
  <Text>{'Body content goes here'}</Text>
</Panel>
```

### Dynamic text with state

```tsx
function Counter() {
  const [count, setCount] = useState(0);

  return (
    <Panel padding={10} gap={8}>
      <Text>{`Count: ${count}`}</Text>
      <Button onPress={() => setCount(count + 1)}>
        <Text>{'Increment'}</Text>
      </Button>
    </Panel>
  );
}
```

### Localized text

```tsx
import { Panel, Text, useTranslation } from '@bedrock-core/ui';
import { i18n } from './i18n';

function Greeting() {
  const { t, key, raw } = useTranslation(i18n);

  return (
    <Panel padding={10} gap={6}>
      {/* key(): the string is a real .lang key — the CLIENT resolves it. */}
      <Text>{key($ => $.ui.screen.title)}</Text>

      {/* A vanilla key works the same, without shipping it in your pack. */}
      <Text>{key($ => $.vanilla.item.apple.name)}</Text>

      {/* raw(): translate + with, resolved and filled CLIENT-side. */}
      <Text>{raw($ => $.ui.shop.bought, { item: 'Apple', price: 64 })}</Text>

      {/* t(): resolved to a plain string SERVER-side, in this player's language. */}
      <Text>{t($ => $.ui.shop.subtitle)}</Text>
    </Panel>
  );
}
```

:::tip Which verb?
`key()` and `raw()` keep resolution on the client, so each player reads the text in their own language. `t()` resolves server-side in the player's currently resolved locale — reach for it when you need to compose the string yourself (concatenating formatting codes, building a template). Full write-up in [The three verbs](/docs/i18n/api#the-three-verbs).
:::

### Wrapped & truncated text

```tsx
<Panel width={120} padding={6}>
  <Text wordBreak={'break-word'} maxLines={3} overflow={'ellipsis'}>
    {'This long string will wrap at word boundaries and ellipsize after three lines.'}
  </Text>
</Panel>
```

Wrapping works for localized children too — a localized child wraps against its control box, so the client wraps its own resolved string.

### Scaled heading

```tsx
<Text font={'minecraftTen'} scale={1.5}>{'§eBig Title'}</Text>
```

### Text with a shadow

```tsx
<Text shadow>{'§eBig Title'}</Text>
```

### Text composed per language

```tsx
function Title(): JSX.Element {
  const composed = useComposed((resolve, width) => {
    const long = resolve('drav0011_shop.title.long') ?? '';

    return width === undefined || measureText({ text: long }).width <= width
      ? long
      : resolve('drav0011_shop.title.short') ?? '';
  });

  return (
    <Panel width={'100%'} {...composed.box}>
      <Text {...composed.text} />
    </Panel>
  );
}
```

The build composes the title once for every language the pack ships, at the width the panel is laid out at, and the player reads their own. See [`useComposed`](../hooks/useComposed.md).

### Live text in a container screen

```tsx
function Furnace() {
  const [held, setHeld] = useState('nothing');

  return (
    <Container entity={'core:furnace'} padding={8} gap={6}>
      {/* Baked into the layout: any character, any formatting code. */}
      <Text>{'§f@bedrock-core'}</Text>

      {/* Live: one container slot; width reserves layout space. */}
      <Text width={140} maxLength={24}>{`holding ${held}`}</Text>

      <Slot role={'input'} onInsert={({ stack }) => setHeld(stack.typeId)} />
    </Container>
  );
}
```

## Notes

Dynamic container values use the host's translation context because one container state is shared by its viewers. Static translation keys and form messages retain client-side localization.



- Static text can size to its content. Give changing text a `width` or `minWidth` large enough for its longest expected value; `maxLength` limits characters, not layout width. The compiler reports probed values that outgrow the compiled box.
- Prefer `key()` / `raw()` over `t()` for player-facing copy: the client resolves them, so one screen serves every language at once.
- Use Minecraft formatting codes for styling: https://minecraft.wiki/w/Formatting_codes

## Limits

- One child only. `<Text>{a}{b}</Text>` throws — compose inside a `RawMessage`, or use sibling `<Text>` elements.
- Word wrapping is opt-in via `wordBreak={'break-word'}`; by default a `Text` renders on a single line.
- Server-side metrics for a key the world does not publish fall back to measuring the key string itself, so wrapping is approximate until the key is in your bundle. The client still paints its own resolution.

## One text channel

`Text` takes a **single** child of type [`DisplayText`](/docs/i18n/api#displaytext) — `string | RawMessage`. Literal text and localized text ride the same channel, and which one you get is detected rather than declared.

- A **`string`** is auto-detected. If the active translation resolver knows it as a key (a `key()` result, a registry display field, any published `.lang` key), it is localized — the client resolves it in its own language. If nothing resolves it, it paints literally, which is exactly how Bedrock treats an unmatched key anyway.
- A **`RawMessage`** (a `raw()` result) carries explicit localization data. On client-resolved channels, the client fills it in its own language, including `score` and `selector` parts. Dynamic container labels use the host's resolved text instead.

Literal text respects `maxLength`. Translation keys and client-resolved messages stay whole on form hosts. Dynamic container text is resolved through the host's translation context and bounded to 128 UTF-16 code units. Server-side resolution also feeds layout metrics and wrap routing.

:::note Localization needs an i18n instance
Localized children resolve through [`@bedrock-core/i18n`](/docs/i18n). Creating your addon's instance is the whole setup — it registers the default translation source, and `render()` injects it (bound to the viewing player) at every root, so `<Text>` measures localized children with no further wiring:

```tsx
import { createI18n } from '@bedrock-core/i18n';
import en_US from './en_US';
import es_ES from './es_ES';

export const i18n = createI18n({ en_US, es_ES });
```

Inside components, bind [the typed verbs](/docs/i18n/api#the-three-verbs) with [`useTranslation(i18n)`](../hooks/useTranslation.md); outside them, use `i18n.forPlayer(player)` / `i18n.forLocale(locale)`.

The [i18n stage](/docs/builder/guides/stages#translations) compiles this instance for the owning pack; a [CLI](/docs/cli) scaffold includes the entry.
:::
