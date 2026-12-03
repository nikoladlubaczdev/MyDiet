import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Link, Tabs } from 'expo-router';
import { Pressable } from 'react-native';
import { SyncStatusIndicator } from '../../features/household/components/SyncStatusIndicator';

export default function TabLayout() {
    return (
        <Tabs
            initialRouteName="plan"
            screenOptions={{
                tabBarActiveTintColor: 'blue',
                headerLeft: () => <SyncStatusIndicator />,
                headerRight: () => (
                    <Link href="/settings" asChild>
                        <Pressable hitSlop={12} className="mr-4">
                            <FontAwesome name="cog" color="#973112" size={22} />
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
                    tabBarIcon: ({ color }) => (
                        <FontAwesome name="shopping-cart" color={color} size={28} />
                    ),
                }}
            />
        </Tabs>
    );
}
