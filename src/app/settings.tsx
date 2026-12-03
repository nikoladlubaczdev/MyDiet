import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useAuthStore } from '../features/auth/stores/useAuthStore';
import { signOutUser } from '../features/auth/services/authService';
import {
  createHousehold,
  createInviteUrl,
  getHouseholdErrorMessage,
  leaveHousehold,
  setDisplayName,
} from '../features/household/services/householdService';
import { useHouseholdStore } from '../features/household/stores/useHouseholdStore';
import { saveRemotePlan } from '../features/household/services/planSyncService';
import { saveRemoteShoppingLists } from '../features/household/services/shoppingListSyncService';
import { describeError } from '../features/household/utils/describeError';
import { useShoppingListStore } from '../features/shopping-list/stores/useShoppingListStore';
import { usePlanStore } from '../features/plan/stores/usePlanStore';
import { PEOPLE, getPersonName } from '../shared/data/people';
import type { PersonId } from '../shared/types/recipe';

const MAX_HOUSEHOLD_MEMBERS = 2;
const MAX_NAME_LENGTH = 40;

function cleanName(value: string | undefined): string {
  return (value ?? '').trim().slice(0, MAX_NAME_LENGTH);
}

export default function SettingsScreen() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const householdId = useHouseholdStore((state) => state.householdId);
  const householdName = useHouseholdStore((state) => state.householdName);
  const memberIds = useHouseholdStore((state) => state.memberIds);
  const memberNames = useHouseholdStore((state) => state.memberNames);
  const memberPersons = useHouseholdStore((state) => state.memberPersons);
  const displayName = useHouseholdStore((state) => state.displayName);
  const syncError = useHouseholdStore((state) => state.syncError);
  const planSyncState = useHouseholdStore((state) => state.planSyncState);
  const shoppingSyncState = useHouseholdStore((state) => state.shoppingSyncState);
  const syncStatusLabel =
    planSyncState === 'offline' || shoppingSyncState === 'offline'
      ? 'Offline - zmiany wyślą się później'
      : planSyncState === 'pending' || shoppingSyncState === 'pending'
        ? 'Wysyłanie zmian...'
        : 'Zsynchronizowano';
  const setSyncError = useHouseholdStore((state) => state.setSyncError);
  const [isBusy, setIsBusy] = useState(false);
  const [lastManualSync, setLastManualSync] = useState<string | null>(null);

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

  const handleSyncNow = () => {
    if (!householdId) return;
    runAction(async () => {
      try {
        if (!uid) return;
        await Promise.all([
          saveRemoteShoppingLists(householdId, useShoppingListStore.getState().lists, uid),
          saveRemotePlan(householdId, usePlanStore.getState().plan, uid),
        ]);
        setSyncError(null);
        setLastManualSync(new Date().toLocaleTimeString('pl-PL'));
      } catch (error) {
        setSyncError(describeError(error));
      }
    });
  };

  const handleSetDisplayName = () => {
    if (!uid) return;
    Alert.prompt(
      'Twoja nazwa',
      'Tak będzie widoczna dla członków gospodarstwa',
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Zapisz',
          onPress: (value?: string) => {
            const name = cleanName(value);
            if (!name) {
              Alert.alert('Podaj nazwę', 'Nazwa nie może być pusta.');
              return;
            }
            runAction(() => setDisplayName(uid, householdId, name));
          },
        },
      ],
      'plain-text',
      displayName ?? '',
      'default',
    );
  };

  const handleCreateHousehold = () => {
    if (!uid) return;
    Alert.prompt(
      'Nowe gospodarstwo',
      'Podaj nazwę gospodarstwa',
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Dalej',
          onPress: (value?: string) => {
            const name = cleanName(value);
            if (!name) {
              Alert.alert('Podaj nazwę', 'Nazwa gospodarstwa nie może być pusta.');
              return;
            }
            Alert.alert(
              'Kim jesteś?',
              'Wybierz osobę, której dotyczy Twoja dieta',
              [
                { text: 'Anuluj', style: 'cancel' },
                ...PEOPLE.map((person) => ({
                  text: person.name,
                  onPress: () => runAction(() => createHousehold(uid, name, displayName, person.id)),
                })),
              ],
            );
          },
        },
      ],
      'plain-text',
      '',
      'default',
    );
  };

  const handleInvite = () => {
    if (!uid || !householdId) return;
    runAction(async () => {
      const url = await createInviteUrl(householdId, uid);
      await Share.share({ message: `Dołącz do mojego gospodarstwa w Moja dietka: ${url}` });
    });
  };

  const handleLeave = () => {
    if (!uid || !householdId) return;
    Alert.alert(
      'Opuścić gospodarstwo?',
      'Przestaniecie się synchronizować. Plan i listy zakupów na tym telefonie zostaną usunięte.',
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Opuść',
          style: 'destructive',
          onPress: () =>
            runAction(async () => {
              await leaveHousehold(uid, householdId);
              // Only clear after the server confirms, so unsynced data isn't lost on failure.
              usePlanStore.getState().clearLocal();
              useShoppingListStore.getState().clearLocal();
            }),
        },
      ]
    );
  };

  const canInvite = memberIds.length < MAX_HOUSEHOLD_MEMBERS;
  const memberLabels = memberIds.map((id) => {
    const personName = memberPersons[id] ? getPersonName(memberPersons[id] as PersonId) : null;
    return memberNames[id] ?? (id === uid ? displayName : null) ?? personName ?? 'Bez nazwy';
  });

  return (
    <ScrollView className="flex-1 bg-amber-50" contentContainerClassName="gap-6 p-4">
      <View className="gap-3 rounded-xl bg-white p-4">
        <Text className="text-lg font-bold text-stone-800">Twoje konto</Text>
        <View className="gap-1 rounded-lg bg-amber-50 p-3">
          <Text className="text-xs text-stone-500">Twoja nazwa</Text>
          <Text className="text-base font-semibold text-stone-800">{displayName ?? 'Nie ustawiono'}</Text>
        </View>
        <Pressable
          onPress={handleSetDisplayName}
          disabled={isBusy}
          className="items-center rounded-lg border border-[#973112] py-3">
          <Text className="font-semibold text-[#973112]">{displayName ? 'Zmień nazwę' : 'Ustaw nazwę'}</Text>
        </Pressable>
      </View>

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
              Członkowie: {memberLabels.join(', ')} ({memberIds.length} z {MAX_HOUSEHOLD_MEMBERS})
            </Text>
            <View className="gap-1 rounded-lg bg-amber-50 p-3">
              <Text className="text-xs text-stone-500">Nazwa gospodarstwa</Text>
              <Text className="text-base font-semibold text-stone-800">{householdName ?? 'Bez nazwy'}</Text>
              <Text className="mt-2 text-xs text-stone-500">ID gospodarstwa</Text>
              <Text selectable className="text-sm text-stone-800">{householdId}</Text>
              <Text className="mt-2 text-sm text-stone-700">
                {syncError
                  ? `Błąd synchronizacji: ${syncError}`
                  : syncStatusLabel}
              </Text>
              {lastManualSync && (
                <Text className="text-xs text-stone-500">Ostatnia ręczna synchronizacja: {lastManualSync}</Text>
              )}
            </View>
            <Pressable
              onPress={handleSyncNow}
              disabled={isBusy}
              className="items-center rounded-lg border border-[#973112] py-3">
              <Text className="font-semibold text-[#973112]">Synchronizuj teraz</Text>
            </Pressable>
            {canInvite && (
              <>
                <Pressable
                  onPress={handleInvite}
                  disabled={isBusy}
                  className="items-center rounded-lg bg-[#973112] py-3">
                  <Text className="font-semibold text-white">Wyślij zaproszenie</Text>
                </Pressable>
                <Text className="text-xs text-stone-500">Link jest ważny 24 godziny.</Text>
              </>
            )}
            <Pressable
              onPress={handleLeave}
              disabled={isBusy}
              className="items-center rounded-lg border border-red-700 py-3">
              <Text className="font-semibold text-red-700">Opuść gospodarstwo</Text>
            </Pressable>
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
