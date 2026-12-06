---
description: "Run a server handler or a client action on press."
---
# Button

Run a server handler or a compiled client action when a player presses the button.

## Import

```tsx
import { Button } from '@bedrock-core/ui';
```

## Usage

```tsx
<Button onPress={() => console.warn('pressed')}>
  <Text>{'Press me'}</Text>
</Button>
```

Buttons are sized intrinsically from their content plus the button's built-in padding. Drop them inside a `Panel` and use flex props to lay them out.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onPress` | `((event: PressEvent) => unknown) \| ClientAction` | — | Runs a server handler or a compiled client action |
| `animationId` | `string` | — | Names a [client press](../guides/animations.md#bind-a-press-by-id) when `onPress` is omitted or uses a client action |
| `children` | `JSX.Node` | — | What the button shows — a `Text`, an `Image`, or a row of both |
| `backgroundHover` | `string` | `background` | Texture drawn while the player hovers |
| `backgroundPressed` | `string` | `background` | Texture drawn while the button is being pressed |
| `backgroundLocked` | `string` | `background` | Texture drawn while the button is disabled |
| `hitSlop` | `number` | `0` | Extra clickable pixels on each side, outside the layout and background. Use a finite, nonnegative value |
| `hug` | `boolean` | `false` | Draw the press around what its children draw rather than in the box the layout solved, so it covers exactly the glyphs the client shows. For a press in a line of hugging text, which is what [`<Trans>`](./Trans.md) draws. Action forms only |

Inherits [control props](./control-props.md). Every state texture falls back to `background`, and `background` falls back to the blank-canvas placeholder, so one texture styles all four states.

## What a press does

Choose a press action supported by the screen's host.

| Component | What happens | Where |
| --- | --- | --- |
| `onPress={handler}` | your server handler runs with the player who pressed | [`<Screen>`](./Screen.md) and [`<Container>`](./Container.md) |
| `onPress={Animation.play(clip)}` | a client action plays the clip and leaves the screen open | Compiled screens, including [`<Form>`](./Form.md) |
| `<Form.Button type={'submit'}>` | the native modal submits, and [`<Form onSubmit>`](./Form.md) receives every value | [`<Form>`](./Form.md) |
| `<Form.Button type={'exit'}>` | dismiss the modal | `<Form>` |

Pass the handle from [`useExit()`](../hooks/useExit.md) directly to a container button's `onPress` to close it on the client.

A script handler runs in the addon's realm. The engine routes `Form.Button` to the modal's submit or exit action.

Use `Animation.play(clip)` or `Animation.reset(clip)` directly as the `onPress` value for [client playback](../guides/animations.md#play-and-reset-on-press). A button with only `animationId` emits the matching client press event.

When the press simply opens another screen, reach for [`<Link>`](/docs/navigation/components/Link) instead — its destination is data the build reads off the tree, which is what lets a screen of presses be [described to another addon](/docs/navigation/references#compiled-references).

## What a press costs

What the press *is* depends on the [host](../guides/hosts.md):

- On `<Screen>` it is a form entry the engine reports back by index.
- On `<Container>`, a hidden item routes the press to the handler. `event.host` identifies the entity, block, or virtual screen's player. [Container screen handlers](../guides/container-screens.md#state-and-handlers)
- A client action uses a native press and reserves no form entry or container slot. Use `Form.Button` for a modal's submit and exit actions.

Every handler in the library takes one event object — see [Handler events](../guides/handler-events.md).

## Examples

### A form's two actions

Exactly one `'submit'` is required, and at most one `'exit'` beside it.

```tsx
<Form onSubmit={({ values }) => apply(values)} onCancel={() => back(player)}>
  <Toggle name={'music'} defaultValue={true} />

  <Panel flexDirection={'row'} gap={4}>
    <Form.Button type={'submit'} flex={2}>{'Save'}</Form.Button>
    <Form.Button type={'exit'} flex={1}>{'Cancel'}</Form.Button>
  </Panel>
</Form>
```

### A row sharing the width

```tsx
<Panel flexDirection={'row'} padding={10} gap={8}>
  <Button flex={1} onPress={() => console.warn('cancel')}>
    <Text>{'Cancel'}</Text>
  </Button>
  <Button flex={1} onPress={() => console.warn('confirm')}>
    <Text>{'Confirm'}</Text>
  </Button>
</Panel>
```

### An icon

```tsx
<Button onPress={() => console.warn('pressed')}>
  <Image width={32} height={32} texture={'textures/items/diamond'} />
</Button>
```

### Disabled

```tsx
<Button enabled={false}>
  <Text>{'Disabled'}</Text>
</Button>
```

### Fully themed

```tsx
<Button
  background={'textures/ui/button_default'}
  backgroundHover={'textures/ui/button_hover'}
  backgroundPressed={'textures/ui/button_pressed'}
  backgroundLocked={'textures/ui/button_locked'}
  onPress={() => console.warn('pressed')}
>
  <Text>{'Themed'}</Text>
</Button>
```

## Notes

Let buttons size to their content rather than hardcoding `width` and `height`, unless the layout needs a specific footprint. Inside a row, `flex={1}` on each distributes the space evenly.

Disable a button when its action is unavailable rather than hiding it: a hidden control leaves its box behind on a compiled screen unless the row is a [`<Panel stack>`](./Panel.md#stack).

A handler that returns a promise keeps the press's transaction open until it settles, which is what makes an async handoff flash-free. See [State](../guides/state.md#one-ui-slot-per-player).

This is the primitive [`@bedrock-core/ore-styled`'s `Button`](/docs/ore-styled/Button) is built on.
