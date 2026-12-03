import FontAwesome from '@expo/vector-icons/FontAwesome';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, Tabs } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { SyncStatusIndicator } from '../../features/household/components/SyncStatusIndicator';
import { useShoppingNavStore } from '../../features/shopping-list/stores/useShoppingNavStore';

function ShoppingHeaderLeft() {
    const selectedListId = useShoppingNavStore((state) => state.selectedListId);
    const setSelectedListId = useShoppingNavStore((state) => state.setSelectedListId);

    if (!selectedListId) {
        return <SyncStatusIndicator />;
    }

    return (
        <Pressable
            onPress={() => setSelectedListId(null)}
            hitSlop={12}
            className="ml-4"
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Wróć do list zakupów"
        >
            <Text className="text-base font-semibold text-emerald-700">‹ Listy</Text>
        </Pressable>
    );
}

export default function TabLayout() {
    return (
        <Tabs
            initialRouteName="plan"
            screenOptions={{
                tabBarActiveTintColor: '#059669',
                headerStyle: { backgroundColor: '#ecfdf5' },
                headerShadowVisible: false,
                headerTintColor: '#064e3b',
                headerTitleAlign: 'center',
                headerTitleStyle: { fontSize: 32, fontWeight: '700', color: '#064e3b' },
                headerLeft: () => <SyncStatusIndicator />,
                headerRight: () => (
                    <Link href="/settings" asChild>
                        <Pressable hitSlop={12} className="mr-4">
                            <Ionicons name="person-circle-outline" color="#059669" size={30} />
                        </Pressable>
                    </Link>
                ),
            }}
        >
            <Tabs.Screen
                name="plan"
                options={{
                    title: 'Planuj',
                    tabBarIcon: ({ color }) => (
                        <FontAwesome name="pencil" color={color} size={28} />
                    ),
                }}
            />
            <Tabs.Screen
                name="recipes"
                options={{
                    title: 'Przepisy',
                    tabBarIcon: ({ color }) => (
                        <FontAwesome name="book" color={color} size={28} />
                    ),
                }}
            />
            <Tabs.Screen
                name="shopping"
                options={{
                    title: 'Listy zakupowe',
                    headerLeft: () => <ShoppingHeaderLeft />,
                    headerTitle: ({ children, tintColor }) => (
                        <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit={true}
                            minimumFontScale={0.5}
                            style={{ fontSize: 32, fontWeight: '700', color: tintColor, textAlign: 'center' }}
                        >
                            {children}
                        </Text>
                    ),
                    tabBarIcon: ({ color }) => (
                        <FontAwesome name="shopping-cart" color={color} size={28} />
                    ),
                }}
            />
        </Tabs>
    );
}
