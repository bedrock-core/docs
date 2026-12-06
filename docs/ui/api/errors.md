---
sidebar_position: 5
description: "The error classes the UI throws, what each one means, and the fix it names."
---
# Errors

Every error the library throws is a class you can catch with `instanceof`. Each one names the fix rather than only the symptom.

## Import

```ts
import {
  ContainerScreenError,
  ModalFormError,
  ScreenRootError,
  SerializationError,
  UncompiledScreenError,
} from '@bedrock-core/ui';
```

## UncompiledScreenError

`render()` was handed a screen the build never compiled, so nothing in the pack answers to its title.

Builder registers compiled screens automatically. Check that the [`ui-compiler` stage](/docs/builder/guides/stages#ui-compilation) includes the screen and that the world uses the built behavior pack.

## ScreenRootError

The tree has no host root, or a root below its root.

A screen's root names its [host](../guides/hosts.md) — [`<Screen>`](../components/Screen.md), [`<Form>`](../components/Form.md) or [`<Container>`](../components/Container.md) — and there is no default, so a tree that starts with a `Panel`, a themed card, or two elements side by side has no screen to be. Providers and fragments above the root are looked through.

It is also what a component throws when it asks [`useMechanism`](../hooks/useMechanism.md) and nothing above it names a host at all.

## ContainerScreenError

The tree breaks the container-screen rules. The cases:

- an entity or block container handed to `render()`, or a form or virtual container handed to `createContainerScreen()`
- a container-only control — [`<Slot>`](../components/Slot.md), [`<SlotGrid>`](../components/SlotGrid.md) — outside a `<Container>`
- a `<Container>` declaring zero or multiple hosts among `entity`, `block` and `virtual`
- an allocation that exceeds a block or virtual container's 54-slot capacity
- content that does not fit the 320 × 210 canvas, which a container screen cannot scroll past
- a hook that needs a player where one compiled layout serves every player

## ModalFormError

A modal requires exactly one submit `Form.Button` and allows one exit `Form.Button`. A `Button` with a server handler is invalid inside the form. Use a [client action](../components/Button.md#what-a-press-does) for a press that plays an animation while the modal stays open.

## SerializationError

A value could not be written into a UI payload — most often a string holding the pad character, or a field past the width its slot reserves.

## Notes

Every one of these is thrown at **build** time where it can be: the compiler renders each screen once, so a refusal reaches you as a failed build with the control and the host named, rather than as a screen drawn inert in game.
