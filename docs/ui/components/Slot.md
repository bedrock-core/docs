---
description: "A real container cell inside a container screen: the player moves items through it, and the screen sees what arrives."
---
# Slot

A real container cell inside a [container screen](../guides/container-screens.md): the player moves items through it, and the screen sees what arrives.

## Import

```tsx
import { Slot } from '@bedrock-core/ui';
```

## Usage

```tsx
<Slot
  role={'input'}
  onInsert={({ player, stack }) => player.sendMessage(`§7${stack.typeId} went in`)}
/>
```

A `Slot` is a fixed 18 × 18 flex child — the engine's item cell is fixed, so the slot is too. Lay slots out with a `Panel` (`flexDirection={'row'}`, `gap`) like any other element.

Handlers are props, like everywhere else in this library. They are matched to the cell by its position in the tree, which is stable because a compiled screen cannot change shape — nothing is named and nothing is registered.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | — | What addon logic calls this cell: `container.getItem('output')` reaches it instead of a counted index. Own slots only, and unique within a screen — see [Naming a cell](#naming-a-cell) |
| `role` | `'both' \| 'input' \| 'output'` | `'both'` | What an interactive slot lets the player do; see [Roles](#roles) |
| `interactive` | `boolean` | `true` | Whether the player can move items through the slot at all. `false` draws an inert cell — the item shows, but no take, place or drop reaches it, and `role` does not apply |
| `onInsert` | `(event: SlotEvent) => void` | — | Runs after a player inserts an item, with the inserted stack and the container event fields |
| `onRemove` | `(event: SlotEvent) => void` | — | Runs after a player removes an item, with the removed stack and the container event fields |
| `collection` | `string` | — | A JSON UI collection to read instead of the screen's own — `inventory_items`, `hotbar_items`, or any collection the engine exposes. Given one, the slot is **foreign**: it draws `collection[index]`, takes no slot of the screen's own container, and the runtime never polls it |
| `index` | `number` | — | The cell within `collection` to draw. Required, and only legal, alongside `collection`; an integer `>= 0` |

Inherits [control props](./control-props.md). Leave `width` and `height` alone — the cell is 18 × 18 whatever the layout asks for — and use margins and `alignSelf` to place it.

### Roles

- `both` — ordinary storage. Anything in, anything out.
- `input` — items go in and do not come back out. A furnace's fuel slot.
- `output` — items may be taken and nothing put in. A furnace's result.

The runtime enforces the role after the engine moves an item. Entity and block screens detect moves by polling. Virtual screens receive native item-change events. [Container screen handlers](../guides/container-screens.md#state-and-handlers)

An `output` slot with no result holds the runtime's marker item, so it is never empty — a shift-click can only auto-place into an empty or matching slot, so bulk-dumping into an output slot is blocked outright, with no flicker. Its compiled cell swaps to an empty fake while the marker sits there, so the marker is never rendered, hovered or takeable; a real result swaps the interactive cell back in.

A role is ignored on a foreign or locked slot. Q drops nothing from any container slot — dropping happens outside a container — so an input slot needs no special handling for the one take the undo could not reach.

### Naming a cell

Use `event.container` to access a screen's own cells by name or index. For entity and block screens, `screen.container(host)` exposes the cells to addon code outside the screen. [Reaching the cells](../guides/container-screens.md#reaching-the-cells)

```tsx
{/* The nine inputs are interchangeable, so none of them is named. */}
{Array.from({ length: 9 }, (_, index) => <Slot key={index} />)}

{/* The result is the one cell the recipe addresses. */}
<Slot name={'output'} role={'output'} />
```

```ts
for (let slot = 0; slot < container.size; slot += 1) {
  if (container.getSlot(slot).name === undefined) {
    // One of the nine inputs.
  }
}

if (container.getItem('output') === undefined) {
  container.setItem('output', new ItemStack('minecraft:crafting_table', 1));
}
```

Most cells want no name. An unnamed cell is found by walking the container's indices, which is what a grid of interchangeable inputs wants; a name is for the cell whose job is different from its neighbours'. Every name a screen declares is in `container.names`, mapped to its index.

Two things are build errors, with a message naming the fix:

- `name` on a **foreign** slot. A name reaches a cell of the container the screen owns, and a foreign slot draws someone else's collection.
- Two own slots sharing a name. A name reaches one cell, so it has to be unique within a screen — two screens may use the same name freely.

Buttons are not nameable: a press is delivered to its own handler, so there is nothing to look up.

### Own versus foreign

An **own** slot uses a cell from the screen's allocation and supports `input` and `output` roles. A **foreign** slot uses `collection` and `index` to display a cell from another collection. The engine manages its inventory moves. [Rendering other containers](../guides/container-screens.md#rendering-other-containers)

`interactive` applies to both. Because a container slot's take and place are one combined engine action, a slot can never be take-only or place-only at the client — only fully interactive (with `role` governing the runtime undo) or, with `interactive={false}`, fully inert.

For a whole collection at once — the player's inventory, a sub-range, another container — use [`SlotGrid`](./SlotGrid.md).

## Examples

### A furnace

```tsx
function Furnace() {
  const [held, setHeld] = useState('nothing');

  return (
    <Container entity={'core:furnace'} padding={8} gap={6}>
      <Text maxLength={24}>{`holding ${held}`}</Text>

      <Panel flexDirection={'row'} gap={4}>
        {/* Items go in and never come back out. */}
        <Slot role={'input'} onInsert={({ stack }) => setHeld(stack.typeId)} />

        {/* Items may be taken and nothing put in. */}
        <Slot role={'output'} onRemove={({ stack }) => setHeld(`took ${stack.typeId}`)} />

        {/* Ordinary storage. */}
        <Slot />
      </Panel>
    </Container>
  );
}
```

### A row of storage

```tsx
<Panel flexDirection={'row'} gap={0}>
  {Array.from({ length: 9 }, (_, index) => <Slot key={index} />)}
</Panel>
```

Every slot costs one index in the host's container; the build sizes it to fit them all.

### A peek at the player's hotbar

```tsx
{/* Display-only: draws the player's first hotbar item, and nothing more.
    Costs no container slot, because it reads a foreign collection. */}
<Slot collection={'hotbar_items'} index={0} interactive={false} />
```
