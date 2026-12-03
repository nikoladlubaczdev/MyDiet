import { Pressable, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRemoteChangeStore } from '../stores/useRemoteChangeStore';

export function RemoteChangeBanner() {
  const message = useRemoteChangeStore((state) => state.message);
  const dismiss = useRemoteChangeStore((state) => state.dismiss);
  const insets = useSafeAreaInsets();

  if (!message) {
    return null;
  }

  return (
    <Pressable
      onPress={dismiss}
      style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, zIndex: 100 }}
      className="rounded-xl bg-stone-900 px-4 py-3 shadow-lg">
      <Text className="text-center text-sm font-medium text-white">{message}</Text>
    </Pressable>
  );
}
