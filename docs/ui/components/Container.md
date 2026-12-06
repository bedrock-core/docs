---
sidebar_position: 1
description: "The root panel of a compiled entity, block or virtual container screen."
---
# Container

The root panel of a [container screen](../guides/container-screens.md), opened from an entity, a block or a player-owned virtual container.

## Import

```tsx
import { Container } from '@bedrock-core/ui';
```

## Usage

```tsx
export default function Furnace() {
  return (
    <Container entity={'core:furnace'} padding={8} gap={6}>
      <Text>{'§fFurnace'}</Text>
      <Slot role={'input'} />
      <PlayerInventory alignSelf={'center'} />
      <Hotbar alignSelf={'center'} />
    </Container>
  );
}
```

The UI compiler lays out the screen at build time and emits JSON UI. Use `createContainerScreen` for entity and block screens. Use `render()` or navigation to open a separate native container for each player. [Container screens](../guides/container-screens.md#open-a-screen)

:::caution Experimental: block containers
A block-hosted screen uses its block's `minecraft:block_entity` container, and block containers are an experimental game feature. Expect rough edges, and expect this to change when the game's feature does. Entity-hosted screens are not affected.
:::

A screen selects **exactly one** of `entity`, `block` or `virtual={true}`. That selection determines the native screen, container allocation and runtime owner.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `virtual` | `boolean` | `false` | Open a player-owned in-memory container through `render()` or navigation; requires the beta virtual-container API |
| `title` | `string` | `''` | Native virtual-container heading, fixed when created and limited to 256 UTF-8 bytes |
| `entity` | `string` | — | Type of the entity the screen opens from, e.g. `'core:furnace'`; the build sizes its inventory and stamps its layout key, and the entity must exist in the behavior pack |
| `block` | `string` | — | **Experimental.** Type of the block the screen opens from, e.g. `'core:workbench'`. The build gives that block a `minecraft:block_entity` container sized to the layout, turns its dynamic properties on and stamps the layout key as a block state; a player opens the screen by interacting with a placed one. The block must exist in the behavior pack, or the build fails |
| `onOpen` | `(event: ContainerEvent) => void` | `undefined` | Runs when an open is requested; `event.host` is the player for a virtual container or the entity/block for a world container |
| `onClose` | `(event: ContainerEvent) => void` | `undefined` | Runs on native closure while the player is valid; virtual author cells remain accessible during the callback and remaining items return to the player afterward |
| `children` | `JSX.Node` | — | The screen. Anything a form can hold except the [form-only components](../guides/container-screens.md#not-supported), plus [`Slot`](./Slot.md), [`PlayerInventory`](./PlayerInventory.md) and [`Hotbar`](./Hotbar.md) |

Inherits [control props](./control-props.md). It is the screen's root panel, so `background` draws the frame and `padding` / `gap` / `flexDirection` lay the children out — the same way they would on a `Panel`.

`event.container` exposes authored [`<Slot>`](./Slot.md) cells in document order, by index or declared `name`; routing items, buttons and live-value banks stay hidden. World-hosted cells are also reachable through `screen.container(host)`; see [Reaching the cells](../guides/container-screens.md#reaching-the-cells).

## Rules

The build enforces these, with a message naming the fix:

- **Exactly one, at the root.** Providers and fragments above it are looked through; anything else beside it is rejected, and a screen with no root at all is refused with the list of roots.
- **Exactly one host.** Select `entity`, `block` or `virtual={true}`.
- **No nesting.** One host opens one screen, and no root sits inside another — compose the inner part as a component instead.
- **The root fits the canvas.** The compiler lays the screen out on a 320 × 210 canvas. Put longer content in a [`Scroll`](./Scroll.md) child.
- **Blocks and virtual containers hold 54 slots.** The allocation includes routing, authored cells, buttons and live-value banks. An entity's inventory has no such cap.

## Examples

### A framed screen

```tsx
<Container entity={'core:vault'} background={'textures/ui/dialog_background_opaque'} padding={10} gap={8}>
  <Text>{'§lVault'}</Text>
  <Panel flexDirection={'row'} gap={2}>
    <Slot />
    <Slot />
    <Slot />
  </Panel>
  <Panel flexGrow={1} />
  <PlayerInventory alignSelf={'center'} />
  <Hotbar alignSelf={'center'} marginTop={4} />
</Container>
```

`PlayerInventory` and `Hotbar` are not free: a container screen owns the whole vanilla screen, so leave them out and the player's own grids are gone.

### The same screen on either host

Nothing above the root differs, so a screen written once serves both:

```tsx
// crafting.tsx — the screen, named by neither host
export function Crafting({ entity, block }: { entity?: string; block?: string }) {
  return (
    <Container entity={entity} block={block} padding={8} gap={6}>
      <Text>{'§fCrafting'}</Text>
      <Slot name={'output'} role={'output'} />
    </Container>
  );
}

// crafting_table.screen.tsx
export default () => <Crafting entity={'core:crafting_table'} />;

// crafting_block.screen.tsx
export default () => <Crafting block={'core:crafting_block'} />;
```

Each screen file is compiled separately and gets its own layout key, so the two hosts open their own copies of the same layout.
