---
sidebar_position: 7
description: "Request the UI to be closed."
---
# useExit

Request the UI to be closed.

To move between registered screens, use [`@bedrock-core/navigation`](/docs/navigation/navigate). Call `navigate(key, player)` to open a screen and `back(player)` to return to the previous one. If you only need to replace the current screen, call [`render(Screen, player)`](../guides/state.md#one-ui-slot-per-player) directly.

## Import

```tsx
import { useExit } from '@bedrock-core/ui';
```

## Signature

```tsx
function useExit(): () => void;
```

### Parameters

None

### Returns

On an action form, call the returned handle to close the UI. On a container, pass the handle directly to `Button.onPress` so the compiler emits a native close button. A modal uses `<Form.Button type={'exit'}>`.

## Usage

```tsx
function CloseButton() {
  const exit = useExit();

  return (
    <Button onPress={exit}>
      <Text>{'Close UI'}</Text>
    </Button>
  );
}
```

## Examples

### Conditional close on an action form

```tsx
function ConditionalClose() {
  const exit = useExit();
  const [isSaved, setIsSaved] = useState(false);

  return (
    <Panel padding={10} gap={8}>
      <Text>{`Saved: ${isSaved ? 'Yes' : 'No'}`}</Text>
      <Panel flexDirection={'row'} gap={8}>
        <Button flex={1} onPress={() => setIsSaved(true)}>
          <Text>{'Save'}</Text>
        </Button>
        <Button
          flex={1}
          onPress={() => {
            if (isSaved) {
              exit();
            }
          }}
        >
          <Text>{'Exit'}</Text>
        </Button>
      </Panel>
    </Panel>
  );
}
```

### Close an action form from an effect

Use `useExit` inside an effect to react to a state change and close the UI automatically when a condition becomes true.

```tsx
function ExitAfterSave() {
  const exit = useExit();
  const [isSaved, setIsSaved] = useState(false);

  // When isSaved flips to true, exit the UI
  useEffect(() => {
    if (isSaved) {
      exit();
    }
  }, [isSaved, exit]);

  return (
    <Panel padding={10} gap={8}>
      <Text>{`Saved: ${isSaved ? 'Yes' : 'No'}`}</Text>
      <Button onPress={() => setIsSaved(true)}>
        <Text>{'Save and Close'}</Text>
      </Button>
    </Panel>
  );
}
```
