import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useAuthStore } from '../features/auth/stores/useAuthStore';
import { signOutUser } from '../features/auth/services/authService';
import {
  createHousehold,
  createInviteUrl,
  getHouseholdErrorMessage,
} from '../features/household/services/householdService';
import { useHouseholdStore } from '../features/household/stores/useHouseholdStore';

const MAX_HOUSEHOLD_MEMBERS = 2;

export default function SettingsScreen() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const householdId = useHouseholdStore((state) => state.householdId);
  const memberIds = useHouseholdStore((state) => state.memberIds);
  const [isBusy, setIsBusy] = useState(false);

  const runAction = async (action: () => Promise<void>) => {
    setIsBusy(true);
    try {
      await action();
    } catch (error) {
      Alert.alert('Gospodarstwo', getHouseholdErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateHousehold = () => {
    if (!uid) return;
    runAction(() => createHousehold(uid));
  };

  const handleInvite = () => {
    if (!uid || !householdId) return;
    runAction(async () => {
      const url = await createInviteUrl(householdId, uid);
      await Share.share({ message: `Dołącz do mojego gospodarstwa w Moja dietka: ${url}` });
    });
  };

  const canInvite = memberIds.length < MAX_HOUSEHOLD_MEMBERS;

  return (
    <ScrollView className="flex-1 bg-amber-50" contentContainerClassName="gap-6 p-4">
      <View className="gap-3 rounded-xl bg-white p-4">
        <Text className="text-lg font-bold text-stone-800">Gospodarstwo</Text>

        {!householdId && (
          <>
            <Text className="text-stone-600">
              Utwórz gospodarstwo, a potem wyślij drugiej osobie link z zaproszeniem.
            </Text>
            <Pressable
              onPress={handleCreateHousehold}
              disabled={isBusy}
              className="items-center rounded-lg bg-[#973112] py-3">
              <Text className="font-semibold text-white">Utwórz gospodarstwo</Text>
            </Pressable>
          </>
        )}

        {householdId && (
          <>
            <Text className="text-stone-600">
              Członkowie: {memberIds.length} z {MAX_HOUSEHOLD_MEMBERS}
            </Text>
            {canInvite && (
              <Pressable
                onPress={handleInvite}
                disabled={isBusy}
                className="items-center rounded-lg bg-[#973112] py-3">
                <Text className="font-semibold text-white">Wyślij zaproszenie</Text>
              </Pressable>
            )}
            <Text className="text-xs text-stone-500">Link jest ważny 24 godziny.</Text>
          </>
        )}

        {isBusy && <ActivityIndicator color="#973112" />}
      </View>

      <Pressable
        onPress={() => runAction(signOutUser)}
        disabled={isBusy}
        className="items-center rounded-lg border border-stone-300 bg-white py-3">
        <Text className="font-semibold text-stone-700">Wyloguj się</Text>
      </Pressable>
    </ScrollView>
  );
}
