import '../../global.css';

import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import LoginScreen from '../features/auth/screens/LoginScreen';
import { subscribeToAuthChanges } from '../features/auth/services/authService';
import { useAuthStore } from '../features/auth/stores/useAuthStore';
import { useHouseholdSync } from '../features/household/hooks/useHouseholdSync';
import { useShoppingListSync } from '../features/household/hooks/useShoppingListSync';
import { usePlanSync } from '../features/household/hooks/usePlanSync';
import { RemoteChangeBanner } from '../features/household/components/RemoteChangeBanner';

export default function RootLayout() {
    const status = useAuthStore((state) => state.status);
    const setUser = useAuthStore((state) => state.setUser);

    useEffect(() => subscribeToAuthChanges(setUser), [setUser]);
    useHouseholdSync();
    useShoppingListSync();
    usePlanSync();

    if (status === 'loading') {
        return (
            <View className="flex-1 items-center justify-center bg-amber-50">
                <ActivityIndicator size="large" color="#059669" />
            </View>
        );
    }

    if (status === 'signedOut') {
        return (
            <>
                <LoginScreen />
                <StatusBar style="auto" />
            </>
        );
    }

    return (
        <>
            <Stack
                screenOptions={{
                    headerStyle: {
                        backgroundColor: '#ecfdf5',
                    },
                    headerTintColor: '#064e3b',
                    headerShadowVisible: false,
                    headerTitleStyle: {
                        fontSize: 32,
                        fontWeight: '700',
                    },
                    headerBackTitle: 'Wstecz',
                }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen
                    name="settings"
                    options={{
                        title: 'Ustawienia',
                        headerBackButtonDisplayMode: 'minimal',
                        headerTintColor: '#059669',
                    }}
                />
            </Stack>
            <RemoteChangeBanner />
            <StatusBar style="auto" />
        </>
    );
}
