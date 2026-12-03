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
      style={{
        position: 'absolute',
        top: insets.top + 8,
        left: 16,
        right: 16,
        zIndex: 100,
        borderRadius: 12,
        backgroundColor: '#1c1917',
        paddingHorizontal: 16,
        paddingVertical: 12,
      }}>
      <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: '500', textAlign: 'center' }}>
        {message}
      </Text>
    </Pressable>
  );
}
