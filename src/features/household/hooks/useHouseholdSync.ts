import { useEffect } from 'react';
import { Alert } from 'react-native';
import * as Linking from 'expo-linking';
import { useAuthStore } from '../../auth/stores/useAuthStore';
import {
  getHouseholdErrorMessage,
  joinHousehold,
  subscribeToHousehold,
  subscribeToUserProfile,
} from '../services/householdService';
import { useHouseholdStore } from '../stores/useHouseholdStore';

export function useHouseholdSync() {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const householdId = useHouseholdStore((state) => state.householdId);
  const pendingInviteId = useHouseholdStore((state) => state.pendingInviteId);
  const setHouseholdId = useHouseholdStore((state) => state.setHouseholdId);
  const setHousehold = useHouseholdStore((state) => state.setHousehold);
  const setDisplayName = useHouseholdStore((state) => state.setDisplayName);
  const setPendingInviteId = useHouseholdStore((state) => state.setPendingInviteId);

  useEffect(() => {
    const handleUrl = (url: string | null) => {
      const inviteId = url ? Linking.parse(url).queryParams?.invite : undefined;
      if (typeof inviteId === 'string') {
        setPendingInviteId(inviteId);
      }
    };

    Linking.getInitialURL().then(handleUrl);
    const subscription = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    return () => subscription.remove();
  }, [setPendingInviteId]);

  useEffect(() => {
    if (!uid) {
      setHouseholdId(null);
      setDisplayName(null);
      setHousehold({ memberIds: [], name: null, memberNames: {}, memberPersons: {} });
      return;
    }
    return subscribeToUserProfile(uid, (profile) => {
      setHouseholdId(profile.householdId);
      setDisplayName(profile.displayName);
    });
  }, [uid, setHouseholdId, setDisplayName, setHousehold]);

  useEffect(() => {
    if (!householdId) {
      setHousehold({ memberIds: [], name: null, memberNames: {}, memberPersons: {} });
      return;
    }
    return subscribeToHousehold(householdId, setHousehold);
  }, [householdId, setHousehold]);


  useEffect(() => {
    if (!uid || !pendingInviteId) {
      return;
    }

    joinHousehold(pendingInviteId, uid)
      .catch((error: unknown) => {
        Alert.alert('Gospodarstwo', getHouseholdErrorMessage(error));
      })
      .finally(() => setPendingInviteId(null));
  }, [uid, pendingInviteId, setPendingInviteId]);
}
