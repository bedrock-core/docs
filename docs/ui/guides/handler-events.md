---
sidebar_position: 6
description: "Every handler takes one event object; which fields each event carries."
---
# Handler events

Every handler in the library takes **one event object**, never a positional argument list:

```tsx
<Button onPress={({ player }) => player.sendMessage('hi')} />
<Slot onInsert={({ stack, host }) => count(host, stack)} />
<Form onSubmit={({ values }) => save(values)} />
```

| Type | Fields | Used by |
| --- | --- | --- |
| `UiEvent` | `player`, `host?`, `container?` | `Form.onCancel` |
| `PressEvent` | `player`, `host?`, `container?` | `Button.onPress` |
| `ContainerEvent` | `player`, `host`, `container` | `Container.onOpen` / `onClose` |
| `SlotEvent` | `player`, `host`, `container`, `stack` | `Slot.onInsert` / `onRemove` |
| `SubmitEvent` | `player`, `values` | `Form.onSubmit` |

`player` is the viewer of a form or the player who acted on a container screen. On a container screen, `host` identifies the entity, block, or virtual screen's player. `container` exposes the screen's authored cells by name or index. [Reaching the cells](./container-screens.md#reaching-the-cells)

## Next steps

- [`Button`](../components/Button.md) — `onPress` and the press event
- [`Form`](../components/Form.md) — `onSubmit` and `onCancel`
- [Container screen handlers](./container-screens.md#state-and-handlers) — event owners and state
