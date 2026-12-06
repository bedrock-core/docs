---
description: "Several panes on one screen, switched on the client with nothing reaching script."
---
# Tabs

Several panes on one screen, switched without the server hearing about it.

## Import

```tsx
import { Tabs } from '@bedrock-core/ui';
```

## Usage

```tsx
<Tabs tabHeight={20} flexGrow={1}>
  <Tabs.Tab header={<Text>{'Items'}</Text>} headerSelected={<Text shadow>{'Items'}</Text>}>
    <ItemList />
  </Tabs.Tab>
  <Tabs.Tab header={<Text>{'Log'}</Text>}>
    <Log />
  </Tabs.Tab>
</Tabs>
```

## Props

### Tabs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tabHeight` | `number` | `20` | Height of the header row in texels; the panes take what is left |
| `tabBackground` | `string` | `'textures/ui/unstyled'` | The face every header is drawn on while its tab is not chosen |
| `tabHover` | `string` | `tabBackground` | The face while the pointer is over a tab that is not chosen |
| `tabSelected` | `string` | `tabBackground` | The face while its tab is the chosen one |

### Tabs.Tab

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `header`<Req /> | `JSX.Element` | — | The header while this tab is not the chosen one |
| `headerSelected` | `JSX.Element` | `header` | The header while it is |
| `animationId` | `string` | — | Names the header press and selection state for [animation bindings](../guides/animations.md#bind-playback) |
| `onPress` | `ClientAction` | — | Runs a client action when the header is pressed, alongside selecting the tab |

Both inherit [control props](./control-props.md). A header is drawn on its face: the face fills the tab, and `header` or `headerSelected` sits on it. [`@bedrock-core/ore-styled`](/docs/ore-styled/Tabs)'s `Tabs` sets all three faces from the theme and takes a label instead of a drawn header.

## What it costs

A tab change costs no press, no re-present and no payload. Each header is a client-side toggle and its pane is drawn inside the chosen state.

What you pay instead is pack size. Every tab's content is in the tree at once, so N tabs draw N times the controls — paid once at build and nothing at runtime, which is what makes tabs essentially free however many there are.

## When it is a screen instead

Switching tabs runs no server handler. Use [`<Link>`](/docs/navigation/components/Link) or `navigate()` for content that requires a server-side screen change.

## Notes

A pane that is not showing is never built, which is what keeps a native field inside a tab off a collection row that is not there.

The panes are laid out beside the headers, filling the box below them; the compile re-bases each into its header's toggle.

A `<Tabs.Tab>` written outside a `<Tabs>` is refused by its type.

## Limits

Compiled-only. On a serialized screen every switch would be N times the payload on every present, so the build says so rather than drawing it.
