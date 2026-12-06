---
description: "A texture from a resource pack, baked into the screen or carried at runtime."
---
# Image

A texture from a resource pack.

## Import

```tsx
import { Image } from '@bedrock-core/ui';
```

## Usage

```tsx
<Image width={64} height={64} texture={'textures/ui/my_icon'} />
```

Unlike `Text` and `Button`, `Image` is **not** intrinsically sized — give it `width` and `height`, or flex props, or it has no footprint.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `texture` | `string` | `'textures/ui/unstyled'` | Path to the texture in the resource pack, without the file extension |
| `live` | `boolean` | `false` | Carry the texture path at runtime rather than baking it |
| `color` | `AnimationColor \| AnimationTrack<AnimationColor>` | — | Tint in RGB channels from 0 to 1 |
| `uv` | `AnimationVector \| AnimationTrack<AnimationVector>` | — | Origin of the texture window in source pixels |
| `uvSize` | `AnimationVector` | — | Size of the texture window in source pixels |
| `frame` | `AnimationTrack<AnimationFrame> \| AsepriteAnimation` | — | Plays a sprite sheet |
| `clipRatio` | `number \| AnimationTrack<number>` | — | Fraction of the image clipped, from 0 to 1 |
| `clipDirection` | `'left' \| 'right' \| 'up' \| 'down'` | `'left'` | Direction of image clipping |

Inherits [control props](./control-props.md). The default is the blank-canvas placeholder, so an `Image` with no `texture` draws a plain box.

## live

A compiled image is **baked**: the path is written into the pack, and a later render showing another texture is silently wrong. `live` is how an image whose texture changes says so.

```tsx
<Image live width={16} height={16} texture={iconFor(state)} />
```

It costs one entry on a form. Leave it off when the texture path stays the same.

## Fading an image

Pass a track to [`alpha`](../guides/animations.md) to fade a static image or a playing sprite sheet.

## Animated images

Arrange equal-sized frames from left to right in a single row and pass a flipbook track to `frame`. `frameSize` measures one frame in texture pixels. The image's `width` and `height` set its display size.

```tsx
import { Animation, Image } from '@bedrock-core/ui';

const spin = Animation.clip({ frame: Animation.flipbook({
  frameSize: [32, 32],
  frameCount: 4,
  fps: 8,
}) }, { loop: true });

<Image frame={spin.frame} width={48} height={48} texture={'textures/ui/spinner'} />
```

This example uses a 128 × 32 texture. The clip plays four frames in half a second and repeats while the image is mounted. With `live`, give every replacement texture the same frame layout.

### Aseprite exports

Export the sprite sheet and its JSON data in **Array** format. Put the `.png` and `.json` files together in the resource pack with the same base name. Set `frameSize` to the width and height of one frame.

```tsx
<Image
  frame={Animation.aseprite({ frameSize: [32, 32] })}
  width={48}
  height={48}
  texture={'textures/ui/spinner'}
/>
```

The client uses the exported frame durations for looping playback. Set `loop: false` to play once and hold the last frame. The compiler reads the fixed image's Array-format JSON from the resource pack and uses each frame's coordinates and duration. For play-once, export uniform frames without trimming or rotation. Use `Animation.flipbook()` when you need frame playback inside a timed clip or slider scrub.

## Clip an image

Use `clipRatio` to hide part of a texture inside its layout box. Animate it to create a wipe or a progress fill.

```tsx
<Image
  width={64}
  height={8}
  texture={'textures/ui/progress'}
  clipRatio={Animation.timing({ from: 1, to: 0, duration: 0.5 })}
/>
```

## Texture paths

A path is relative to the resource pack root, omits the file extension, and uses forward slashes.

```txt
packs/RP/
└── textures/
    └── ui/
        ├── icons/
        │   ├── health.png
        │   └── mana.png
        └── backgrounds/
            └── panel_bg.png
```

```tsx
<Image width={16} height={16} texture={'textures/ui/icons/health'} />
<Image width={200} height={120} texture={'textures/ui/backgrounds/panel_bg'} />
```

Paths are any length: the texture rides the payload's variable-length tail, so it is never padded, truncated or capped.

## Examples

### A row of icons

```tsx
function Icons(): JSX.Element {
  const items = ['diamond', 'gold_ingot', 'iron_ingot', 'emerald'];

  return (
    <Panel flexDirection={'row'} padding={10} gap={6}>
      {items.map(item => (
        <Image key={item} width={32} height={32} texture={`textures/items/${item}`} />
      ))}
    </Panel>
  );
}
```

### An icon that presses

```tsx
<Button onPress={() => console.warn('pressed')}>
  <Image width={32} height={32} texture={'textures/ui/icon'} />
</Button>
```

## Notes

Prefer nine-sliced textures for backgrounds that scale, keep file sizes small, and match texture dimensions to the UI footprint for crisp rendering.
