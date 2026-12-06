---
sidebar_position: 5
description: "Attach animation tracks to visual props and bind playback to presses, native state, resident routes, and sliders."
---
# Animate compiled screens

Pass an animation track directly to the prop it drives. A standalone track plays when the client creates the control.

```tsx
import { Animation, Text } from '@bedrock-core/ui';

<Text alpha={Animation.timing({ from: 0, to: 1, duration: 0.25 })}>
  {'Ready'}
</Text>
```

## Group tracks

Use `Animation.clip()` to give several tracks a shared timeline and playback trigger. In this example, the image fades and slides at the same time. The text shares the image's opacity track. Both start when their controls are created.

```tsx
import { Animation, Image, Panel, Text } from '@bedrock-core/ui';

const entrance = Animation.clip({
  alpha: Animation.timing({ from: 0, to: 1, duration: 0.4 }),
  offset: Animation.timing({ from: [0, 6], to: [0, 0], duration: 0.4 }),
}, { on: Animation.mount() });

<Panel>
  <Image width={24} height={24} texture={'textures/items/diamond'}
    alpha={entrance.alpha} offset={entrance.offset} />
  <Text alpha={entrance.alpha}>{'Reward'}</Text>
</Panel>
```

With no playback options, a clip starts on mount. Set `loop: true` to repeat the whole clip while it plays.

## Choose a prop

| Prop | Values | Targets |
| --- | --- | --- |
| `alpha` | Opacity from `0` to `1` | Stable visual controls and native controls that support an alpha track |
| `offset` | `[x, y]` displacement in UI pixels | `Image`, `Text`, and `Panel` |
| `size` | `[width, height]` in UI pixels | `Image`, `Text`, and `Panel` |
| `color` | RGB channels from `0` to `1` | Image tint or text glyphs |
| `uv` | `[u, v]` origin in texture pixels | `Image` with a fixed `uvSize` |
| `clipRatio` | Fraction hidden from `0` to `1` | `Image` wipes and fills |
| `frame` | `Animation.flipbook()` or `Animation.aseprite()` | `Image` with a sprite sheet |

`width` and `height` reserve the control's layout space. The `size` and `offset` tracks change what the player sees inside that layout. An image uses either `uv` or `frame` for its texture window.

## Bind playback

| Input | Binding | Behavior |
| --- | --- | --- |
| [Control creation](#group-tracks) | `{ on: Animation.mount() }` | Starts when the client creates the animated visual |
| [Client press action](#play-and-reset-on-press) | `onPress={Animation.play(clip)}` | Starts a clip declared with `autoplay: false` |
| [Named client press](#bind-a-press-by-id) | `on: Animation.press(id)` | Plays when the control with the matching `animationId` is pressed |
| [Native boolean state](#play-while-a-toggle-is-checked) | `on` and `resetOn` with `Animation.change(id, value)` | Plays on activation and restores the start pose on reset |
| [Resident route](#replay-on-a-resident-route) | `on: Animation.routeEnter(route)` and `resetOn: Animation.routeLeave(route)` | Rearms playback when the player leaves the route |
| [Stepped modal slider](#scrub-with-a-slider) | `{ from: Animation.value(id), range: [min, max] }` | Selects a pose on the clip timeline for each slider step |

Choose one playback binding for a clip. Press, state, and slider bindings match a unique `animationId` in the compiled screen. Route bindings use the registered resident route name. State, route, and slider playback copy the animated visual, so keep buttons, fields, and host-bound controls outside that subtree. Mounted alpha tracks also support live text and images on hosts that carry those values.

### Play and reset on press

Set `autoplay: false`, attach the clip's tracks to the visuals, and pass its play command directly to `Button.onPress`. A reset button restores the starting pose so the player can replay the clip.

```tsx
import { Animation, Button, Image, Panel, Screen, Text } from '@bedrock-core/ui';

const reveal = Animation.clip({
  alpha: Animation.timing({ from: 0.2, to: 1, duration: 0.6 }),
}, { autoplay: false });

export default function RewardScreen() {
  return (
    <Screen>
      <Panel flexDirection={'column'} gap={4}>
        <Image width={24} height={24} texture={'textures/items/diamond'} alpha={reveal.alpha} />
        <Button onPress={Animation.play(reveal)}><Text>{'Reveal'}</Text></Button>
        <Button onPress={Animation.reset(reveal)}><Text>{'Reset'}</Text></Button>
      </Panel>
    </Screen>
  );
}
```

An animation command runs on the client and keeps the screen open. A function passed to `onPress` is a script handler. Use `Form.Button` for a modal submission. [Button press actions](../components/Button.md#what-a-press-does)

`Swap`, `Tabs.Tab`, and `Disclosure` also accept client actions in `onPress`. A tab can select its pane and play an animation on the same press. A disclosure can fold its rows and reset a clip on the same press.

### Bind a press by ID

Give a client-side `Button`, `Swap`, `Tabs.Tab`, or `Disclosure` an `animationId`. Use `Animation.press(id)` in `on` to play and a different press ID in `resetOn` to return to the starting pose. For a named `Button`, the ID supplies the client action when you omit `onPress`.

```tsx
import { Animation, Button, Panel, Text } from '@bedrock-core/ui';

const fade = Animation.clip({
  alpha: Animation.timing({ from: 0.2, to: 1, duration: 0.6 }),
}, { on: Animation.press('show'), resetOn: Animation.press('reset') });

<Panel flexDirection={'column'} gap={4}>
  <Text alpha={fade.alpha}>{'Reward available'}</Text>
  <Button animationId={'show'}><Text>{'Show'}</Text></Button>
  <Button animationId={'reset'}><Text>{'Reset'}</Text></Button>
</Panel>
```

### Play while a toggle is checked

Give the native `Toggle` in a `Form` an `animationId`. Use the same ID in `on` and `resetOn`, with opposite boolean values. Checking this field fades in the label. Unchecking restores its starting opacity immediately, and checking again plays the fade again.

```tsx
import { Animation, Form, Panel, Text, Toggle } from '@bedrock-core/ui';

const details = Animation.clip({
  alpha: Animation.timing({ from: 0.15, to: 1, duration: 0.5 }),
}, { on: Animation.change('details', true), resetOn: Animation.change('details', false) });

export default function SettingsForm() {
  return (
    <Form>
      <Panel flexDirection={'column'} gap={4}>
        <Toggle name={'showDetails'} animationId={'details'} defaultValue={false} width={36} height={20} />
        <Text alpha={details.alpha}>{'Advanced settings'}</Text>
        <Form.Button type={'submit'}>{'Done'}</Form.Button>
      </Panel>
    </Form>
  );
}
```

The `name` is the field's submitted result key. The `animationId` connects its native state to the clip while the form is open.

### Play on tab selection

Assign each tab its own `animationId` and use that ID in `Animation.change()`. Each tab fades in its matching label outside the panes. The same binding works with `Swap` and `Disclosure`. To play on deselection, set `on` to `false` and `resetOn` to `true` in the `Animation.change()` calls.

```tsx
import { Animation, Panel, Screen, Tabs, Text } from '@bedrock-core/ui';

const selection = (id: string) => Animation.clip({
  alpha: Animation.timing({ from: 0.2, to: 1, duration: 0.5 }),
}, { on: Animation.change(id, true), resetOn: Animation.change(id, false) });

const overview = selection('overview-tab');
const details = selection('details-tab');

export default function TabsScreen() {
  return (
    <Screen>
      <Panel width={144} flexDirection={'column'} gap={4}>
        <Tabs height={48}>
          <Tabs.Tab animationId={'overview-tab'} header={<Text>{'Overview'}</Text>}>
            <Text>{'Overview pane'}</Text>
          </Tabs.Tab>
          <Tabs.Tab animationId={'details-tab'} header={<Text>{'Details'}</Text>}>
            <Text>{'Details pane'}</Text>
          </Tabs.Tab>
        </Tabs>
        <Text alpha={overview.alpha}>{'Overview selected'}</Text>
        <Text alpha={details.alpha}>{'Details selected'}</Text>
      </Panel>
    </Screen>
  );
}
```

### Replay on a resident route

Use the same route name in `routeEnter` and `routeLeave`. In a guides screen, `page:intro` is the route for the guide page with ID `intro`. Pass this component as `screenRoot: GuideRoot` to `guideNavigationScreen()`. The label fades in each time the player visits that page, including when they return through local navigation. [Resident guide screens](/docs/guides/api#resident-screen-runtime)

```tsx
import { Animation, Panel, Screen, Text, type ScreenProps } from '@bedrock-core/ui';

const intro = Animation.clip({
  alpha: Animation.timing({ from: 0, to: 1, duration: 0.4 }),
}, { on: Animation.routeEnter('page:intro'), resetOn: Animation.routeLeave('page:intro') });

export function GuideRoot({ children, ...props }: ScreenProps) {
  return (
    <Screen {...props}>
      <Panel flexDirection={'column'} gap={4}>
        <Text alpha={intro.alpha}>{'Getting started'}</Text>
        {children}
      </Panel>
    </Screen>
  );
}
```

### Scrub with a slider

Use `from: Animation.value(id)` with a native stepped `Slider` inside a `Form`. The `range` maps slider values to the start and end of the entire clip. This slider selects five poses, including the midpoint at `defaultValue={50}`.

```tsx
import { Animation, Form, Image, Panel, Slider } from '@bedrock-core/ui';

const preview = Animation.clip({
  alpha: Animation.timing({ from: 0.2, to: 1, duration: 1 }),
  offset: Animation.timing({ from: [0, 0], to: [64, 0], duration: 1 }),
}, { from: Animation.value('preview'), range: [0, 100] });

export default function PreviewForm() {
  return (
    <Form>
      <Panel width={128} flexDirection={'column'} gap={4}>
        <Image width={16} height={16} texture={'textures/items/diamond'}
          alpha={preview.alpha} offset={preview.offset} />
        <Slider name={'progress'} animationId={'preview'}
          min={0} max={100} step={25} defaultValue={50} />
        <Form.Button type={'submit'}>{'Done'}</Form.Button>
      </Panel>
    </Form>
  );
}
```

Set a finite range with the lower bound first. Values beyond the range use its nearest endpoint. The compiler emits one pose per slider stop, so more stops increase the resource pack's size. This value binding supports stepped modal sliders. Spring tracks use native playback.

## Compose timing

Durations are in seconds. `Animation.timing()` defaults to `linear`. The `in_`, `out_`, and `in_out_` prefixes are available for `quad`, `cubic`, `quart`, `quint`, `sine`, `expo`, `circ`, `back`, `elastic`, and `bounce`. For example, `in_out_sine` eases into and out of a movement. Stepped sliders sample these curves and `linear`. Spring easing uses native playback.

Use `Animation.delay(seconds, track)` to hold a track at its first pose before it starts. If the track belongs to a clip, the delay starts with that clip. Use `Animation.sequence()` for consecutive steps on one prop and `Animation.wait(seconds)` for a pause between steps. `Animation.clamp(value, min, max)` limits a number before you use it as an endpoint. It takes finite values and ascending bounds.

```tsx
import { Animation, Text } from '@bedrock-core/ui';

const requestedOpacity = 0.8;
const fade = Animation.delay(0.2, Animation.timing({
  from: 0,
  to: Animation.clamp(requestedOpacity, 0, 1),
  duration: 0.5,
  easing: 'in_out_sine',
}));

<Text alpha={fade}>{'Ready'}</Text>
```

Set `reversible: true` on a timing or flipbook step to play back to its starting value. The return leg takes the same time as the forward leg and swaps `in` and `out` easings. An `in_out` easing or spring uses the same curve on both legs. Set `loop: true` on the clip to repeat its full timeline.

Use separate clips for independent playback rates. A flipbook's forward leg takes `frameCount / fps` seconds. Aseprite playback starts with its image and uses frame durations from the resource pack's exported JSON.

## Next steps

- [Animated images](../components/Image.md#animated-images) — play a sprite sheet through the `frame` prop
- [Faces and hosts](../compiler/passes.md#animations) — how the compiler attaches native animation stages
