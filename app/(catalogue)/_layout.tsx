import { Tabs } from 'expo-router'
import { Bookmark, Grid2X2, House, ShoppingCart, Truck, UserRound } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors } from '@/constants/theme'
import { useCatalogue } from '@/features/catalogue/catalogue-context'

export default function CatalogueTabs() {
  const { cartCount } = useCatalogue()
  const insets = useSafeAreaInsets()
  const bottomPadding = Math.max(insets.bottom, 8)
  const tabBarHeight = 62 + bottomPadding

  return <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background }, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginBottom: 2 }, tabBarItemStyle: { paddingHorizontal: 2 }, tabBarStyle: { height: tabBarHeight, paddingTop: 8, paddingBottom: bottomPadding, borderTopColor: colors.border, backgroundColor: colors.card }, tabBarHideOnKeyboard: true }}>
    <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: ({ color, size }) => <House color={color} size={size} /> }} />
    <Tabs.Screen name="categories" options={{ title: 'Categories', tabBarIcon: ({ color, size }) => <Grid2X2 color={color} size={size} /> }} />
    <Tabs.Screen name="transport" options={{ title: 'Transport', tabBarIcon: ({ color, size }) => <Truck color={color} size={size} /> }} />
    <Tabs.Screen name="cart" options={{ title: 'Cart', tabBarBadge: cartCount > 0 ? cartCount : undefined, tabBarIcon: ({ color, size }) => <ShoppingCart color={color} size={size} /> }} />
    <Tabs.Screen name="saved" options={{ title: 'Bookmarks', tabBarIcon: ({ color, size }) => <Bookmark color={color} size={size} /> }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color, size }) => <UserRound color={color} size={size} /> }} />
    <Tabs.Screen name="transporters" options={{ href: null }} />
    <Tabs.Screen name="edit-profile" options={{ href: null }} />
    <Tabs.Screen name="products" options={{ href: null }} />
    <Tabs.Screen name="product/[id]" options={{ href: null }} />
    <Tabs.Screen name="orders" options={{ href: null }} />
    <Tabs.Screen name="order/[id]" options={{ href: null }} />
  </Tabs>
}
