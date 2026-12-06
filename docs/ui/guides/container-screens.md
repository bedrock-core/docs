---
sidebar_position: 4
description: "Build entity, block, and player-owned virtual screens with native inventory slots."
---

# Container screens

A **container screen** uses native inventory slots and a JSX layout. The [UI compiler](/docs/builder/guides/stages#ui-compilation) writes the layout as JSON UI at build time. Items and live values can change while the screen is open.

## Choose a host

Select one host on the [`<Container>`](../components/Container.md) root.

| Host | Root prop | How it opens | Where state lives | Slot allocation |
| --- | --- | --- | --- | --- |
| Custom entity | `entity={'core:furnace'}` | Player interacts with the entity | The entity's dynamic properties | Sized by the compiler |
| Custom block | `block={'core:workbench'}` | Player interacts with the placed block | The block entity's dynamic properties | Up to 54 |
| Virtual container | `virtual={true}` | `render(Screen, player)` or navigation | One in-memory session for the player | 1–54 |

:::caution Experimental hosts
Block screens use the experimental `minecraft:block_entity` container. Virtual screens require the world's **Beta APIs** experiment and a beta `@minecraft/server` dependency that exposes the [virtual-container API](https://learn.microsoft.com/minecraft/creator/scriptapi/minecraft/server/virtualcontainer?view=minecraft-bedrock-experimental).
:::

The compiler sizes `minecraft:inventory` on an entity or `minecraft:block_entity.container` on a block, and stamps its layout key. The named host definition must be in a configured behavior pack. For a virtual screen, the layout and allocation are recorded in its compiled registration.

## Write a screen

```tsx title="packs/BP/ui/furnace.screen.tsx"
/** @jsxImportSource @bedrock-core/ui */
import { Button, Card } from '@bedrock-core/ore-styled';
import { Background, Container, Hotbar, Panel, PlayerInventory, Slot, Text, useState } from '@bedrock-core/ui';
import { Progress } from './Progress';

export default function Furnace() {
  const [charge, setCharge] = useState(0);
  const [held, setHeld] = useState('nothing');

  return (
    <Container entity={'core:furnace'} padding={8} gap={6}>
      <Background texture={'textures/ui/dialog_background_opaque'} />

      <Card>
        <Text>{'§f@bedrock-core'}</Text>
        <Progress value={charge} />
        <Text maxLength={24}>{`holding ${held}`}</Text>

        <Panel flexDirection={'row'} gap={4}>
          <Button enabled={charge < 1} onPress={() => setCharge(value => Math.min(1, value + 0.25))}>{'+'}</Button>
          <Button enabled={charge > 0} onPress={() => setCharge(value => Math.max(0, value - 0.25))}>{'-'}</Button>
          <Slot role={'input'} onInsert={({ stack }) => setHeld(stack.typeId)} />
          <Slot role={'output'} onRemove={({ stack }) => setHeld(`took ${stack.typeId}`)} />
        </Panel>
      </Card>

      <Panel flexGrow={1} />
      <PlayerInventory alignSelf={'center'} />
      <Hotbar alignSelf={'center'} marginTop={4} />
    </Container>
  );
}
```

Use a `.screen.tsx` file, default-export the screen component, and select its host on the [`<Container>`](../components/Container.md) root.

A shared component can provide the layout for multiple hosts. Select the host in each `.screen.tsx` file.

```tsx title="packs/BP/ui/crafting_block.screen.tsx"
import { Crafting } from './crafting';

export default function CraftingBlock() {
  return <Crafting block={'core:crafting_block'} />;
}
```

Each compiled screen gets its own layout key.

The compiler determines the layout and the runtime supplies live values. Keep the same element types and order across renders. Change a button's `enabled` value or update live text to reflect state.

:::caution A screen must not touch the world at import time
The build evaluates the layout with a stub for `@minecraft/server`. Put world subscriptions and dynamic property reads in the behavior-pack module that serves or opens the screen. See [Import time](../compiler/screens.md#import-time).
:::

## Open a screen

### Entity and block screens

```ts title="packs/BP/scripts/container/furnace.ts"
import { createContainerScreen } from '@bedrock-core/ui/container';
import Furnace from '../../ui/furnace.screen';

const screen = createContainerScreen(Furnace);
```

`createContainerScreen` serves every instance of the named type. Place the block or spawn the entity to let players interact with it and open its screen.

```ts
function createContainerScreen<N extends string = string>(
  Screen: FunctionComponent,
  options?: { pollInterval?: number; debug?: boolean },
): {
  host: { kind: 'entity' | 'block'; type: string };
  container(host: Entity | Block): NamedContainer<N>;
  detach(): void;
}
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `pollInterval` | `number` | `1` | How often, in ticks, the drawn slots are swept. A container reports no events, so the runtime polls the slots a player can reach and reacts to what moved. |
| `debug` | `boolean` | `false` | Log every action with where each item ended up — the only way to see a container bug from inside the game. |

| Member | Description |
| --- | --- |
| `host` | What the screen's `<Container>` names: `kind` is `'entity'` or `'block'`, `type` the identifier — for spawning entities or finding blocks. |
| `container(host)` | The screen's own cells on one entity or block — see [Reaching the cells](#reaching-the-cells). |
| `detach()` | Stop serving the screen. |

### Virtual containers

Use Minecraft Preview 26.70.24 or later with the **Beta APIs** experiment enabled in the world. The behavior pack manifest must request the beta `@minecraft/server` version supported by that Preview.

```tsx title="packs/BP/ui/inventory.screen.tsx"
import { Container, Hotbar, PlayerInventory, Slot, Text } from '@bedrock-core/ui';

export default function Inventory() {
  return (
    <Container virtual={true} title={'Inventory'} padding={8} gap={4}>
      <Text>{'Items'}</Text>
      <Slot name={'input'} />
      <PlayerInventory />
      <Hotbar />
    </Container>
  );
}
```

Load both packs and the generated registration from the same build. Open the screen with [`render()`](../api/render.md) in your behavior script.

```ts title="packs/BP/scripts/open_inventory.ts"
import type { Player } from '@minecraft/server';
import { render } from '@bedrock-core/ui';
import Inventory from '../ui/inventory.screen';

export function openInventory(player: Player) {
  return render(Inventory, player);
}
```

[Navigation](/docs/navigation/guides/getting-started) can open the compiled `<addon>:<screen>` key alongside action and modal forms. A transition waits for native closure and pending inventory requests. Back opens the previous route using its compiled key.

Each open creates a fresh container for one player. The native `title` is set when the container is created and accepts up to 256 UTF-8 bytes.

## Reaching the cells

Use `event.container` inside a handler on any container screen. For an entity or block screen, addon code can also call `screen.container(host)` to reach its cells outside the callback.

The view exposes authored `<Slot>` cells in document order. `size` counts those cells, and a cell's declared [`name`](../components/Slot.md) can be used in place of its index. The view hides the routing key, button items and live values. An output cell without a result reads as empty.

It is the engine's own [`Container`](https://learn.microsoft.com/minecraft/creator/scriptapi/minecraft/server/container), member for member, with two additions: every slot parameter takes an index **or a name**, and `getSlot()` hands back the engine's [`ContainerSlot`](https://learn.microsoft.com/minecraft/creator/scriptapi/minecraft/server/containerslot) plus a `name`. There is nothing new to learn — `getItem`, `setItem`, `addItem`, `find`, `moveItem` and the rest mean what they mean everywhere else. (`weight` and `containerRules` are left off: a view over part of a container has no honest answer for either.)

```ts
import { ItemStack, system, world } from '@minecraft/server';

const screen = createContainerScreen<'output'>(Furnace);

// A machine ticking over its own entities. No session and no viewer: the cells
// are built from the layout the screen was constructed with, so a furnace
// smelts whether or not anyone is looking at it.
system.runInterval(() => {
  for (const host of world.getDimension('overworld').getEntities({ type: screen.host.type })) {
    const cells = screen.container(host);
    const coal = cells.find(new ItemStack('minecraft:coal', 1));

    if (coal !== undefined && cells.getItem('output') === undefined) {
      const fuel = cells.getSlot(coal);

      if (fuel.amount > 1) {
        fuel.amount -= 1;
      } else {
        fuel.setItem();
      }

      cells.setItem('output', new ItemStack('minecraft:iron_ingot', 1));
    }
  }
}, 20);
```

The type argument only names the slots: `createContainerScreen<'output'>` makes `getItem('output')` typed and a misspelling a compile error, and `names` maps each one to its index. Leave it off and a name is an ordinary string.

Four behaviors are the container screen's own:

- Anything the runtime placed reads as an **empty slot** through every reader — `getItem`, `hasItem`, `typeId`, `amount`, `getTags`, the lore, the dynamic properties. A marker is never the author's item.
- Emptying an `output` cell restores its marker in the same call, so the cell is never empty and nothing can be shift-clicked over a result.
- `addItem()` fills the cells in view order but **skips `output` cells**: an output cell is the result the screen published for the player to take, not storage, so a bulk add must not write one.
- `clearAll()` empties the screen's own cells and nothing else — the routing key, the buttons and the bank are not reachable through the view at all.

A host with no container — an entity that has died, a block that was broken or whose chunk is not loaded — reads as a container of size 0 whose writes do nothing; `isValid` is where that shows. Nothing throws, and nothing is remembered: a block whose chunk comes back serves its screen again.

## The components

The same set as a form, with four additions and a few container-specific behaviors:

| Component | In a container screen |
| --- | --- |
| [`Container`](../components/Container.md) | The root selects the host and lays out the screen. `padding`, `gap` and `background` apply. |
| [`Slot`](../components/Slot.md) | A container cell of the screen's own container. `role` is `both` (storage), `input` (in only) or `output` (out only), enforced server-side; `interactive={false}` locks it inert. `name` is what addon logic calls the cell — see [Reaching the cells](#reaching-the-cells). `onInsert(event)` and `onRemove(event)` fire after a move, with `event.stack`, `event.player`, `event.host` and `event.container`. Given a `collection`, it instead reads a foreign cell — see [Rendering other containers](#rendering-other-containers). |
| [`SlotGrid`](../components/SlotGrid.md) | A grid of cells over a foreign collection — any collection the engine exposes. Not part of the screen's own container. |
| [`PlayerInventory`](../components/PlayerInventory.md), [`Hotbar`](../components/Hotbar.md) | The player's own grids — thin `SlotGrid` wrappers over `inventory_items` / `hotbar_items`. Placed by the layout engine. Not free: a screen owns the whole vanilla screen, so leave them out and they are gone. |
| [`Text`](../components/Text.md) | Static text is baked; detected state-driven values use one slot each. See [Dynamic text](#dynamic-text). |
| [`Image`](../components/Image.md) | A texture, baked into the layout. |
| [`Scroll`](../components/Scroll.md) | A region laid out at its own height that the client scrolls. Not inside another scroll. |
| [`Button`](../components/Button.md) | Uses a hidden item to route presses to script. `enabled={false}` draws `backgroundLocked` and ignores presses. Children are baked into the face, so use static text and images. |
| [`Background`](../components/Background.md) | A full-screen texture behind everything, as in a form. |
| `Panel`, `Fragment`, contexts | Exactly as in a form. |

[ore-styled](/docs/ore-styled) components compose the same way: the `Button` above is ore-styled's, with `enabled` driving its disabled look.

### Dynamic text

The compiler probes component state and assigns transport only to text whose value changes. No live-text property is required:

```tsx
<Text>{'@bedrock-core'}</Text>
<Text>{`holding ${held}`}</Text>
<Text maxLength={24}>{`holding ${held}`}</Text>
```

The constant label is baked into the layout. The state-driven label uses one occupied item slot and one label, carrying up to 128 UTF-16 code units through the item's custom name while the container stays open. `maxLength` only shortens literal text; it does not select transport or reserve extra width. Static text is not subject to the container transport limit.

Detection covers state changes exercised by the build probes. A value changed only by a code path the probes do not reach remains baked. Keep data-driven text outside a button's shared face; a `MenuRow` already separates its caption from its input surface.

### Rendering other containers

A `Slot` and a `SlotGrid` can read a collection the screen does **not** own — the player's own inventory, another container's items, any JSON UI collection — by naming it:

```tsx
<Slot collection={'hotbar_items'} index={0} />                                  {/* one foreign cell */}
<SlotGrid collection={'inventory_items'} columns={9} rows={3} interactive={false} />  {/* a whole collection */}
```

The difference between an **own** slot and a **foreign** one is where the value lives and who drives it:

- An **own** `Slot` uses a cell in the screen's allocation. Entity and block screens poll their cells. Virtual screens receive native item-change events. The runtime enforces `input` and `output` roles by undoing moves in the forbidden direction.
- A **foreign** `Slot collection` / `SlotGrid` reads another collection at an author-given index. It costs no index in the screen's own container and the runtime never touches it: the engine's own take and place drive it directly. `role` has no meaning here (nothing polls it) and is refused.

What *is* baked into the JSON UI is inertness. A container slot's take and place are a single combined engine action, so there is no take-only or place-only cell to express a one-directional `role` on the client — the runtime undoes the wrong direction a tick later. (Two things are baked: **no slot drops** — Q is not a route on any `Slot` cell, since a dropped item lands out of the runtime's reach (a `Button` is the exception: dropping its hidden item is its press); and an output slot with no result holds the runtime's marker item while its compiled cell swaps to an empty fake — the slot is never empty, so shift-click auto-placement is blocked, and the marker is never rendered, hovered or takeable, because no real cell exists while it sits there.) A cell can also be made fully inert with `interactive={false}` — it withholds focus, so it can neither be taken from, placed into, nor dropped. A drawn-but-untouchable mirror of the player's inventory is exactly that.

## State and handlers

**Entity and block screens.** Hook state persists in the host's dynamic properties across opens and world restarts. Keep that state JSON-serializable. Breaking a block removes its block entity and its state.

**Virtual screens.** Each opening starts a new player session. `onClose` can read or consume the authored cells while the player is valid. The runtime returns remaining items to the player's inventory and drops overflow at the player. After a disconnect, pending returns stay in memory until the player next spawns in the same script session. Store durable inventory data separately because virtual sessions and pending returns are in-memory.

Use `event.player` to read the acting player in `onOpen`, `onClose`, slot handlers and button handlers. `event.host` is the entity, block, or virtual screen's player. Each of these events carries the authored cells on `event.container`. Virtual close events may include a native `reason`.

```tsx
<Slot name={'output'} role={'output'} />

<Button onPress={({ container }) => {
  if (container === undefined) return;
  const planks = container.find(new ItemStack('minecraft:oak_planks', 1));

  if (planks !== undefined && container.getItem('output') === undefined) {
    container.getSlot(planks).amount -= 1;
    container.setItem('output', new ItemStack('minecraft:crafting_table', 1));
  }
}}>{'craft'}</Button>
```

Names on events are strings. Use the type argument of `createContainerScreen` for typed names in script code. Slot callbacks describe player actions, so a write through the view does not trigger them.

`<Button onPress={useExit()}>` builds a client close button that consumes zero slots. Style it with `textures/ui/close_button_default`, `textures/ui/close_button_hover` and `textures/ui/close_button_pressed` to match the vanilla close button. Script can close a virtual screen with [`endRender(player)`](../api/render.md#end-a-render-session). [`useEffect`](../hooks/useEffect.md) runs while the screen is viewed.

## The canvas

The same 320 × 210 canvas a form is laid out on, and the same flexbox — and the canvas is fixed: the build measures the laid-out root and fails with the size it found when it is past the canvas. What does not fit goes in a `Scroll`, which is laid out at its own height and scrolls on the client. `Slot`, `PlayerInventory` and `Hotbar` have fixed sizes (18 × 18, 162 × 54, 162 × 18); everything else is yours to arrange.

## Costs

Every slot index on the host's container has to be paid for, and the build sizes that container to the total:

| Element | Container slots |
| --- | --- |
| `Slot` (own) | 1 |
| `Button` | 1 |
| Detected dynamic `Text` | 1 |
| Static `Text` | 0 |
| `Slot collection`, `SlotGrid`, `PlayerInventory`, `Hotbar` | 0 — reads a foreign collection |

Count one more slot for the routing item. Three authored slots, two regular buttons and one dynamic label use seven slots.

## Not supported

- [`<Form>`](../components/Form.md) and every `Form.*` field: a container has no native form. The build rejects them by name.
- A [`<Scroll>`](../components/Scroll.md) inside a `<Scroll>`: a region is laid out as one flat box. Sibling scrolls are fine, and there is no limit on how many.
- A `<Container>` inside a `<Container>`. One host opens one screen.
- A `<Container>` selecting more than one of `entity`, `block` or `virtual={true}`, or none.
- More than 54 container slots on a block or virtual screen.
- Live `Text` inside a `Button`.
- `usePlayer()` while compiling the layout. Use `event.player` in handlers.

## Next steps

- [Navigation](/docs/navigation/guides/getting-started) — open a virtual screen by compiled key
- [`<Container>`](../components/Container.md) — the root, its host and its viewer handlers
- [`<Slot>`](../components/Slot.md) — a cell, its role, and what a foreign collection changes
- [Hosts](./hosts.md) — what a container screen can carry that a form cannot, and the reverse
- [Writing a screen](../compiler/screens.md) — how a screen is discovered, and what compiling it asks of the source
- [What the build writes](../compiler/output.md) — compiled layouts, routing, and behavior-pack files
